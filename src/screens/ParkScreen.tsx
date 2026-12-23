import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import MapView, { LatLng } from 'react-native-maps';

import { T, Title } from '../components/primitives';
import { Screen } from '../components/Screen';
import { StreetView } from '../components/street';
import { useNow } from '../hooks/useNow';
import { RootTabParamList } from '../navigation/types';
import { getProvider } from '../data/providers';
import { isAlley, nearestSegment } from '../data/providers/samSegments';
import {
  getCurrentCoord,
  getPermissionState,
  requestPermission,
  reverseGeocodeParts,
} from '../services/location';
import { spotAddress } from '../services/address';
import { log } from '../services/log';
import * as nfc from '../services/nfc';
import { dayInline, sideText, statusOf, timeText, untilText, upcomingSweeps } from '../services/format';
import { useOtherSide } from '../services/otherSide';
import { currentSweep } from '../services/scheduling';
import { useStore } from '../state/store';
import { useTheme } from '../theme/ThemeContext';
import { CleaningSchedule, ParkingSpot, StreetChoice, StreetSide } from '../types';
import { CaptureControls, CaptureMode } from './park/CaptureControls';
import { CarAssignPicker } from './park/CarAssignPicker';
import { DetectedBlockCard } from './park/DetectedBlockCard';
import { BOSTON, ParkMap } from './park/ParkMap';
import { SaveSpotAction } from './park/SaveSpotAction';
import { SidePicker } from './park/SidePicker';
import { StreetPicker } from './park/StreetPicker';

type Props = BottomTabScreenProps<RootTabParamList, 'Park'>;

// ParkScreen owns all state and side effects (geocoding, GPS / NFC capture,
// saving); the pieces under ./park are presentational and take explicit props.

export function ParkScreen({ route, navigation }: Props) {
  const { c } = useTheme();
  const cars = useStore((s) => s.cars);
  const parkCar = useStore((s) => s.parkCar);

  const initialCarId = route.params?.carId ?? cars[0]?.id;
  const [assignId, setAssignId] = useState<string | undefined>(initialCarId);
  const [capture, setCapture] = useState<CaptureMode>('gps');
  const [coord, setCoord] = useState({ latitude: BOSTON.latitude, longitude: BOSTON.longitude });
  const [address, setAddress] = useState<string>('');
  const [schedule, setSchedule] = useState<CleaningSchedule | null>(null);
  const [busy, setBusy] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [saved, setSaved] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const [permDenied, setPermDenied] = useState(false);
  const [located, setLocated] = useState(false);
  const [accuracyM, setAccuracyM] = useState<number | null>(null);
  const [streetCandidates, setStreetCandidates] = useState<string[]>([]);
  const [candidateSides, setCandidateSides] = useState<Record<string, StreetSide>>({});
  const [detectedStreet, setDetectedStreet] = useState<string | undefined>(undefined);
  const [inBoston, setInBoston] = useState(false);
  // The user's manual street/side pick for the current pin; cleared when it moves.
  const [choice, setChoice] = useState<StreetChoice | undefined>(undefined);
  const didAutoLocate = useRef(false);
  const lastAutoNonce = useRef<number | undefined>(undefined);
  const lastDetected = useRef<string | undefined>(undefined);
  // Bumped whenever something else places the pin, so a GPS run that is still
  // converging can't drag it away again.
  const locateRun = useRef(0);
  const [fromBluetooth, setFromBluetooth] = useState(false);
  const mapRef = useRef<MapView>(null);

  // Keep assign selection in sync if navigated with a specific car.
  useEffect(() => {
    if (route.params?.carId) setAssignId(route.params.carId);
  }, [route.params?.carId]);

  // Whenever the pin moves (GPS, tap, or drag), reverse-geocode the exact
  // coordinate for the real street address, and resolve its cleaning schedule.
  // The displayed address always comes from the geocoder — never from bundled
  // seed data — so it reflects where you actually are.
  useEffect(() => {
    let alive = true;
    setGeocoding(true);
    const lat = coord.latitude;
    const lng = coord.longitude;
    (async () => {
      // Reverse-geocode first (memoized) so we know the city before the rest.
      const parts = await reverseGeocodeParts(lat, lng);
      const city = (parts.city ?? '').toLowerCase();
      const isBoston = city.includes('boston');
      const isCambridge = city.includes('cambridge');
      const [s, seg] = await Promise.all([
        // The provider throws (LookupFailedError) when it can't answer — offline,
        // service error. For this preview that reads as "no data" rather than
        // leaving the card stuck on "Locating…".
        getProvider()
          .getScheduleForLocation(lat, lng, choice)
          .catch((err) => {
            log.warn('[ParkScreen] schedule lookup failed:', err);
            return null;
          }),
        // The street-name selector is Boston-only (SAM). Skip it elsewhere so
        // Cambridge doesn't show Boston streets from across the river.
        isBoston ? nearestSegment(lat, lng).catch(() => null) : Promise.resolve(null),
      ]);
      if (!alive) return;
      setAddress(parts.full);
      setSchedule(s);
      // Unsupported = not in a covered city (Boston / Cambridge).
      setUnsupported(!isBoston && !isCambridge);
      setStreetCandidates(seg?.candidates ?? []);
      setCandidateSides(seg?.candidateSides ?? {});
      setDetectedStreet(seg?.street);
      setInBoston(isBoston);
      setGeocoding(false);
    })();
    return () => {
      alive = false;
    };
  }, [coord.latitude, coord.longitude, choice]);

  const currentStreet = choice?.street ?? detectedStreet ?? schedule?.address;
  const currentSide = choice?.side ?? (currentStreet ? candidateSides[currentStreet] : undefined) ?? schedule?.side;

  // Correct the detected street / side. Setting the choice re-runs the lookup
  // above, and onSave stores it with the spot, so what you see is what is kept.
  const chooseStreet = (street: string) => {
    setChoice({ street, side: candidateSides[street] });
    setSaved(false);
  };
  const chooseSide = (side: StreetSide) => {
    if (!currentStreet) return;
    setChoice({ street: currentStreet, side });
    setSaved(false);
  };

  const locateWithGps = async ({ silent = false }: { silent?: boolean } = {}) => {
    const run = ++locateRun.current;
    setBusy(true);
    setCapture('gps');
    setFromBluetooth(false);
    try {
      const fix = await getCurrentCoord({
        targetAccuracyM: 8,
        timeoutMs: 9000,
        minSampleMs: 4000,
        // Tighten the pin + accuracy readout live as GPS converges.
        onProgress: (c) => {
          if (run !== locateRun.current) return;
          const next = { latitude: c.lat, longitude: c.lng };
          setLocated(true);
          setAccuracyM(c.accuracy ?? null);
          setCoord(next);
          setChoice(undefined);
          setSaved(false);
          mapRef.current?.animateToRegion({ ...next, latitudeDelta: 0.006, longitudeDelta: 0.006 }, 350);
        },
      });
      if (run !== locateRun.current) return;
      if (!fix) {
        setPermDenied(true);
        if (!silent) {
          Alert.alert(
            'Location permission needed',
            'Enable location to save your spot from GPS. You can still drag the pin manually.',
          );
        }
        return;
      }
      setPermDenied(false);
      setAccuracyM(fix.accuracy ?? null);
    } finally {
      if (run === locateRun.current) setBusy(false);
    }
  };

  // Ask for permission and, if granted, drop the pin on the user's location.
  const runAutoLocate = async () => {
    const run = locateRun.current;
    let state = await getPermissionState();
    if (state === 'undetermined') state = await requestPermission();
    if (state !== 'granted') {
      setPermDenied(true);
      return;
    }
    if (run !== locateRun.current) return; // the pin was placed meanwhile
    await locateWithGps({ silent: true });
  };

  // On first mount: if re-parking a car that already has a saved spot, center on
  // it and don't move the pin. Otherwise auto-locate — unless we arrived via an
  // explicit "Park a car here" tap (autoLocate nonce), which the effect below
  // handles, so we don't double-fire GPS.
  useEffect(() => {
    if (didAutoLocate.current) return;
    didAutoLocate.current = true;
    if (route.params?.detected) return; // the effect below places the pin
    const preParked = route.params?.carId
      ? cars.find((x) => x.id === route.params!.carId)?.location
      : undefined;
    if (preParked) {
      setCoord({ latitude: preParked.lat, longitude: preParked.lng });
      setAddress(preParked.address);
      setChoice(preParked.choice);
      setLocated(true);
      mapRef.current?.animateToRegion(
        { latitude: preParked.lat, longitude: preParked.lng, latitudeDelta: 0.01, longitudeDelta: 0.01 },
        400,
      );
      return;
    }
    if (route.params?.autoLocate != null) return;
    runAutoLocate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "Park a car here" passes a fresh autoLocate nonce each tap; re-run GPS when
  // it changes, even if the Park tab was already mounted.
  useEffect(() => {
    const nonce = route.params?.autoLocate;
    if (nonce == null || lastAutoNonce.current === nonce) return;
    lastAutoNonce.current = nonce;
    runAutoLocate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params?.autoLocate]);

  // A spot detected when the car's Bluetooth disconnected: put the pin there and
  // let the user check it. Nothing is saved until they tap Save.
  useEffect(() => {
    const spot = route.params?.detected;
    const key = spot && `${spot.carId}:${spot.at}`;
    if (!spot || lastDetected.current === key) return;
    lastDetected.current = key;
    locateRun.current++;
    const next = { latitude: spot.lat, longitude: spot.lng };
    setBusy(false);
    setAssignId(spot.carId);
    setCoord(next);
    setChoice(undefined);
    setAddress('');
    setAccuracyM(spot.accuracyM);
    setLocated(true);
    setSaved(false);
    setFromBluetooth(true);
    mapRef.current?.animateToRegion({ ...next, latitudeDelta: 0.006, longitudeDelta: 0.006 }, 350);
  }, [route.params?.detected]);

  const useNfc = async () => {
    setCapture('nfc');
    const supported = await nfc.isSupported();
    if (!supported) {
      Alert.alert(
        'NFC unavailable',
        'This device or build has no NFC reader (Expo Go and simulators do not). Falling back to GPS. See the README to run a dev build on an NFC phone.',
      );
      setCapture('gps');
      await locateWithGps();
      return;
    }
    Alert.alert('Tap your SweepAlert tag', 'Hold your phone to the tag on your dash…');
    const tag = await nfc.readTag();
    if (tag) {
      // A real tag tap triggers a GPS capture (the tag identifies the car/action).
      await locateWithGps();
    }
  };

  const onSave = async () => {
    if (!assignId) {
      Alert.alert('Pick a car', 'Choose which car to assign this spot to.');
      return;
    }
    const spot: ParkingSpot = {
      carId: assignId,
      lat: coord.latitude,
      lng: coord.longitude,
      address: address || coordStr,
      blockId: schedule?.blockId ?? 'out-of-area',
      choice,
      savedAt: Date.now(),
    };
    await parkCar(assignId, spot);
    setSaved(true);
  };

  const coordStr = `${coord.latitude.toFixed(5)}, ${coord.longitude.toFixed(5)}`;
  // The pin's geocoded address, or the street the user picked instead of it.
  const shownAddress = address ? spotAddress({ address, choice }) : (geocoding ? 'Finding the address…' : coordStr);

  // What each side of the street means for you, to the minute.
  const now = useNow(60_000);
  const other = useOtherSide(useMemo(() => ({ lat: coord.latitude, lng: coord.longitude }), [coord]), schedule);
  const outlook = useMemo(() => {
    const soonest = (sch: CleaningSchedule | null) => (sch ? upcomingSweeps(sch, now, 1)[0] : undefined);
    const text = (w: ReturnType<typeof soonest>) => (w ? `Swept ${dayInline(w.start, now)}, ${timeText(w.start)}` : 'No sweeps in season');
    const mine = soonest(schedule);
    const sides: Partial<Record<StreetSide, string>> = {};
    if (schedule) {
      for (const side of schedule.side === 'both' ? (['even', 'odd'] as const) : [schedule.side]) sides[side] = text(mine);
    }
    if (other) sides[other.side] = text(soonest(other));
    const sweeping = !!schedule && !!currentSweep(schedule, now);
    return {
      sides,
      curb: mine ? statusOf(sweeping ? 0 : mine.start.toMillis() - now, c).curb : c.curb,
      line: !schedule
        ? null
        : sweeping
          ? 'This side is being swept now.'
          : mine && mine.start.toMillis() - now < 2 * 3600_000
            ? `This side is swept at ${untilText(mine.start, now)}.`
          : mine
            ? `You’re good until ${untilText(mine.start, now)}.`
            : 'No sweeps in season here.',
    };
  }, [schedule, other, now, c]);

  // Nearby real streets (alleys excluded) for the "which street?" selector,
  // always including the current street so it shows as selected.
  const realStreetCandidates = useMemo(() => {
    const reals = streetCandidates.filter((s) => !isAlley(s));
    if (currentStreet && !reals.slice(0, 4).includes(currentStreet)) reals.unshift(currentStreet);
    return [...new Set(reals)].slice(0, 4);
  }, [streetCandidates, currentStreet]);

  // Hand-placed pin (map tap or drag): re-geocode, and GPS accuracy no longer applies.
  const placePin = (next: LatLng) => {
    locateRun.current++;
    setBusy(false);
    setFromBluetooth(false);
    setCoord(next);
    setChoice(undefined);
    setAddress('');
    setAccuracyM(null);
    setSaved(false);
  };

  const activeReminders = cars.find((x) => x.id === assignId)?.reminders.filter((r) => r.enabled).length ?? 0;

  return (
    <Screen>
      <Title
        sub={
          fromBluetooth
            ? 'This is where your car’s Bluetooth disconnected. Check the street and side, then save.'
            : busy && !located
              ? 'Finding your location…'
              : located
                ? 'Move the pin if it’s not quite right.'
                : 'Drag the pin to the exact spot.'
        }
      >
        Where did you park?
      </Title>

      <CaptureControls
        capture={capture}
        located={located}
        accuracyM={accuracyM}
        permDenied={permDenied}
        onUseGps={() => locateWithGps()}
        onUseNfc={useNfc}
      />

      <ParkMap mapRef={mapRef} coord={coord} accuracyM={accuracyM} busy={busy} onPlacePin={placePin} />

      <DetectedBlockCard unsupported={unsupported} address={shownAddress} schedule={schedule} geocoding={geocoding} />

      {/* Street selector — real streets only, nearest first; only worth
          showing when there's an actual choice to make. */}
      {!unsupported && realStreetCandidates.length > 1 && (
        <StreetPicker streets={realStreetCandidates} selected={currentStreet} onChoose={chooseStreet} />
      )}
      {/* GPS can't reliably tell the two curbs apart, and the sides are swept on
          different days, so the side is always correctable. */}
      {!unsupported && inBoston && !!currentStreet && (
        <View style={{ gap: 12 }}>
          <T accessibilityRole="header" style={{ fontSize: 20, fontWeight: '600', letterSpacing: -0.3 }}>
            Which side are you on?
          </T>
          <StreetView
            color={cars.find((x) => x.id === assignId)?.color ?? c.accent}
            curb={outlook.curb}
            farCurb={schedule?.side === 'both' ? outlook.curb : undefined}
            height={130}
            accessibilityLabel={currentSide ? `Parked on ${sideText(currentSide)} of ${currentStreet}` : currentStreet}
            style={{ borderRadius: 18 }}
          />
          <SidePicker selected={currentSide} next={outlook.sides} onChoose={chooseSide} />
        </View>
      )}
      {!unsupported && !geocoding && outlook.line ? (
        <T style={{ fontSize: 18, fontWeight: '600' }}>{outlook.line}</T>
      ) : null}

      {cars.length > 0 && <CarAssignPicker cars={cars} assignId={assignId} onAssign={setAssignId} />}

      <SaveSpotAction unsupported={unsupported} saved={saved} activeReminders={activeReminders} onSave={onSave} />
    </Screen>
  );
}
