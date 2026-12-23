import { useEffect, useState } from 'react';

import { getProvider } from '../data/providers';
import { CleaningSchedule, StreetSide } from '../types';
import { log } from './log';

const OPPOSITE: Partial<Record<StreetSide, StreetSide>> = {
  even: 'odd',
  odd: 'even',
  north: 'south',
  south: 'north',
  east: 'west',
  west: 'east',
};

/** The "From → To" part of a block label, or '' when it has none. */
function segmentOf(s: CleaningSchedule): string {
  return s.blockLabel.split(', ').slice(1).join(', ');
}

/**
 * Is `other` really the opposite curb of the same block as `mine`? The lookup
 * falls back to the nearest thing it has (the same side, or another block of a
 * long street) when the exact row is missing, and sending someone across the
 * street on a guess gets them a ticket.
 */
export function isOppositeSide(mine: CleaningSchedule, other: CleaningSchedule | null): other is CleaningSchedule {
  return (
    !!other &&
    other.side === OPPOSITE[mine.side] &&
    other.address === mine.address &&
    segmentOf(mine) !== '' &&
    segmentOf(other) === segmentOf(mine)
  );
}

/**
 * The schedule across the street from `mine`, or null while loading and when it
 * can't be confirmed. Boston only: Cambridge's lookup is per address.
 */
export function useOtherSide(
  at: { lat: number; lng: number } | undefined,
  mine: CleaningSchedule | null | undefined,
): CleaningSchedule | null {
  const [found, setFound] = useState<{ key: string; schedule: CleaningSchedule } | null>(null);
  const side = mine && OPPOSITE[mine.side];
  const key = at && mine && side ? `${at.lat},${at.lng},${mine.blockId},${mine.side}` : '';

  useEffect(() => {
    if (!at || !mine || !side || !segmentOf(mine)) return;
    let alive = true;
    getProvider()
      .getScheduleForLocation(at.lat, at.lng, { street: mine.address, side })
      .then((s) => {
        if (alive && isOppositeSide(mine, s)) setFound({ key, schedule: s });
      })
      .catch((err) => log.warn('[otherSide] lookup failed:', err));
    return () => {
      alive = false;
    };
    // `key` covers everything the lookup depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return found && found.key === key ? found.schedule : null;
}
