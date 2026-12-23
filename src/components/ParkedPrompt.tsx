import { DateTime } from 'luxon';
import React from 'react';
import { View } from 'react-native';

import { PendingSpot } from '../services/autoPark';
import { useTheme } from '../theme/ThemeContext';
import { Button } from './Button';
import { T } from './primitives';

type Props = {
  spot: PendingSpot;
  carName: string;
  onReview: () => void;
  onDismiss: () => void;
};

/** "Did you park here?" for a spot detected when the car's Bluetooth dropped. */
export function ParkedPrompt({ spot, carName, onReview, onDismiss }: Props) {
  const { c } = useTheme();
  const when = DateTime.fromMillis(spot.at).toFormat("ccc 'at' h:mm a");
  return (
    <View style={{ padding: 16, borderRadius: 20, backgroundColor: c.accentT, gap: 12 }}>
      <View style={{ gap: 4 }}>
        <T style={{ fontSize: 17, fontWeight: '600' }}>Did you just park {carName}?</T>
        <T style={{ fontSize: 14, lineHeight: 20, color: c.dim }}>
          Its Bluetooth disconnected {when}. Check the street and side, then save it as your parking spot.
        </T>
      </View>
      <View style={{ flexDirection: 'row', gap: 9 }}>
        <Button title="Check and save" onPress={onReview} style={{ flex: 1 }} />
        <Button title="Not parked" variant="ghost" onPress={onDismiss} style={{ flex: 1 }} />
      </View>
    </View>
  );
}
