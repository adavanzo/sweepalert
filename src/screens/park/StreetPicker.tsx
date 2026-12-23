import React from 'react';
import { View } from 'react-native';

import { Chip, Label } from '../../components/primitives';

type Props = {
  /** Real nearby streets (alleys already excluded), nearest first. */
  streets: string[];
  /** The street the current schedule resolved to, shown as selected. */
  selected: string | undefined;
  onChoose: (street: string) => void;
};

/**
 * "Wrong street?" selector — GPS in a back alley can't tell which flanking
 * street you parked on (Boylston vs Newbury), so make it an obvious one-tap
 * choice rather than a silent guess. The parent decides when to show it.
 */
export function StreetPicker({ streets, selected, onChoose }: Props) {
  return (
    <View style={{ gap: 8, marginTop: -6 }}>
      <Label>Which street did you park on?</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {streets.map((st) => (
          <Chip key={st} label={st} on={selected === st} onPress={() => onChoose(st)} />
        ))}
      </View>
    </View>
  );
}
