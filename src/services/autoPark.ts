/**
 * Bridge to the iOS "Record Parked Car" Shortcuts action (plugins/autoPark).
 *
 * iOS doesn't tell apps about a car's regular Bluetooth in the background, but a
 * Shortcuts automation can react to it. The action runs without opening the app
 * (so it works while the phone is locked), leaves the location in NSUserDefaults
 * and posts a notification; the app then asks before saving anything.
 *
 * React Native's Settings module is the NSUserDefaults bridge. iOS only: on
 * Android everything here is a no-op.
 */
import { useEffect, useState } from 'react';
import { Platform, Settings } from 'react-native';

import { useStore } from '../state/store';
import { CARS_KEY, openPending, parsePending, PENDING_KEY, PendingSpot } from './pendingSpots';

export type { PendingSpot } from './pendingSpots';

/** App Intents need iOS 16. */
export const autoParkSupported = Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) >= 16;

function readRaw(): unknown {
  return autoParkSupported ? Settings.get(PENDING_KEY) : undefined;
}

// In-app listeners: Settings only reports changes made natively, not our own.
const listeners = new Set<() => void>();

/** Forget a detected spot ("Not parked here"). */
export function dismissPending(carId: string): void {
  if (!autoParkSupported) return;
  const rest = { ...((readRaw() as Record<string, unknown> | undefined) ?? {}) };
  delete rest[carId];
  Settings.set({ [PENDING_KEY]: rest });
  listeners.forEach((l) => l());
}

/** Detected spots waiting for the user's yes/no; updates live. */
export function usePendingSpots(): PendingSpot[] {
  const cars = useStore((s) => s.cars);
  const [raw, setRaw] = useState(readRaw);
  useEffect(() => {
    if (!autoParkSupported) return;
    const update = () => setRaw(readRaw());
    update();
    listeners.add(update);
    const watch = Settings.watchKeys(PENDING_KEY, update);
    return () => {
      listeners.delete(update);
      Settings.clearWatch(watch);
    };
  }, []);
  return openPending(parsePending(raw), cars);
}

/** Keep the car list the Shortcuts action offers in step with the app's cars. */
export function useShareCarsWithShortcuts(): void {
  const hydrated = useStore((s) => s.hydrated && !s.loadError);
  const list = useStore((s) => JSON.stringify(s.cars.map(({ id, name }) => ({ id, name }))));
  useEffect(() => {
    if (autoParkSupported && hydrated) Settings.set({ [CARS_KEY]: JSON.parse(list) });
  }, [hydrated, list]);
}
