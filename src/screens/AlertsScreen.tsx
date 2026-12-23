import React, { useMemo } from 'react';
import { View } from 'react-native';

import { Button } from '../components/Button';
import { Card, T, Title } from '../components/primitives';
import { Screen } from '../components/Screen';
import { useNow } from '../hooks/useNow';
import { decorateCar } from '../services/format';
import { firePreview } from '../services/notifications';
import { useStore } from '../state/store';
import { useTheme } from '../theme/ThemeContext';

interface AlertRow {
  title: string;
  body: string;
  when: string;
  color: string;
}

export function AlertsScreen() {
  const { c } = useTheme();
  const now = useNow(30_000);
  const cars = useStore((s) => s.cars);

  // Build an activity feed from real car state (soonest sweeps first).
  const alerts: AlertRow[] = useMemo(() => {
    const rows: AlertRow[] = cars
      .map((car) => {
        const v = decorateCar(car, now, c);
        if (!v.hasSchedule) return null;
        if (v.sweeping) {
          return { title: `Move ${car.name} now`, body: `${v.spot} is being swept.`, when: 'Now', color: c.curbBad };
        }
        if (v.status.key === 'now') {
          return { title: `Move ${car.name}`, body: `${v.spot}. Sweeping starts in ${v.countdown}.`, when: 'Now', color: c.curbBad };
        }
        if (v.status.key === 'soon') {
          return { title: `${car.name}: sweep soon`, body: `Next sweep ${v.nextLabel}. Move within ${v.countdown}.`, when: 'Today', color: c.curbWarn };
        }
        return { title: `${car.name} is safe`, body: `Next sweep ${v.nextLabel}. Nothing to do yet.`, when: 'Upcoming', color: c.curbOk };
      })
      .filter(Boolean) as AlertRow[];

    rows.push({
      title: 'Season awareness on',
      body: 'Boston sweeps roughly April 1 to November 30 (March 1 to December 31 in the North End, South End and Beacon Hill). Off-season sweeps are skipped automatically.',
      when: 'Info',
      color: c.accent,
    });
    return rows;
  }, [cars, now, c]);

  return (
    <Screen>
      <Title sub="Everything SweepAlert is watching.">Alerts</Title>

      <Button title="Preview a push notification" variant="accentTint" onPress={() => firePreview(cars[0])} />

      {alerts.map((a, i) => (
        <Card key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, marginTop: 5, backgroundColor: a.color }} />
          <View style={{ flex: 1, gap: 5 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <T style={{ fontSize: 15, fontWeight: '600', flex: 1 }}>{a.title}</T>
              <T style={{ fontSize: 13, color: c.dim }}>{a.when}</T>
            </View>
            <T style={{ fontSize: 14, color: c.dim, lineHeight: 20 }}>{a.body}</T>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
