import { normalizeStreet } from '../data/providers/bostonMapping';
import { ParkingSpot } from '../types';

/**
 * Where to say the car is. The saved address is the pin's geocoded one; if the
 * user picked a different street, that address names the wrong street, so show
 * their pick (without the house number, which belonged to the other street).
 */
export function spotAddress({ address, choice }: Pick<ParkingSpot, 'address' | 'choice'>): string {
  if (!choice) return address;
  const onPickedStreet = ` ${normalizeStreet(address)} `.includes(` ${normalizeStreet(choice.street)} `);
  return onPickedStreet ? address : choice.street;
}
