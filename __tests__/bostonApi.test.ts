import { fetchRowsForStreet } from '../src/data/providers/bostonApi';

const mockFetch = jest.fn();
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { extra: {} } } }));
jest.mock('../src/services/http', () => ({ fetchWithTimeout: (url: string) => mockFetch(url) }));

it('finds a long street whose own rows come after many cross-street matches', async () => {
  // Like the live dataset: rows merely bounded by Centre St are returned first.
  const all = [
    ...Array.from({ length: 640 }, (_, i) => ({ st_name: `Other ${i} St`, from: 'Centre St' })),
    { st_name: 'Centre St' },
  ];
  mockFetch.mockImplementation(async (url: string) => {
    const limit = Number(new URL(url).searchParams.get('limit'));
    return { ok: true, json: async () => ({ success: true, result: { records: all.slice(0, limit) } }) };
  });
  await expect(fetchRowsForStreet('Centre St')).resolves.toEqual([{ st_name: 'Centre St' }]);
});

it('returns nothing, not unrelated rows, when the street is not in the dataset', async () => {
  mockFetch.mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, result: { records: [{ st_name: 'Broadway', from: 'Silver St' }] } }),
  });
  await expect(fetchRowsForStreet('Silver St')).resolves.toEqual([]);
});
