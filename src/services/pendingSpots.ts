/**
 * Pure rules for spots detected by the iOS "Record Parked Car" Shortcuts action
 * (plugins/autoPark). No native imports; see __tests__/pendingSpots.test.ts.
 * The device side (NSUserDefaults) lives in autoPark.ts.
 */
import { Car } from '../types';

/** Where a car's Bluetooth disconnected: a suggestion until the user saves it. */
export interface PendingSpot {
  carId: string;
  lat: number;
  lng: number;
  accuracyM: number | null;
  /** When it was detected (epoch ms). */
  at: number;
}

/** NSUserDefaults keys and notification ids shared with CarParkedIntent.swift. */
export const PENDING_KEY = 'sweepalert.pendingSpots';
export const CARS_KEY = 'sweepalert.cars';
const NOTIFICATION_PREFIX = 'sweepalert.parked.';

/** Car id from a "Subaru parked?" notification id, or null for any other one. */
export function carIdFromNotification(identifier: string): string | null {
  return identifier.startsWith(NOTIFICATION_PREFIX) ? identifier.slice(NOTIFICATION_PREFIX.length) : null;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Read the stored `{ [carId]: { lat, lng, accuracy?, at } }`, dropping bad entries. */
export function parsePending(raw: unknown): PendingSpot[] {
  if (!raw || typeof raw !== 'object') return [];
  const out: PendingSpot[] = [];
  for (const [carId, value] of Object.entries(raw)) {
    const v = (value ?? {}) as Record<string, unknown>;
    if (!finite(v.lat) || !finite(v.lng) || !finite(v.at)) continue;
    if (Math.abs(v.lat) > 90 || Math.abs(v.lng) > 180) continue;
    out.push({ carId, lat: v.lat, lng: v.lng, accuracyM: finite(v.accuracy) && v.accuracy > 0 ? v.accuracy : null, at: v.at });
  }
  return out;
}

/**
 * The detections still worth asking about, newest first: the car exists and
 * hasn't been parked by the user since (which includes saving this very spot).
 */
export function openPending(pending: PendingSpot[], cars: Car[]): PendingSpot[] {
  return pending
    .filter((p) => {
      const car = cars.find((c) => c.id === p.carId);
      return !!car && (car.location?.savedAt ?? 0) < p.at;
    })
    .sort((a, b) => b.at - a.at);
}
