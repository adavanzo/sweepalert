import React from 'react';
import { View } from 'react-native';

import { WeekDay } from '../services/format';
import { useTheme } from '../theme/ThemeContext';
import { T } from './primitives';

/** The next seven days; sweep days are filled, today is ringed. */
export function WeekStrip({ days, urgent }: { days: WeekDay[]; urgent?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {days.map((d, i) => {
        const swept = d.cars.length > 0;
        const fill = !swept ? 'transparent' : i === 0 && urgent ? c.curbBad : i < 2 ? c.curbWarn : c.curbOk;
        return (
          <View
            key={d.key}
            accessible
            accessibilityLabel={`${i === 0 ? 'Today, ' : ''}${d.label}. ${swept ? `Sweep: ${d.cars.join(', ')}` : 'No sweep'}`}
            style={{ alignItems: 'center', gap: 6, width: 44 }}
          >
            <T style={{ fontSize: 13, fontWeight: '500', color: c.dim }}>{d.letter}</T>
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: fill,
                borderWidth: i === 0 ? 1.5 : 0,
                borderColor: c.ink,
              }}
            >
              <T style={{ fontSize: 16, fontWeight: '600', color: swept ? c.onCurb : c.ink }}>{d.day}</T>
            </View>
          </View>
        );
      })}
    </View>
  );
}
