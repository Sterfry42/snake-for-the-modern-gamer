import { describe, expect, it } from 'vitest';
import { planCropDelivery } from '../definitions/worldWorkQuests.js';

describe('harvest order delivery', () => {
  const order = { cropId: 'cabbage', label: 'Cabbage', quantity: 4 };
  const cropOf = (id: string) => (id.startsWith('cabbage') ? 'cabbage' : 'radish');
  it('combines qualities without consuming unrelated or surplus produce', () => {
    expect(
      planCropDelivery(
        order,
        [
          ['cabbage-normal', 2],
          ['radish', 10],
          ['cabbage-good', 5],
        ],
        cropOf,
      ),
    ).toEqual([
      ['cabbage-normal', 2],
      ['cabbage-good', 2],
    ]);
  });
  it('returns no debit plan if there is insufficient produce', () => {
    expect(
      planCropDelivery(
        order,
        [
          ['cabbage-normal', 3],
          ['radish', 10],
        ],
        cropOf,
      ),
    ).toBeNull();
  });
});
