/**
 * Pure translation between raw Analyze Boston CKAN rows and our CleaningSchedule.
 * No device/native imports here so it is fully unit-testable (see
 * __tests__/bostonMapping.test.ts). Network + config live in bostonApi.ts.
 */
import { CleaningRule, CleaningSchedule, Season, StreetSide } from '../../types';

const TZ = 'America/New_York';
const SEASON_SEASONAL: Season = { startMonth: 4, startDay: 1, endMonth: 11, endDay: 30 };
/**
 * These districts keep daytime sweeping into winter: Mar 1 – Dec 31. The dataset
 * has no column for it (rows just say year_round = false).
 * https://www.boston.gov/departments/public-works/street-sweeping-city
 */
const SEASON_EXTENDED: Season = { startMonth: 3, startDay: 1, endMonth: 12, endDay: 31 };
const EXTENDED_DISTRICTS = ['north end', 'south end', 'beacon hill'];
const SEASON_YEAR_ROUND: Season = { startMonth: 1, startDay: 1, endMonth: 12, endDay: 31 };

/** Raw CKAN row shape (only the fields we consume). */
export interface SweepRow {
  _id: number;
  main_id: number;
  st_name: string;
  dist_name: string;
  side: string; // "Even" | "Odd" | "" | ...
  from: string;
  to: string;
  start_time: string; // "HH:MM"
  end_time: string;
  // CKAN returns Postgres booleans as the strings "t"/"f" (not JS booleans),
  // so these are typed loosely and read through truthy().
  week_1: SweepBool; week_2: SweepBool; week_3: SweepBool; week_4: SweepBool; week_5: SweepBool;
  sunday: SweepBool; monday: SweepBool; tuesday: SweepBool; wednesday: SweepBool;
  thursday: SweepBool; friday: SweepBool; saturday: SweepBool;
  every_day: SweepBool;
  year_round: SweepBool;
}

/** A boolean column as CKAN may return it: real boolean, or "t"/"f"/"true"/"1". */
export type SweepBool = boolean | string | number | null | undefined;

/** Robust truthiness for CKAN boolean columns ("t"/"f" strings or real booleans). */
export function truthy(v: SweepBool): boolean {
  return v === true || v === 't' || v === 'true' || v === 1 || v === '1';
}

/** Normalize a street name for tolerant comparison ("Beacon Street" == "Beacon St"). */
export function normalizeStreet(s: string): string {
  return s
    .toLowerCase()
    .replace(/[.,'’]/g, '')
    .replace(/\bmount\b/g, 'mt')
    .replace(/\bsaint\b/g, 'st')
    .replace(/\bstreet\b/g, 'st')
    .replace(/\bavenue\b/g, 'ave')
    .replace(/\bplace\b/g, 'pl')
    .replace(/\broad\b/g, 'rd')
    .replace(/\bsquare\b/g, 'sq')
    .replace(/\bdrive\b/g, 'dr')
    .replace(/\bcourt\b/g, 'ct')
    .replace(/\bboulevard\b/g, 'blvd')
    .replace(/\s+/g, ' ')
    .trim();
}

const DAY_FLAGS: [keyof SweepRow, number, string][] = [
  ['sunday', 0, 'Sun'],
  ['monday', 1, 'Mon'],
  ['tuesday', 2, 'Tue'],
  ['wednesday', 3, 'Wed'],
  ['thursday', 4, 'Thu'],
  ['friday', 5, 'Fri'],
  ['saturday', 6, 'Sat'],
];

const ORDINALS = ['', '1st', '2nd', '3rd', '4th', '5th'];

export function weeksOf(row: SweepRow): number[] {
  const weeks = [row.week_1, row.week_2, row.week_3, row.week_4, row.week_5];
  const on = weeks.map((v, i) => (truthy(v) ? i + 1 : 0)).filter(Boolean);
  // All weeks (or none marked, or explicitly every_day) == every occurrence.
  return on.length === 0 || on.length === 5 || truthy(row.every_day) ? [] : on;
}

export function sideOf(row: SweepRow): StreetSide {
  const s = (row.side || '').toLowerCase();
  if (s.startsWith('even')) return 'even';
  if (s.startsWith('odd')) return 'odd';
  if (s.startsWith('north')) return 'north';
  if (s.startsWith('south')) return 'south';
  if (s.startsWith('east')) return 'east';
  if (s.startsWith('west')) return 'west';
  return 'both';
}

/** "8:00" -> "8am", "12:00" -> "12pm", "00:01" -> "12:01am". */
export function clockLabel(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  const ampm = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12}${ampm}` : `${h12}:${String(m).padStart(2, '0')}${ampm}`;
}

function describe(rules: CleaningRule[], row: SweepRow): string {
  const weeks = rules[0]?.weeksOfMonth ?? [];
  const window = `${clockLabel(row.start_time)}–${clockLabel(row.end_time)}`;
  // All seven weekdays every week == daily sweeping (common on arterials).
  if (rules.length === 7 && weeks.length === 0) return `Cleaned daily, ${window}`;
  const days = rules.map((r) => DAY_FLAGS.find((d) => d[1] === r.weekday)?.[2] ?? '').filter(Boolean);
  const weekPart = weeks.length ? weeks.map((w) => ORDINALS[w]).join(' & ') + ' ' : 'every ';
  return `Cleaned ${weekPart}${days.join(' & ')}, ${window}`;
}

/** The row's sweeping season and its display label. */
export function seasonOf(row: SweepRow): { season: Season; label: string } {
  if (truthy(row.year_round)) return { season: SEASON_YEAR_ROUND, label: 'YEAR-ROUND SWEEPING' };
  const district = (row.dist_name || '').toLowerCase();
  return EXTENDED_DISTRICTS.some((d) => district.startsWith(d))
    ? { season: SEASON_EXTENDED, label: 'MAR 1 – DEC 31 · SEASONAL' }
    : { season: SEASON_SEASONAL, label: 'APR 1 – NOV 30 · SEASONAL' };
}

/** Convert a live CKAN row into our CleaningSchedule. */
export function rowToSchedule(row: SweepRow): CleaningSchedule {
  const weeks = weeksOf(row);
  const rules: CleaningRule[] = DAY_FLAGS.filter(([flag]) => truthy(row[flag])).map(([, weekday]) => ({
    weekday,
    weeksOfMonth: weeks,
  }));
  // Defensive: if the row somehow has no day set, treat as every Thursday.
  if (rules.length === 0) rules.push({ weekday: 4, weeksOfMonth: [] });

  const sideLabel = row.side ? `${sideOf(row)} side` : 'both sides';
  const { season, label: seasonLabel } = seasonOf(row);
  const segment = [row.from, row.to].filter(Boolean).join(' → ');

  return {
    blockId: `bos-${row.main_id ?? row._id}`,
    rules,
    windowStart: row.start_time,
    windowEnd: row.end_time,
    side: sideOf(row),
    season,
    timezone: TZ,
    address: row.st_name,
    blockLabel: [row.dist_name, [sideLabel, segment].filter(Boolean).join(', ')].filter(Boolean).join(' · '),
    scheduleLabel: describe(rules, row),
    seasonLabel,
  };
}

export interface PickOptions {
  /** Neighborhood hint (from SAM), used to disambiguate cross-city streets. */
  neighborhood?: string;
  /** Which side of the street the point is on (from SAM geometry). */
  side?: StreetSide;
  /**
   * Street names near the point (from SAM). A sweeping segment is bounded by two
   * cross streets (`from`/`to`); the correct block is the one whose bounds are
   * near you — this is what pins the right block among a street's many segments.
   */
  crossStreets?: string[];
}

/** Does a row's district match the point's neighborhood? Tolerant substring match. */
function neighborhoodMatches(row: SweepRow, neighborhood: string): boolean {
  const d = (row.dist_name || '').toLowerCase();
  const n = neighborhood.toLowerCase();
  if (!d || !n) return false;
  // dist_name is often more specific ("Back Bay (Even side)", "North Dorchester").
  return d.includes(n) || (n.length > 2 && d.length > 2 && n.includes(d));
}

/**
 * Sweeping districts (dist_name) that can cover each neighborhood. The two maps
 * don't share borders or names (there is no "Mattapan" or "Roslindale" district),
 * so this lists every district found on a neighborhood's streets, plus adjacent
 * ones. Built by matching the full dataset to SAM + BPDA geometry, Dec 2026.
 * Deliberately generous: wrongly hiding a schedule means a missed reminder.
 */
const DISTRICTS_BY_NEIGHBORHOOD: Record<string, string[]> = {
  allston: ['allston/brighton'],
  brighton: ['allston/brighton'],
  'back bay': ['back bay', 'fenway/kenmore', 'allston/brighton', 'south end', 'roxbury', 'beacon hill', 'chinatown'],
  'bay village': ['back bay', 'south end', 'chinatown', 'downtown', 'roxbury'],
  'beacon hill': ['beacon hill', 'west end', 'downtown', 'back bay'],
  charlestown: ['charlestown'],
  chinatown: ['chinatown', 'downtown', 'south end', 'back bay'],
  dorchester: ['north dorchester', 'south dorchester', 'roxbury', 'south boston', 'jamaica plain'],
  downtown: ['downtown', 'chinatown', 'beacon hill', 'west end', 'north end', 'back bay', 'south boston', 'south end'],
  'east boston': ['east boston'],
  fenway: ['fenway/kenmore', 'back bay', 'allston/brighton', 'mission hill', 'roxbury', 'south end'],
  'hyde park': ['hyde park', 'west roxbury', 'jamaica plain', 'south dorchester'],
  'jamaica plain': ['jamaica plain', 'mission hill', 'roxbury', 'west roxbury'],
  'leather district': ['chinatown', 'downtown', 'south boston'],
  longwood: ['mission hill', 'fenway/kenmore', 'roxbury'],
  mattapan: ['south dorchester', 'north dorchester', 'hyde park', 'roxbury', 'jamaica plain'],
  'mission hill': ['mission hill', 'roxbury', 'jamaica plain', 'fenway/kenmore'],
  'north end': ['north end', 'downtown', 'west end'],
  roslindale: ['jamaica plain', 'west roxbury', 'hyde park', 'roxbury', 'south dorchester'],
  roxbury: [
    'roxbury', 'north dorchester', 'south dorchester', 'south end', 'mission hill', 'jamaica plain',
    'fenway/kenmore', 'back bay',
  ],
  'south boston': ['south boston', 'downtown', 'south end', 'north dorchester', 'south dorchester'],
  'south boston waterfront': ['south boston', 'downtown'],
  'south end': ['south end', 'roxbury', 'back bay', 'chinatown', 'downtown', 'north dorchester'],
  'west end': ['west end', 'beacon hill', 'north end', 'downtown'],
  'west roxbury': ['west roxbury', 'jamaica plain', 'hyde park'],
};
const ALL_DISTRICTS = new Set(Object.values(DISTRICTS_BY_NEIGHBORHOOD).flat());

/**
 * Could this row be on a street in `neighborhood`? Street names repeat across
 * Boston (Byron St is in both Beacon Hill and East Boston), so a row from a
 * district that can't cover the point is a different street. Citywide or
 * unrecognized districts ("Multiple", "DCR") and neighborhoods stay eligible.
 */
function couldCover(row: SweepRow, neighborhood: string): boolean {
  const districts = DISTRICTS_BY_NEIGHBORHOOD[neighborhood.toLowerCase()];
  const d = (row.dist_name || '').trim().toLowerCase();
  return !districts || !ALL_DISTRICTS.has(d) || districts.includes(d);
}

/**
 * Choose the sweeping row that applies to a point, or null if none does:
 *   1. drop same-named streets in other parts of the city (see couldCover),
 *   2. side must match (Even/Odd from SAM geometry; side-agnostic rows always apply),
 *   3. score the rest by neighborhood + nearby cross streets and take the best.
 *
 * A street like Boylston has ~14 segments spread across Back Bay, Downtown,
 * Jamaica Plain and the Fenway. Neighborhood (point-in-polygon) rules out the
 * wrong parts of the city; the bounding cross streets then pin the exact block.
 * Neighborhood is weighted above a single cross-street so a same-neighborhood
 * block always beats a mere name coincidence elsewhere.
 */
export function pickRow(rows: SweepRow[], opts: PickOptions = {}): SweepRow | null {
  const nb = opts.neighborhood?.trim();
  const eligible = nb ? rows.filter((r) => couldCover(r, nb)) : rows;
  if (eligible.length === 0) return null;

  let pool = eligible;
  if (opts.side && opts.side !== 'both') {
    const sideMatch = eligible.filter((r) => {
      const s = sideOf(r);
      return s === opts.side || s === 'both';
    });
    if (sideMatch.length) pool = sideMatch;
  }

  const near =
    opts.crossStreets && opts.crossStreets.length
      ? new Set(opts.crossStreets.map(normalizeStreet).filter(Boolean))
      : null;

  if (nb || near) {
    const score = (r: SweepRow) =>
      (nb && neighborhoodMatches(r, nb) ? 3 : 0) +
      (near ? (near.has(normalizeStreet(r.from || '')) ? 1 : 0) + (near.has(normalizeStreet(r.to || '')) ? 1 : 0) : 0);
    const best = Math.max(...pool.map(score));
    if (best > 0) pool = pool.filter((r) => score(r) === best);
  }
  return pool[0];
}
