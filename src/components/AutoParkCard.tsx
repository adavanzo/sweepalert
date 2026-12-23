import React, { useState } from 'react';
import { Alert, Linking, View } from 'react-native';

import { autoParkSupported } from '../services/autoPark';
import { getPermissionState, requestPermission } from '../services/notifications';
import { useTheme } from '../theme/ThemeContext';
import { Button } from './Button';
import { Card, T } from './primitives';

/** How to link one car's Bluetooth to SweepAlert through iOS Shortcuts. */
export function AutoParkCard({ carName }: { carName: string }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  if (!autoParkSupported) return null;

  const steps = [
    'In Shortcuts, open Automation, tap +, then choose Bluetooth.',
    `Pick the Bluetooth device in ${carName}. Turn on “Is Disconnected”, turn off “Is Connected”, and choose “Run Immediately”.`,
    'Create a new blank automation and add “Get Current Location”.',
    `Add SweepAlert’s “Record Parked Car”. Set the car to ${carName} and the location to “Current Location”.`,
    'Run it once with the play button and allow location access when asked.',
  ];

  const openShortcuts = async () => {
    // The question arrives as a notification, so make sure those can show.
    if ((await getPermissionState()) === 'undetermined') await requestPermission();
    try {
      await Linking.openURL('shortcuts://');
    } catch {
      Alert.alert('Shortcuts isn’t available', 'Install Apple’s Shortcuts app from the App Store, then try again.');
    }
  };

  return (
    <Card style={{ gap: 12 }}>
      <T accessibilityRole="header" style={{ fontSize: 17, fontWeight: '600' }}>Parking detection</T>
      <T style={{ fontSize: 13.5, color: c.dim }}>
        When your iPhone disconnects from {carName}’s Bluetooth, SweepAlert can ask to save where you parked.
      </T>
      {open ? (
        <>
          {steps.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
              <T style={{ fontSize: 14, fontWeight: '600', color: c.accent }}>{i + 1}</T>
              <T style={{ fontSize: 14, lineHeight: 20, flex: 1 }}>{s}</T>
            </View>
          ))}
          <Button title="Open Shortcuts" onPress={openShortcuts} />
        </>
      ) : (
        <Button title="Set up Bluetooth" variant="accentTint" onPress={() => setOpen(true)} />
      )}
    </Card>
  );
}
