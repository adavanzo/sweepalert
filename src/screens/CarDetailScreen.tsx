import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { DateTime } from 'luxon';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AutoParkCard } from '../components/AutoParkCard';
import { Button } from '../components/Button';
import { Icon } from '../components/icons';
import { Card, IconButton, Num, Pill, T, Title } from '../components/primitives';
import { Screen } from '../components/Screen';
import { StreetView } from '../components/street';
import { useNow } from '../hooks/useNow';
import { CarsStackParamList, RootTabParamList } from '../navigation/types';
import { CarView, dayInline, dayText, decorateCar, minutesLeft, seasonText, timeText, untilText, upcomingSweeps, windowText } from '../services/format';
import { useOtherSide } from '../services/otherSide';
import { sweepOn } from '../services/scheduling';
import { useStore } from '../state/store';
import { useTheme } from '../theme/ThemeContext';

type Props = NativeStackScreenProps<CarsStackParamList, 'CarDetail'>;

/** The one thing to know about this car, as a heading and a line under it. */
function summary(v: CarView, now: number, otherSideFree: boolean): { title: string; sub: string } {
  const across = 'Or grab a legal spot across the street.';
  if (!v.sweep) {
    if (!v.car.location) return { title: 'Not parked yet.', sub: 'Save a spot to see its cleaning days.' };
    if (!v.car.schedule) return { title: 'No schedule here.', sub: 'There’s no street-cleaning data for this spot.' };
    return { title: 'No sweeps scheduled.', sub: 'Street cleaning is out of season on this block.' };
  }
  const at = timeText(v.sweep.start);
  if (v.sweeping) return { title: 'Move it now.', sub: `Your side is being swept until ${timeText(v.sweep.end)}.` };
  if (v.status.key === 'now') {
    return { title: `Move by ${at}. ${minutesLeft(v.msLeft)}.`, sub: otherSideFree ? across : `Your side is swept ${windowText(v.sweep)}.` };
  }
  const until = untilText(v.sweep.start, now);
  if (v.status.key === 'soon') return { title: `Move by ${until}.`, sub: `${v.countdown} left.` };
  return { title: `You’re good until ${until}.`, sub: `Your side is swept at ${at}.` };
}

export function CarDetailScreen({ route, navigation }: Props) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const { carId } = route.params;
  const car = useStore((s) => s.cars.find((x) => x.id === carId));
  const removeCar = useStore((s) => s.removeCar);
  const refreshCar = useStore((s) => s.refreshCar);
  const [checking, setChecking] = useState(false);
  const other = useOtherSide(car?.location, car?.schedule);

  const recheck = async () => {
    setChecking(true);
    try {
      await refreshCar(carId, true); // force a fresh live lookup, bypassing cache
    } finally {
      setChecking(false);
    }
  };

  const view = useMemo(() => (car ? decorateCar(car, now, c) : null), [car, now, c]);
  // The list only changes with the schedule and the clock's minute.
  const minute = Math.floor(now / 60_000);
  const upcoming = useMemo(() => (car?.schedule ? upcomingSweeps(car.schedule, minute * 60_000) : []), [car?.schedule, minute]);
  const otherNext = useMemo(() => (other ? upcomingSweeps(other, minute * 60_000, 1)[0] : undefined), [other, minute]);

  if (!car || !view) {
    return (
      <Screen>
        <T>Car not found.</T>
      </Screen>
    );
  }

  const confirmDelete = () => {
    Alert.alert('Delete car', `Remove ${car.name} and its reminders?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await removeCar(car.id);
          navigation.navigate('MyCars');
        },
      },
    ]);
  };

  const tabs = navigation.getParent<BottomTabNavigationProp<RootTabParamList>>();
  const parkAgain = () => tabs?.navigate('Park', { carId, autoLocate: Date.now() });

  const urgent = view.hasSchedule && view.status.key === 'now';
  const otherToday = other ? sweepOn(other, DateTime.fromMillis(now)) : null;
  const otherSideFree = !!other && !otherToday;
  const { title, sub } = summary(view, now, otherSideFree);
  const both = car.schedule?.side === 'both';
  const reminders = car.reminders.filter((r) => r.enabled).length;

  return (
    <View style={{ flex: 1, backgroundColor: c.sidewalk, paddingTop: insets.top }}>
      <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ backgroundColor: c.sidewalk, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 }}>
          <IconButton icon="back" onPress={() => navigation.navigate('MyCars')} accessibilityLabel="Back to my cars" />
          <T numberOfLines={1} style={{ flex: 1, fontSize: 16, fontWeight: '600' }}>
            {car.location ? `${car.name}, ${view.street}` : car.name}
          </T>
        </View>
        {car.location ? (
          <StreetView
            color={car.color}
            curb={view.status.curb}
            farCurb={both ? view.status.curb : other ? (otherToday ? c.curbWarn : c.curbOk) : undefined}
            height={200}
            scale={0.85}
            crossArrow={urgent && otherSideFree}
            nearTag={
              urgent && view.sweep ? (
                <Pill color={view.status.color} tint={view.status.tint}>
                  {view.sweeping ? 'Being swept' : `Swept at ${timeText(view.sweep.start)}`}
                </Pill>
              ) : null
            }
            farTag={
              urgent && otherSideFree ? (
                <Pill color={c.ok} tint={c.okT}>
                  No sweep today
                </Pill>
              ) : null
            }
            accessibilityLabel={`${car.name} parked on ${view.spot}`}
          />
        ) : null}

        <View style={{ padding: 16, paddingTop: 20, gap: 16 }}>
          <Title sub={sub}>{title}</Title>

          {car.location ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                title="I moved it"
                variant={view.hasSchedule && view.status.key !== 'safe' ? 'primary' : 'ghost'}
                onPress={parkAgain}
                style={{ flex: 1.4 }}
              />
              <Button title="Fix spot" variant="ghost" onPress={() => tabs?.navigate('Park', { carId })} style={{ flex: 1 }} />
            </View>
          ) : (
            <Button title="Park it here" onPress={parkAgain} />
          )}

          {car.schedule ? (
            <Card style={{ paddingVertical: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
                <T accessibilityRole="header" style={{ fontSize: 17, fontWeight: '600' }}>
                  {both ? 'Next sweeps' : 'Next sweeps on your side'}
                </T>
                <Pressable
                  onPress={recheck}
                  disabled={checking}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Check the schedule again"
                  style={{ minHeight: 44, justifyContent: 'center' }}
                >
                  {checking ? (
                    <ActivityIndicator size="small" color={c.accent} />
                  ) : (
                    <T style={{ fontSize: 14, fontWeight: '600', color: c.accent }}>Refresh</T>
                  )}
                </Pressable>
              </View>
              {upcoming.map((w, i) => (
                <View
                  key={w.start.toMillis()}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}
                >
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: i ? c.lane : view.status.curb }} />
                  <T style={{ flex: 1, fontSize: 16, fontWeight: i ? '500' : '600' }}>{dayText(w.start, now)}</T>
                  <Num style={{ fontSize: 15, color: c.dim }}>{windowText(w)}</Num>
                </View>
              ))}
              {upcoming.length === 0 && <T style={{ fontSize: 15, color: c.dim, paddingBottom: 12 }}>No upcoming sweeps in season.</T>}
              <T style={{ fontSize: 14, lineHeight: 20, color: c.dim, paddingVertical: 12, borderTopWidth: 1, borderTopColor: c.line }}>
                {`${car.schedule.scheduleLabel}. ${seasonText(car.schedule.seasonLabel)}.`}
              </T>
            </Card>
          ) : null}

          <Card style={{ paddingVertical: 2 }}>
            {other ? (
              <Row
                title="Across the street"
                value={otherNext ? `Next swept ${dayInline(otherNext.start, now)}` : 'No sweeps in season'}
              />
            ) : null}
            <Pressable onPress={() => navigation.navigate('ReminderEditor', { carId })} accessibilityRole="button">
              <Row title="Reminders" value={reminders ? `${reminders} on` : 'Off'} divider={!!other} link />
            </Pressable>
          </Card>

          <AutoParkCard carName={car.name} />

          <Button title="Delete car" variant="danger" onPress={confirmDelete} />
        </View>
      </ScrollView>
    </View>
  );
}

function Row({ title, value, divider, link }: { title: string; value: string; divider?: boolean; link?: boolean }) {
  const { c } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 52,
        paddingVertical: 10,
        borderTopWidth: divider ? 1 : 0,
        borderTopColor: c.line,
      }}
    >
      <T style={{ fontSize: 16, fontWeight: '500' }}>{title}</T>
      <T numberOfLines={2} style={{ flex: 1, textAlign: 'right', fontSize: 15, color: c.dim }}>
        {value}
      </T>
      {link ? <Icon name="chevron" size={18} color={c.dim} /> : null}
    </View>
  );
}
