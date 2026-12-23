import React from 'react';
import { Pressable, View } from 'react-native';

import { Num, T } from '../../components/primitives';
import { useTheme } from '../../theme/ThemeContext';

export type CaptureMode = 'gps' | 'nfc';

type Props = {
  capture: CaptureMode;
  located: boolean;
  accuracyM: number | null;
  permDenied: boolean;
  onUseGps: () => void;
  onUseNfc: () => void;
};

/**
 * The "location is off" retry banner plus the GPS / NFC capture buttons.
 * Rendered as a fragment so both stay direct children of the Screen and keep
 * its gap spacing exactly as before.
 */
export function CaptureControls({ capture, located, accuracyM, permDenied, onUseGps, onUseNfc }: Props) {
  const { c } = useTheme();
  return (
    <>
      {permDenied && (
        <Pressable
          onPress={onUseGps}
          accessibilityRole="button"
          style={{ minHeight: 44, justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 22, backgroundColor: c.warnT }}
        >
          <T style={{ fontSize: 14, fontWeight: '600', color: c.warn }}>
            Location is off. Drop the pin manually, or tap to try GPS again.
          </T>
        </Pressable>
      )}

      <View style={{ flexDirection: 'row', gap: 9 }}>
        <CaptureBtn
          active={capture === 'gps'}
          title={located ? 'Re-center on me' : 'Use my location'}
          sub={accuracyM != null ? `Accurate to ±${Math.round(accuracyM)}m` : 'Phone GPS'}
          onPress={onUseGps}
        />
        <CaptureBtn
          active={capture === 'nfc'}
          title="Tap NFC tag in car"
          sub="Hands-free, no app"
          onPress={onUseNfc}
        />
      </View>
    </>
  );
}

function CaptureBtn({ active, title, sub, onPress }: { active: boolean; title: string; sub: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={{
        flex: 1,
        minHeight: 56,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: active ? c.accent : c.line,
        backgroundColor: active ? c.accent : c.card,
      }}
    >
      <T style={{ fontSize: 14, fontWeight: '600', textAlign: 'center', color: active ? c.onAccent : c.ink }}>{title}</T>
      <Num style={{ fontSize: 13, marginTop: 2, textAlign: 'center', color: active ? c.onAccent : c.dim }}>{sub}</Num>
    </Pressable>
  );
}
