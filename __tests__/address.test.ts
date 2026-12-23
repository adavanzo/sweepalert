import { spotAddress } from '../src/services/address';

describe('spotAddress', () => {
  const address = '200 Commonwealth Ave';

  it('keeps the full address when the street was not changed', () => {
    expect(spotAddress({ address })).toBe(address);
    expect(spotAddress({ address, choice: { street: 'Commonwealth Ave', side: 'odd' } })).toBe(address);
    expect(spotAddress({ address: '10 Beacon Street', choice: { street: 'Beacon St' } })).toBe('10 Beacon Street');
  });

  it('names the picked street when it differs from the pin address', () => {
    expect(spotAddress({ address, choice: { street: 'Newbury St', side: 'odd' } })).toBe('Newbury St');
  });
});
