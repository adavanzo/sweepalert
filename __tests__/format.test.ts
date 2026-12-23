import { DateTime } from 'luxon';

import { decorateCar, headline, minutesLeft, seasonText, untilText, upcomingSweeps, weekAhead, windowText } from '../src/services/format';
import { isOppositeSide } from '../src/services/otherSide';
import { currentSweep, getNextCleaning, sweepOn } from '../src/services/scheduling';
import { LIGHT } from '../src/theme/tokens';
import { Car, CleaningSchedule } from '../src/types';

// otherSide also exports a hook that reaches the native location module.
jest.mock('../src/data/providers', () => ({ getProvider: jest.fn() }));
jest.mock('../src/services/log', () => ({ log: { warn: jest.fn(), debug: jest.fn() } }));

const TZ = 'America/New_York';
const at = (iso: string) => DateTime.fromISO(iso, { zone: TZ }).toMillis();

function schedule(overrides: Partial<CleaningSchedule> = {}): CleaningSchedule {
  return {
    blockId: 'test',
    rules: [{ weekday: 4, weeksOfMonth: [] }], // every Thursday
    windowStart: '08:00',
    windowEnd: '12:00',
    side: 'even',
    season: { startMonth: 4, startDay: 1, endMonth: 11, endDay: 30 },
    timezone: TZ,
    address: 'Beacon St',
    blockLabel: 'Beacon Hill · even side, Arlington St → Berkeley St',
    scheduleLabel: 'Cleaned every Thu, 8am–12pm',
    seasonLabel: 'APR 1 – NOV 30 · SEASONAL',
    ...overrides,
  };
}

function car(name: string, now: number, s: CleaningSchedule | undefined = schedule()): Car {
  return {
    id: name,
    name,
    color: '#2f6f8f',
    reminders: [],
    createdAt: 0,
    location: { carId: name, lat: 0, lng: 0, address: '112 Beacon St, Boston', blockId: 'test', savedAt: 0 },
    schedule: s,
    nextCleaning: s ? (getNextCleaning(s, new Date(now))?.getTime() ?? null) : null,
  } as unknown as Car;
}

// 2026-08-13 is a Thursday.
const WED_EVENING = at('2026-08-12T17:38');
const SWEEPING = at('2026-08-13T09:00');

describe('sweepOn / currentSweep', () => {
  it('agrees with getNextCleaning on the start', () => {
    const next = getNextCleaning(schedule(), new Date(WED_EVENING))!;
    expect(sweepOn(schedule(), DateTime.fromJSDate(next))!.start.toMillis()).toBe(next.getTime());
  });

  it('is null on other days and out of season', () => {
    expect(sweepOn(schedule(), DateTime.fromMillis(WED_EVENING))).toBeNull();
    expect(sweepOn(schedule(), DateTime.fromMillis(at('2026-12-24T09:00')))).toBeNull();
  });

  it('uses explicit dates when a city publishes them', () => {
    const s = schedule({ rules: [], explicitDates: ['2026-08-18'] });
    expect(sweepOn(s, DateTime.fromMillis(at('2026-08-18T10:00')))).not.toBeNull();
    expect(sweepOn(s, DateTime.fromMillis(at('2026-08-13T10:00')))).toBeNull();
  });

  it('covers the window from its start up to its end', () => {
    expect(currentSweep(schedule(), at('2026-08-13T07:59'))).toBeNull();
    expect(currentSweep(schedule(), at('2026-08-13T08:00'))).not.toBeNull();
    expect(currentSweep(schedule(), at('2026-08-13T12:00'))).toBeNull();
  });

  it('follows an overnight window past midnight', () => {
    const s = schedule({ windowStart: '22:00', windowEnd: '02:00' });
    expect(currentSweep(s, at('2026-08-14T01:00'))).not.toBeNull();
    expect(currentSweep(s, at('2026-08-14T02:00'))).toBeNull();
  });
});

describe('decorateCar', () => {
  it('never calls a car safe while its side is being swept', () => {
    const v = decorateCar(car('Honda', SWEEPING), SWEEPING, LIGHT);
    expect(v.sweeping).toBe(true);
    expect(v.status.key).toBe('now');
    expect(v.countdown).toBe('Now');
  });

  it('describes the next sweep', () => {
    const v = decorateCar(car('Honda', WED_EVENING), WED_EVENING, LIGHT);
    expect(v.spot).toBe('112 Beacon St, even side');
    expect(v.nextLabel).toBe('Thu, Aug 13 at 8am');
    expect(v.countdown).toBe('14h 22m');
    expect(windowText(v.sweep!)).toBe('8am–12pm');
  });
});

describe('headline', () => {
  const lines = (now: number, ...cars: Car[]) => headline(cars.map((x) => decorateCar(x, now, LIGHT)), now);
  const monday = schedule({ rules: [{ weekday: 1, weeksOfMonth: [] }] });

  it('covers tomorrow, later, now and nothing', () => {
    expect(lines(WED_EVENING, car('Honda', WED_EVENING))).toEqual(['Nothing today.', 'One move tomorrow.']);
    expect(lines(WED_EVENING, car('Subaru', WED_EVENING, monday))).toEqual(['Nothing today.', 'Next move Monday.']);
    expect(lines(SWEEPING, car('Honda', SWEEPING), car('Subaru', SWEEPING, monday))).toEqual([
      'Move Honda now.',
      'Next move Monday.',
    ]);
    expect(lines(SWEEPING, car('Honda', SWEEPING))).toEqual(['Move Honda now.', 'Nothing else coming up.']);
    const winter = at('2026-12-23T12:00');
    // Next April is still a sweep on record; only an empty calendar says "none".
    expect(lines(winter, car('Honda', winter, schedule({ rules: [], explicitDates: ['2026-08-18'] })))).toEqual([
      'Nothing to move.',
      'No sweeps scheduled.',
    ]);
  });
});

describe('week strip and lists', () => {
  it('marks sweep days until their window is over', () => {
    const marked = (now: number) => weekAhead([car('Honda', now)], now).filter((d) => d.cars.length).map((d) => d.day);
    expect(marked(WED_EVENING)).toEqual([13]);
    expect(marked(SWEEPING)).toEqual([13]);
    expect(marked(at('2026-08-13T13:00'))).toEqual([]);
  });

  it('lists the sweep in progress first', () => {
    expect(upcomingSweeps(schedule(), SWEEPING).map((w) => w.start.toISODate())).toEqual(['2026-08-13', '2026-08-20', '2026-08-27']);
  });

  it('reads naturally', () => {
    const next = DateTime.fromISO('2026-08-13T08:00', { zone: TZ });
    expect(untilText(next, WED_EVENING)).toBe('8am tomorrow');
    expect(untilText(next, at('2026-08-10T08:00'))).toBe('Thursday');
    expect(minutesLeft(47.9 * 60_000)).toBe('48 minutes');
    expect(minutesLeft(60_000)).toBe('1 minute');
    expect(minutesLeft(72 * 60_000)).toBe('1h 12m');
    expect(seasonText('APR 1 – NOV 30 · SEASONAL')).toBe('Apr 1 – Nov 30, seasonal');
  });
});

describe('isOppositeSide', () => {
  const odd = schedule({ side: 'odd', blockLabel: 'Beacon Hill · odd side, Arlington St → Berkeley St' });
  it('accepts only the other curb of the same block', () => {
    expect(isOppositeSide(schedule(), odd)).toBe(true);
    expect(isOppositeSide(schedule(), schedule())).toBe(false);
    expect(isOppositeSide(schedule(), { ...odd, address: 'Newbury St' })).toBe(false);
    expect(isOppositeSide(schedule(), { ...odd, blockLabel: 'Beacon Hill · odd side, Berkeley St → Clarendon St' })).toBe(false);
    expect(isOppositeSide(schedule(), null)).toBe(false);
  });
});
