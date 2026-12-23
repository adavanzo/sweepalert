import React from 'react';
import { Pressable, View } from 'react-native';

import { MonoLabel, T } from '../../components/primitives';
import { useTheme } from '../../theme/ThemeContext';
import { StreetSide } from '../../types';

type Props = {
  /** The side currently used for the lookup; neither chip is lit when unknown. */
  selected: StreetSide | undefined;
  onChoose: (side: StreetSide) => void;
};

const SIDES: { side: StreetSide; label: string }[] = [
  { side: 'even', label: 'Even numbers' },
  { side: 'odd', label: 'Odd numbers' },
];

/** "Which side?" selector, by the house numbers on the curb you parked at. */
export function SidePicker({ selected, onChoose }: Props) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8, marginTop: -6 }}>
      <MonoLabel>WHICH SIDE OF THE STREET?</MonoLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {SIDES.map(({ side, label }) => {
          const on = selected === side;
          return (
            <Pressable
              key={side}
              onPress={() => onChoose(side)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: on ? c.accent : c.line,
                backgroundColor: on ? c.accentT : c.card2,
              }}
            >
              <T style={{ fontSize: 12, fontWeight: '600', color: on ? c.accent : c.ink }}>{label}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
