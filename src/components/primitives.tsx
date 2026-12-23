/**
 * Small styled building blocks shared across screens. Kept deliberately thin —
 * they exist to carry the design tokens (rounded cards, labels, pills)
 * rather than to be a general UI kit.
 */
import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewProps } from 'react-native';

import { useTheme } from '../theme/ThemeContext';
import { fontFor } from '../theme/tokens';
import { Icon, IconName } from './icons';

/** Card: white rounded surface with hairline border, the design's default panel. */
export function Card({ style, children, ...rest }: ViewProps) {
  const { c } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: c.card,
          borderColor: c.line,
          borderWidth: 1,
          borderRadius: 20,
          padding: 16,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

/** Text in Onest: turns `fontWeight` into the matching font file. */
export function T({ style, children, ...rest }: TextProps) {
  const { c } = useTheme();
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  return (
    <Text {...rest} style={[{ color: c.ink }, flat, { fontFamily: fontFor(flat?.fontWeight), fontWeight: undefined }]}>
      {children}
    </Text>
  );
}

/** Small section label, sentence case ("Next sweeps"). */
export function Label({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme();
  return <T style={[{ fontSize: 14, fontWeight: '600', color: c.dim }, style]}>{children}</T>;
}

/** Text whose digits keep one width, so countdowns don't jitter. */
export function Num({ style, ...rest }: TextProps) {
  return <T {...rest} style={[{ fontVariant: ['tabular-nums'] }, style]} />;
}

/** A soft-tinted status chip. */
export function Pill({ color, tint, children }: { color: string; tint: string; children: React.ReactNode }) {
  return (
    <View style={{ paddingVertical: 6, paddingHorizontal: 11, borderRadius: 999, backgroundColor: tint }}>
      <Num style={{ fontWeight: '600', fontSize: 13, color }}>{children}</Num>
    </View>
  );
}

/** iOS-style on/off toggle track+knob from the design. */
export function Toggle({
  on,
  onPress,
  testID,
  accessibilityLabel,
}: {
  on: boolean;
  onPress: () => void;
  testID?: string;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  // Pressable (not onTouchEnd) so it also responds to mouse clicks on web.
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: on }}
      hitSlop={9}
      style={{
        width: 44,
        height: 26,
        borderRadius: 999,
        backgroundColor: on ? c.accent : c.line,
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: 3,
          left: on ? 21 : 3,
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: '#fff',
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
          elevation: 2,
        }}
      />
    </Pressable>
  );
}

/** Screen title with an optional line under it. */
export function Title({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <T accessibilityRole="header" style={{ fontSize: 27, lineHeight: 33, fontWeight: '600', letterSpacing: -0.5 }}>
        {children}
      </T>
      {sub ? <T style={{ fontSize: 15, lineHeight: 21, color: c.dim }}>{sub}</T> : null}
    </View>
  );
}

/** Round white icon button (back, add). */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  solid,
  testID,
}: {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  /** Filled with the accent color instead of the card color. */
  solid?: boolean;
  testID?: string;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: solid ? c.accent : c.card,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Icon name={icon} color={solid ? c.onAccent : c.ink} size={22} strokeWidth={2.2} />
    </Pressable>
  );
}

/** Small pill-shaped choice; one of a set is `on`. */
export function Chip({
  label,
  on,
  onPress,
  left,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  left?: React.ReactNode;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={{
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 15,
        borderRadius: 22,
        borderWidth: on ? 2 : 1,
        margin: on ? 0 : 1,
        borderColor: on ? c.accent : c.line,
        backgroundColor: on ? c.accentT : c.card,
      }}
    >
      {left}
      <T style={{ fontSize: 15, fontWeight: '600' }}>{label}</T>
    </Pressable>
  );
}
