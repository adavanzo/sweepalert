import React from 'react';
import { View } from 'react-native';

import { Card, T } from '../../components/primitives';
import { seasonText } from '../../services/format';
import { useTheme } from '../../theme/ThemeContext';
import { CleaningSchedule } from '../../types';

type Props = {
  unsupported: boolean;
  address: string;
  schedule: CleaningSchedule | null;
  geocoding: boolean;
};

/** The detected address + schedule, or an out-of-coverage notice. */
export function DetectedBlockCard({ unsupported, address, schedule, geocoding }: Props) {
  const { c } = useTheme();
  const [title, body] = unsupported
    ? [
        'Not covered here yet',
        'SweepAlert covers Boston and Cambridge. You can still save where you parked, but there won’t be cleaning reminders.',
      ]
    : schedule
      ? [schedule.scheduleLabel, seasonText(schedule.seasonLabel)]
      : geocoding
        ? ['Looking up the cleaning days…', '']
        : ['No street-cleaning data here', 'If you’re in Boston, try picking the street below.'];
  return (
    <Card style={{ gap: 12 }}>
      <T style={{ fontSize: 17, lineHeight: 23, fontWeight: '600' }}>{address}</T>
      <View style={{ gap: 3, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.line }}>
        <T style={{ fontSize: 15, lineHeight: 21, fontWeight: '500', color: unsupported ? c.warn : c.ink }}>{title}</T>
        {body ? <T style={{ fontSize: 14, lineHeight: 20, color: c.dim }}>{body}</T> : null}
      </View>
    </Card>
  );
}
