import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Button } from '../components/Button';
import { ParkedPrompt } from '../components/ParkedPrompt';
import { IconButton, Label, Pill, T, Title } from '../components/primitives';
import { Screen } from '../components/Screen';
import { StreetView } from '../components/street';
import { WeekStrip } from '../components/WeekStrip';
import { useNow } from '../hooks/useNow';
import { CarsStackParamList, RootTabParamList } from '../navigation/types';
import { dismissPending, usePendingSpots } from '../services/autoPark';
import { CarView, dayText, decorateCar, headline, weekAhead, windowText } from '../services/format';
import { useStore } from '../state/store';
import { useTheme } from '../theme/ThemeContext';
import { CAR_PAINTS } from '../theme/tokens';

type Props = NativeStackScreenProps<CarsStackParamList, 'MyCars'>;

/** Cars under the day they have to move, soonest first; the rest at the end. */
function byDay(views: CarView[], now: number): { title: string; views: CarView[] }[] {
  const groups: { title: string; views: CarView[] }[] = [];
  for (const v of [...views].sort((a, b) => a.msLeft - b.msLeft || 0)) {
    const title = v.sweeping ? 'Now' : v.sweep ? dayText(v.sweep.start, now) : 'No sweep scheduled';
    const last = groups[groups.length - 1];
    if (last?.title === title) last.views.push(v);
    else groups.push({ title, views: [v] });
  }
  return groups;
}

export function MyCarsScreen({ navigation }: Props) {
  const { c } = useTheme();
  const now = useNow();
  const cars = useStore((s) => s.cars);
  const showEmpty = useStore((s) => s.showEmpty);
  const loadError = useStore((s) => s.loadError);
  const pending = usePendingSpots();

  const views = useMemo(
    () => (showEmpty ? [] : cars.map((car) => decorateCar(car, now, c))),
    [cars, now, c, showEmpty],
  );
  const tabs = navigation.getParent<BottomTabNavigationProp<RootTabParamList>>();
  const parkHere = () => tabs?.navigate('Park', { autoLocate: Date.now() });
  const [first, second] = headline(views, now);

  return (
    <Screen>
      {views.length > 0 && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, paddingTop: 8 }}>
            <View style={{ flex: 1 }}>
              <Title>{`${first}\n${second}`}</Title>
            </View>
            <IconButton icon="plus" solid onPress={() => navigation.navigate('ManageCars')} accessibilityLabel="Add or manage cars" />
          </View>
          <WeekStrip days={weekAhead(cars, now)} urgent={views.some((v) => v.hasSchedule && v.status.key === 'now')} />
        </>
      )}

      {loadError ? (
        // Saved state failed to load; the store blocks writes and retries on
        // foreground (state/store.ts onAppActive), so this clears by itself.
        <View style={{ paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16, backgroundColor: c.warnT }}>
          <T style={{ fontSize: 14, fontWeight: '500', color: c.warn }}>Couldn&apos;t load your saved cars. Retrying…</T>
        </View>
      ) : null}

      {!loadError &&
        pending.map((p) => (
          <ParkedPrompt
            key={p.carId}
            spot={p}
            carName={cars.find((x) => x.id === p.carId)?.name ?? 'your car'}
            onReview={() => tabs?.navigate('Park', { carId: p.carId, detected: p })}
            onDismiss={() => dismissPending(p.carId)}
          />
        ))}

      {loadError && views.length === 0 ? null : views.length === 0 ? (
        // (No add/park prompts while saved state is unreadable: the store
        // refuses those until a retry succeeds.)
        <EmptyState onPark={parkHere} onAdd={() => navigation.navigate('ManageCars')} />
      ) : (
        <>
          {byDay(views, now).map((g) => (
            <View key={g.title} style={{ gap: 9 }}>
              <Label>{g.title}</Label>
              {g.views.map((v) => (
                <CarCard key={v.car.id} v={v} onPress={() => navigation.navigate('CarDetail', { carId: v.car.id })} />
              ))}
            </View>
          ))}
          <Button title="Park a car here" onPress={parkHere} />
        </>
      )}
    </Screen>
  );
}

function CarCard({ v, onPress }: { v: CarView; onPress: () => void }) {
  const { c } = useTheme();
  const both = v.car.schedule?.side === 'both';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${v.car.name}, ${v.spot}. ${v.hasSchedule ? `Next sweep ${v.nextLabel}` : v.nextLabel}`}
      style={({ pressed }) => ({
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.line,
        opacity: pressed ? 0.9 : 1,
      })}
    >
      {v.car.location ? (
        <StreetView
          color={v.car.color}
          curb={v.status.curb}
          farCurb={both ? v.status.curb : undefined}
          height={116}
          accessibilityLabel={`${v.car.name} parked on ${v.spot}`}
        />
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 }}>
        <View style={{ flex: 1, gap: 3 }}>
          <T numberOfLines={1} style={{ fontSize: 18, fontWeight: '600' }}>
            {v.car.name}
          </T>
          <T style={{ fontSize: 15, color: c.dim }}>{v.spot}</T>
          <T style={{ fontSize: 15, color: c.dim }}>{v.sweep ? windowText(v.sweep) : v.nextLabel}</T>
        </View>
        <Pill color={v.status.color} tint={v.status.tint}>
          {v.countdown}
        </Pill>
      </View>
    </Pressable>
  );
}

function EmptyState({ onPark, onAdd }: { onPark: () => void; onAdd: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 20, paddingTop: 16 }}>
      <StreetView
        color={CAR_PAINTS[0]}
        curb={c.curbWarn}
        height={170}
        scale={0.8}
        accessibilityLabel="A car parked on a street"
        style={{ borderRadius: 20 }}
      />
      <Title sub="Add the car you park on the street. SweepAlert looks up the cleaning days for your side of the block and reminds you before the sweeper comes.">
        No cars yet
      </Title>
      <View style={{ gap: 10 }}>
        <Button title="Park a car here" onPress={onPark} />
        <Button title="Add a car without parking it" variant="ghost" onPress={onAdd} />
      </View>
    </View>
  );
}
