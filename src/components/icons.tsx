import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

export type IconName = 'Cars' | 'Park' | 'Lookup' | 'Alerts' | 'Settings' | 'back' | 'plus' | 'chevron';

/** The app's line icons, on a 24pt grid. */
export function Icon({ name, color, size = 24, strokeWidth = 1.8 }: { name: IconName; color: string; size?: number; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {SHAPES[name]}
    </Svg>
  );
}

const SHAPES: Record<IconName, React.ReactNode> = {
  Cars: <Path d="M4 13l1.8-5a2.5 2.5 0 0 1 2.4-1.7h7.6A2.5 2.5 0 0 1 18.2 8L20 13v5h-3v-2H7v2H4zM4.5 12.5h15" />,
  Park: (
    <>
      <Path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <Circle cx={12} cy={10} r={2.3} />
    </>
  ),
  Lookup: (
    <>
      <Circle cx={11} cy={11} r={6} />
      <Path d="M15.5 15.5L20 20" />
    </>
  ),
  Alerts: <Path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4" />,
  Settings: (
    <>
      <Path d="M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9" />
      <Circle cx={15} cy={7.5} r={2} />
      <Circle cx={9} cy={16.5} r={2} />
    </>
  ),
  back: <Path d="M14.5 5.5L8 12l6.5 6.5" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  chevron: <Path d="M9.5 6l6 6-6 6" />,
};
