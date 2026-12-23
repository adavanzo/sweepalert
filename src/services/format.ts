/** Presentation helpers shared by the screens, driven by the scheduling engine. */
import { DateTime } from 'luxon';

import { Car, CleaningSchedule, StreetSide } from '../types';
import { Palette } from '../theme/tokens';
import { spotAddress } from './address';
import { currentSweep, getNextCleaning, SweepWindow, sweepOn } from './scheduling';

const H = 3600_000;

/** Compact countdown string: "103 days", "2d 4h", "5h 12m", or "18m 07s". */
export function formatCountdown(ms: number): string {
  if (ms <= 0) return 'moving now';
  const d = Math.floor(ms / 86400_000);
  const h = Math.floor((ms % 86400_000) / H);
  const m = Math.floor((ms % H) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  if (d >= 7) return `${d} days`;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export type StatusKey = 'now' | 'soon' | 'safe';

export interface StatusStyle {
  key: StatusKey;
  label: string;
  color: string; // text on the tint
  tint: string; // soft tint background
  curb: string; // solid paint: the curb, calendar days, dots
}

/** <2h move now, <30h soon, else safe. */
export function statusOf(ms: number, c: Palette): StatusStyle {
  if (ms < 2 * H) return { key: 'now', label: 'Move now', color: c.bad, tint: c.badT, curb: c.curbBad };
  if (ms < 30 * H) return { key: 'soon', label: 'Move soon', color: c.warn, tint: c.warnT, curb: c.curbWarn };
  return { key: 'safe', label: 'Safe', color: c.ok, tint: c.okT, curb: c.curbOk };
}

/** "8am", "8:30am". */
export function timeText(dt: DateTime): string {
  return dt.toFormat(dt.minute ? 'h:mma' : 'ha').toLowerCase();
}

/** "8am–12pm" */
export function windowText(w: SweepWindow): string {
  return `${timeText(w.start)}–${timeText(w.end)}`;
}

/** "Today", "Tomorrow", "Monday" within the week, then "Thu, Aug 27". */
export function dayText(dt: DateTime, now: number): string {
  const today = DateTime.fromMillis(now, { zone: dt.zone }).startOf('day');
  const days = Math.round(dt.startOf('day').diff(today, 'days').days);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return days > 1 && days < 7 ? dt.toFormat('cccc') : dt.toFormat('ccc, LLL d');
}

/** dayText for the middle of a sentence: "today", "tomorrow", "Monday". */
export function dayInline(dt: DateTime, now: number): string {
  const day = dayText(dt, now);
  return day === 'Today' || day === 'Tomorrow' ? day.toLowerCase() : day;
}

/** Time left for a heading, without ticking seconds: "48 minutes", "1h 12m". */
export function minutesLeft(ms: number): string {
  const min = Math.ceil(ms / 60_000);
  if (min >= 60) return formatCountdown(ms);
  return `${min} minute${min === 1 ? '' : 's'}`;
}

/** For "good until …": "8am today", "8am tomorrow", "Monday", "Thu, Aug 27". */
export function untilText(dt: DateTime, now: number): string {
  const day = dayInline(dt, now);
  return day === 'today' || day === 'tomorrow' ? `${timeText(dt)} ${day}` : day;
}

/** "even side", "both sides". */
export function sideText(side: StreetSide): string {
  return side === 'both' ? 'both sides' : `${side} side`;
}

/** Data labels like "APR 1 – NOV 30 · SEASONAL" in sentence case. */
export function seasonText(label: string): string {
  const MONTH = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/;
  return label
    .toLowerCase()
    .split(' · ')
    .map((part, p) =>
      part
        .split(' ')
        .map((w, i) => ((p === 0 && i === 0) || MONTH.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w))
        .join(' '),
    )
    .join(', ');
}

export interface CarView {
  car: Car;
  msLeft: number;
  status: StatusStyle;
  /** "112 Beacon St" */
  street: string;
  /** "112 Beacon St, even side" */
  spot: string;
  /** "Thu, Aug 13 at 8am", or why there is no date. */
  nextLabel: string;
  countdown: string;
  activeReminderCount: number;
  hasSchedule: boolean;
  /** A sweep window is in progress on the car's side right now. */
  sweeping: boolean;
  /** The sweep in progress, else the next one. */
  sweep: SweepWindow | null;
}

/** Build a view-model for a car relative to `now`. */
export function decorateCar(car: Car, now: number, c: Palette): CarView {
  const zone = car.schedule?.timezone ?? 'America/New_York';
  // `nextCleaning` skips to the following sweep once a window opens, so a sweep
  // in progress has to be checked for: that car is not fine until next time.
  const current = car.schedule ? currentSweep(car.schedule, now) : null;
  const next =
    car.schedule && car.nextCleaning != null
      ? sweepOn(car.schedule, DateTime.fromMillis(car.nextCleaning, { zone }))
      : null;
  const sweep = current ?? next;
  const hasSchedule = !!sweep;
  const msLeft = current ? 0 : car.nextCleaning != null ? car.nextCleaning - now : Number.POSITIVE_INFINITY;
  // Parked outside coverage (location but no schedule) is a neutral state, not
  // "Safe": don't imply an all-clear when we simply have no data.
  const status: StatusStyle = hasSchedule
    ? statusOf(msLeft, c)
    : { key: 'safe', label: car.location ? 'No schedule' : 'Not parked', color: c.dim, tint: c.card2, curb: c.curb };

  const nextLabel = sweep
    ? `${sweep.start.toFormat('ccc, LLL d')} at ${timeText(sweep.start)}`
    : car.schedule
      ? 'Off-season, no sweep scheduled'
      : car.location
        ? 'No cleaning schedule here'
        : 'Not parked yet';

  const street = car.location ? spotAddress(car.location).split(',')[0] : 'No parking spot saved';

  return {
    car,
    msLeft,
    status,
    street,
    spot: car.schedule && car.location ? `${street}, ${sideText(car.schedule.side)}` : street,
    nextLabel,
    countdown: current ? 'Now' : hasSchedule ? formatCountdown(msLeft) : status.label,
    activeReminderCount: car.reminders.filter((r) => r.enabled).length,
    hasSchedule,
    sweeping: !!current,
    sweep,
  };
}

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const moves = (n: number) => `${COUNT[n] ?? n} move${n === 1 ? '' : 's'}`;

/** The two-line headline over My cars: today, then what comes after. */
export function headline(views: CarView[], now: number): [string, string] {
  const due = views.filter((v) => v.sweep);
  if (due.length === 0) return ['Nothing to move.', 'No sweeps scheduled.'];
  const urgent = due.filter((v) => v.sweeping || v.status.key === 'now');
  const today = due.filter((v) => dayText(v.sweep!.start, now) === 'Today').length;
  const first =
    urgent.length === 1
      ? `Move ${urgent[0].car.name} now.`
      : urgent.length > 1
        ? `${moves(urgent.length)} to make now.`
        : today
          ? `${moves(today)} today.`
          : 'Nothing today.';
  const later = due.filter((v) => !urgent.includes(v) && dayText(v.sweep!.start, now) !== 'Today');
  const tomorrow = later.filter((v) => dayText(v.sweep!.start, now) === 'Tomorrow').length;
  if (tomorrow) return [first, `${moves(tomorrow)} tomorrow.`];
  if (!later.length) return [first, 'Nothing else coming up.'];
  const soonest = later.reduce((a, v) => (v.msLeft < a.msLeft ? v : a));
  return [first, `Next move ${dayText(soonest.sweep!.start, now)}.`];
}

export interface WeekDay {
  key: string;
  letter: string;
  day: number;
  label: string;
  /** Cars with a sweep that day, by name. */
  cars: string[];
}

/** Today and the six days after it, with the cars swept on each. */
export function weekAhead(cars: Car[], now: number): WeekDay[] {
  const today = DateTime.fromMillis(now, { zone: cars.find((x) => x.schedule)?.schedule?.timezone ?? 'America/New_York' });
  return Array.from({ length: 7 }, (_, i) => {
    const d = today.startOf('day').plus({ days: i });
    return {
      key: d.toISODate()!,
      letter: d.toFormat('ccccc'),
      day: d.day,
      label: d.toFormat('cccc, LLLL d'),
      // A window that is already over needs no move any more.
      cars: cars
        .filter((x) => {
          const w = x.schedule && sweepOn(x.schedule, d);
          return !!w && w.end.toMillis() > now;
        })
        .map((x) => x.name),
    };
  });
}

/** The next sweeps (one in progress included), for the car page. */
export function upcomingSweeps(schedule: CleaningSchedule, now: number, count = 3): SweepWindow[] {
  const current = currentSweep(schedule, now);
  const out: SweepWindow[] = current ? [current] : [];
  let from = new Date(now);
  while (out.length < count) {
    const next = getNextCleaning(schedule, from);
    const w = next && sweepOn(schedule, DateTime.fromJSDate(next));
    if (!w) break;
    out.push(w);
    from = new Date(next.getTime() + 60_000); // step just past this one
  }
  return out;
}
