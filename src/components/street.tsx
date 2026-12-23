import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';

import { useTheme } from '../theme/ThemeContext';

/** One car from above, nose to the right, drawn around (x, y); 100 x 44 at scale 1. */
function TopCar({ x, y, k, color, glass, flip }: { x: number; y: number; k: number; color: string; glass: string; flip?: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`}>
      <Rect x={-51} y={-20} width={102} height={44} rx={15} fill="#0b1020" opacity={0.14} />
      <Path d="M-50-9q0-12 13-13 37-3 70 0 17 2 17 22t-17 22q-33 3-70 0-13-1-13-13z" fill={color} />
      <Path d="M14-17.5q8 1.5 9 17.5t-9 17.5l-10-4.5q3-13 0-26z" fill={glass} />
      <Path d="M-31-15l9 3q-2 12 0 24l-9 3q-4-15 0-30z" fill={glass} />
      <Path d="M-19-17.5H9L2-14h-18zM-19 17.5H9L2 14h-18z" fill={glass} />
      <Path d="M44-15q4 3 5 7M44 15q4-3 5-7" stroke="#fff7dc" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M-48-14v6M-48 14v-6" stroke="#e5484d" strokeWidth={3} strokeLinecap="round" />
      <Path d="M12-22l3-4M12 22l3 4" stroke={color} strokeWidth={4} strokeLinecap="round" />
    </G>
  );
}

const GLASS = '#1d2433';

/** The car on its own, for chips and rows. */
export function CarTop({ color, width = 44 }: { color: string; width?: number }) {
  return (
    <Svg width={width} height={(width * 60) / 112} viewBox="-56 -30 112 60">
      <TopCar x={0} y={0} k={1} color={color} glass={GLASS} />
    </Svg>
  );
}

type Props = {
  /** The user's car paint. */
  color: string;
  /** Paint on the curb the car is parked at. */
  curb: string;
  /** Paint on the opposite curb; plain when nothing is known about it. */
  farCurb?: string;
  height: number;
  /** Size of the user's car (1 = 100pt long on a 356pt-wide street). */
  scale?: number;
  /** Draw the dotted "cross the street" arrow and leave room for it. */
  crossArrow?: boolean;
  /** Tags laid over the near and far lanes. */
  nearTag?: React.ReactNode;
  farTag?: React.ReactNode;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
};

const W = 356;
const WALK = 22;

/**
 * The block from above, with the user's car on the near side. A picture of which
 * curb is swept, not a map: the other cars are scenery.
 */
export function StreetView({ color, curb, farCurb, height, scale = 0.6, crossArrow, nearTag, farTag, accessibilityLabel, style }: Props) {
  const { c } = useTheme();
  const other = scale * 0.85;
  const nearY = height - WALK - 4;
  const farY = WALK + 4 + 22 * other;
  const carX = crossArrow ? 204 : 178;
  const near = crossArrow ? [] : scale > 0.7 ? [58, 298] : [64, 292];
  const far = crossArrow ? [46, 318] : [110, 250];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={[{ height, backgroundColor: c.sidewalk, overflow: 'hidden' }, style]}>
      <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="xMidYMid slice">
        <Rect x={-50} y={WALK} width={W + 100} height={height - 2 * WALK} fill={c.road} />
        <Path d={`M-50 ${height / 2}H${W + 50}`} stroke={c.lane} strokeWidth={2.5} strokeDasharray="16 13" />
        <Path d={`M-50 ${WALK}H${W + 50}`} stroke={farCurb ?? c.curb} strokeWidth={farCurb ? 6 : 3} />
        <Path d={`M-50 ${height - WALK}H${W + 50}`} stroke={curb} strokeWidth={6} />
        {far.map((x) => (
          <TopCar key={x} x={x} y={farY} k={other} color={c.otherCar} glass={c.otherGlass} flip />
        ))}
        {near.map((x) => (
          <TopCar key={x} x={x} y={nearY - 22 * other} k={other} color={c.otherCar} glass={c.otherGlass} />
        ))}
        <TopCar x={carX} y={nearY - 23 * scale} k={scale} color={color} glass={GLASS} />
        {crossArrow && (
          <>
            <Path
              d={`M${carX + 52} ${nearY - 40}C${carX + 88} ${nearY - 58} ${carX + 84} ${farY + 8} ${carX + 56} ${farY + 2}`}
              fill="none"
              stroke={c.accent}
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray="1 8"
            />
            <Path
              d={`M${carX + 64} ${farY - 7}l-12 7 9 11`}
              fill="none"
              stroke={c.accent}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </Svg>
      {farTag ? <View style={{ position: 'absolute', left: 0, right: 0, top: farY - 15, alignItems: 'center' }}>{farTag}</View> : null}
      {nearTag ? <View style={{ position: 'absolute', left: 14, top: nearY - 23 * scale - 15 }}>{nearTag}</View> : null}
    </View>
  );
}
