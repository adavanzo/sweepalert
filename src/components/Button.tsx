import React from 'react';
import { Pressable, StyleProp, TextStyle, ViewStyle } from 'react-native';

import { useTheme } from '../theme/ThemeContext';
import { T } from './primitives';

type Variant = 'primary' | 'ghost' | 'danger' | 'accentTint';

export function Button({
  title,
  onPress,
  variant = 'primary',
  style,
  textStyle,
  testID,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  variant?: Variant;
  testID?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}) {
  const { c } = useTheme();

  const bg: Record<Variant, string> = {
    primary: c.accent,
    ghost: c.card,
    danger: c.badT,
    accentTint: c.accentT,
  };
  const fg: Record<Variant, string> = {
    primary: c.onAccent,
    ghost: c.ink,
    danger: c.bad,
    accentTint: c.accent,
  };
  const border: Record<Variant, string | undefined> = {
    primary: undefined,
    ghost: c.line,
    danger: c.badT,
    accentTint: undefined,
  };

  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      style={({ pressed }) => [
        {
          minHeight: 52,
          paddingVertical: 12,
          paddingHorizontal: 18,
          borderRadius: 26,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bg[variant],
          borderWidth: border[variant] ? 1 : 0,
          borderColor: border[variant],
          opacity: pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <T style={[{ fontWeight: '600', fontSize: 16, color: fg[variant], textAlign: 'center' }, textStyle]}>{title}</T>
    </Pressable>
  );
}
