import { carIdFromNotification, openPending, parsePending } from '../src/services/pendingSpots';
import { Car } from '../src/types';

const car = (id: string, savedAt?: number): Car => ({
  id, name: id, color: '#000', plate: '', reminders: [], createdAt: 0,
  location: savedAt == null ? undefined : { carId: id, lat: 42, lng: -71, address: 'x', blockId: 'b', savedAt },
});
const raw = (at: number) => ({ lat: 42.35, lng: -71.07, accuracy: 9, at });

describe('parsePending', () => {
  it('reads valid entries', () => {
    expect(parsePending({ a: raw(5) })).toEqual([{ carId: 'a', lat: 42.35, lng: -71.07, accuracyM: 9, at: 5 }]);
  });
  it('treats missing or invalid accuracy as unknown', () => {
    expect(parsePending({ a: { lat: 1, lng: 2, at: 3 } })[0].accuracyM).toBeNull();
    expect(parsePending({ a: { ...raw(3), accuracy: -1 } })[0].accuracyM).toBeNull();
  });
  it.each([undefined, null, 'x', {}, { a: null }, { a: { lat: '42', lng: -71, at: 1 } }, { a: { ...raw(1), lat: 200 } }])(
    'drops unusable data %#',
    (v) => expect(parsePending(v)).toEqual([]),
  );
});

describe('openPending', () => {
  it('asks about unparked cars and spots newer than the saved one, newest first', () => {
    const p = parsePending({ a: raw(10), b: raw(20) });
    expect(openPending(p, [car('a'), car('b', 15)]).map((x) => x.carId)).toEqual(['b', 'a']);
  });
  it('stops asking once the car was parked by hand or the spot was saved', () => {
    expect(openPending(parsePending({ a: raw(10) }), [car('a', 11)])).toEqual([]);
  });
  it('ignores cars that no longer exist', () => {
    expect(openPending(parsePending({ gone: raw(10) }), [car('a')])).toEqual([]);
  });
});

it('recognizes only its own notifications', () => {
  expect(carIdFromNotification('sweepalert.parked.car_1')).toBe('car_1');
  expect(carIdFromNotification('some-reminder-id')).toBeNull();
});
