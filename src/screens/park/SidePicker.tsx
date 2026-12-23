import React from 'react';
import { Pressable, View } from 'react-native';

import { T } from '../../components/primitives';
import { useTheme } from '../../theme/ThemeContext';
import { StreetSide } from '../../types';

type Props = {
  /** The side currently used for the lookup; neither card is lit when unknown. */
  selected: StreetSide | undefined;
  /** When each side is next swept, where that is known. */
  next: Partial<Record<StreetSide, string>>;
  onChoose: (side: StreetSide) => void;
};

const SIDES: { side: StreetSide; label: string }[] = [
  { side: 'even', label: 'Even side' },
  { side: 'odd', label: 'Odd side' },
];

/** "Which side?" selector, by the house numbers on the curb you parked at. */
export function SidePicker({ selected, next, onChoose }: Props) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {SIDES.map(({ side, label }) => {
        const on = selected === side;
        return (
          <Pressable
            key={side}
            onPress={() => onChoose(side)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={{
              flex: 1,
              gap: 4,
              minHeight: 70,
              justifyContent: 'center',
              paddingHorizontal: 15,
              borderRadius: 18,
              borderWidth: on ? 2 : 1,
              margin: on ? 0 : 1,
              borderColor: on ? c.accent : c.line,
              backgroundColor: on ? c.accentT : c.card,
            }}
          >
            <T style={{ fontSize: 16, fontWeight: '600' }}>{label}</T>
            <T style={{ fontSize: 14, color: c.dim }}>{next[side] ?? `${side === 'even' ? 'Even' : 'Odd'} house numbers`}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
