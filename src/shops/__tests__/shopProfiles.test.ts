import { describe, expect, it } from 'vitest';
import { CROPS, FARM_TOOLS } from '../../farming/cropCatalog.js';
import {
  DEFAULT_SHOP_OFFER_POOLS,
  DEFAULT_SHOP_PROFILES,
  resolveShopProfileTabs,
  type ResolveShopProfileContext,
  type ShopOfferPool,
  type ShopProfile,
} from '../shopProfiles.js';

const baseContext: ResolveShopProfileContext = {
  biomeId: 'elderwood-maze',
  townId: 'test-town',
  worldSeed: 'shop-profile-test',
  stockPeriod: 3,
  priceScalar: 1,
  stockCountBonus: 0,
  hasAlchemyStation: false,
};

describe('shop profile resolver', () => {
  it('Potion Maker exposes only Consumables and Items tabs with no undefined tabs', () => {
    const tabs = resolveShopProfileTabs('potion-maker', baseContext);

    expect(tabs.map((tab) => tab.id)).toEqual(['consumables', 'items']);
    expect(tabs.find((tab) => tab.id === 'consumables')?.offers).toHaveLength(2);
    const items = tabs.find((tab) => tab.id === 'items')?.offers ?? [];
    expect(items).toHaveLength(6);
    expect(items[0]?.id).toBe('alchemy-station');
    // A starter shop must reliably provide every reagent for the Phase scroll it sells.
    expect(items.map((offer) => offer.itemId)).toEqual(
      expect.arrayContaining(['ingredient-pearl-apple', 'ingredient-quartz', 'ingredient-dew']),
    );
    expect(tabs.flatMap((tab) => tab.offers).map((offer) => offer.id)).not.toContain(
      'half-price-revolver',
    );
  });

  it('Wizard exposes only explicitly configured tabs from distinct anchored and weighted pools', () => {
    const wizardTabs = resolveShopProfileTabs('wizard', baseContext);
    const potionTabs = resolveShopProfileTabs('potion-maker', baseContext);

    expect(wizardTabs.map((tab) => tab.id)).toEqual(['consumables', 'items', 'services']);
    expect(wizardTabs.find((tab) => tab.id === 'consumables')?.offers).toHaveLength(3);
    expect(wizardTabs.find((tab) => tab.id === 'items')?.offers).toHaveLength(7);
    expect(wizardTabs.find((tab) => tab.id === 'services')?.offers).toEqual([
      expect.objectContaining({ id: 'wizard-lesson', itemId: 'wizard-lesson' }),
    ]);
    expect(wizardTabs.find((tab) => tab.id === 'items')?.offers[0]?.id).toBe('alchemy-station');
    expect(wizardTabs.flatMap((tab) => tab.offers).map((offer) => offer.id)).toContain(
      'spell-tome-arcane-pulse',
    );
    expect(wizardTabs.flatMap((tab) => tab.offers).map((offer) => offer.id)).toContain(
      'mana-potion',
    );
    expect(wizardTabs.flatMap((tab) => tab.offers).map((offer) => offer.id)).not.toEqual(
      potionTabs.flatMap((tab) => tab.offers).map((offer) => offer.id),
    );
    expect(wizardTabs.flatMap((tab) => tab.offers).map((offer) => offer.id)).not.toContain(
      'half-price-revolver',
    );
  });

  it('Generic merchant exposes configured Equipment Consumables and Items tabs with configured counts', () => {
    const tabs = resolveShopProfileTabs('general-merchant', baseContext);

    expect(tabs.map((tab) => tab.id)).toEqual(['equipment', 'consumables', 'items']);
    expect(tabs.find((tab) => tab.id === 'equipment')?.offers).toHaveLength(2);
    expect(tabs.find((tab) => tab.id === 'consumables')?.offers).toHaveLength(4);
    const offers = tabs.find((tab) => tab.id === 'items')?.offers ?? [];
    const selectedSeeds = offers.filter((offer) => offer.itemId?.startsWith('seed-'));
    expect(selectedSeeds).toHaveLength(4);
    expect(new Set(selectedSeeds.map((offer) => offer.itemId)).size).toBe(4);
    expect(
      selectedSeeds.every(
        (offer) =>
          (offer.quantity ?? 0) >= 8 &&
          (offer.quantity ?? 0) <= 15 &&
          CROPS.some(
            (crop) =>
              crop.seedItemId === offer.itemId &&
              !crop.contraband &&
              crop.seasons.includes('spring'),
          ),
      ),
    ).toBe(true);
    for (const tool of FARM_TOOLS)
      expect(offers.some((offer) => offer.itemId === tool.id && offer.price > 0)).toBe(true);
    expect(offers).toHaveLength(2 + 4 + FARM_TOOLS.length);
    expect(offers).toContainEqual(
      expect.objectContaining({ id: 'personal-computer', itemId: 'personal-computer', price: 150 }),
    );
    expect(
      tabs.flatMap((tab) => tab.offers).some((offer) => offer.itemId === 'seed-cannabis'),
    ).toBe(false);
  });

  it('stocks the phone in town at 1200 score and varies village availability by seed', () => {
    const phone = (context: ResolveShopProfileContext) =>
      resolveShopProfileTabs('general-merchant', context)
        .flatMap((tab) => tab.offers)
        .find((offer) => offer.itemId === 'weapon-snakephone');
    expect(phone({ ...baseContext, isTown: true, priceScalar: 0.5 })).toMatchObject({
      price: 1200,
      quantity: 1,
    });
    const villages = Array.from({ length: 100 }, (_, i) => ({
      ...baseContext,
      townId: undefined,
      roomId: `village-${i}`,
      isTown: false,
    }));
    const stocked = villages.map((context) => Boolean(phone(context)));
    expect(stocked).toContain(true);
    expect(stocked).toContain(false);
    expect(villages.map((context) => Boolean(phone(context)))).toEqual(stocked);
  });

  it('seed shelves are deterministic for a given day and vary across days', () => {
    const a = resolveShopProfileTabs('general-merchant', { ...baseContext, season: 'autumn' });
    const b = resolveShopProfileTabs('general-merchant', { ...baseContext, season: 'autumn' });
    const seeds = (tabs: ReturnType<typeof resolveShopProfileTabs>) =>
      tabs.flatMap((tab) => tab.offers).filter((offer) => offer.itemId?.startsWith('seed-'));
    expect(seeds(a)).toEqual(seeds(b));
    expect(seeds(a).every((offer) => (offer.quantity ?? 0) >= 8)).toBe(true);
    expect(seeds(a)).not.toEqual(
      seeds(
        resolveShopProfileTabs('general-merchant', {
          ...baseContext,
          season: 'winter',
          stockPeriod: 4,
        }),
      ),
    );
  });

  it('stock count and price modifiers are applied by the resolver', () => {
    const tabs = resolveShopProfileTabs('general-merchant', {
      ...baseContext,
      priceScalar: 0.5,
      stockCountBonus: 1,
    });

    const equipment = tabs.find((tab) => tab.id === 'equipment');
    expect(equipment?.offers).toHaveLength(3);
    expect(equipment?.offers.every((offer) => offer.price > 0)).toBe(true);
    expect(equipment?.offers.some((offer) => offer.price < 38)).toBe(true);
  });

  it('hides an ineligible anchored offer without consuming weighted random slots', () => {
    const tabs = resolveShopProfileTabs('wizard', { ...baseContext, hasAlchemyStation: true });

    expect(tabs.flatMap((tab) => tab.offers).map((offer) => offer.id)).not.toContain(
      'alchemy-station',
    );
    expect(tabs.find((tab) => tab.id === 'items')?.offers).toHaveLength(6);
  });

  it('can resolve a new test profile and pool without role-specific runtime code', () => {
    const profile: ShopProfile = {
      id: 'test-lab',
      tabs: { items: { poolId: 'test-lab-items', randomCount: 1 } },
    };
    const pool: ShopOfferPool = {
      id: 'test-lab-items',
      tab: 'items',
      resolve: () => [
        {
          id: 'test-vial',
          category: 'items',
          label: 'Test Vial',
          price: 7,
          note: 'Proof the resolver does not need a role switch.',
          itemId: 'ingredient-dew',
        },
      ],
    };

    const tabs = resolveShopProfileTabs('test-lab', {
      ...baseContext,
      profiles: new Map([...DEFAULT_SHOP_PROFILES, [profile.id, profile]]),
      pools: new Map([...DEFAULT_SHOP_OFFER_POOLS, [pool.id, pool]]),
    });

    expect(tabs).toEqual([{ id: 'items', offers: [expect.objectContaining({ id: 'test-vial' })] }]);
  });
});

describe('town retail', () => {
  const context = {
    ...baseContext,
    isTown: true,
    localShops: ['weaponShop', 'barberShop', 'gardenCenter'],
  };
  const stock = (id: string, ctx = context) =>
    resolveShopProfileTabs(id, ctx).flatMap((tab) => tab.offers);
  it('keeps basic tools and shifts deep stock to the local garden center', () => {
    const general = stock('general-merchant');
    const ids = general.map((o) => o.itemId);
    expect(ids).toEqual(
      expect.arrayContaining([
        'farm-hoe',
        'watering-can',
        'farm-water-refill',
        'weapon-snakephone',
      ]),
    );
    expect(ids.filter((id) => id?.startsWith('seed-'))).toHaveLength(2);
    for (const id of ['beer', 'wine', 'farm-compost', 'farm-magic-bed'])
      expect(ids).not.toContain(id);
    expect(general.some((o) => o.category === 'styles')).toBe(false);
    const fallback = stock('general-merchant', { ...context, localShops: [] });
    expect(fallback.some((o) => o.category === 'styles')).toBe(true);
    expect(fallback.some((o) => o.itemId === 'farm-compost')).toBe(true);
    const garden = stock('gardener');
    expect(garden.filter((o) => o.itemId?.startsWith('seed-')).length).toBeGreaterThan(2);
    expect(garden.map((o) => o.id)).toEqual(expect.arrayContaining(FARM_TOOLS.map((t) => t.id)));
  });
  it('rolls a repeatable weapon selection per town and keeps barber categories', () => {
    const guns = stock('gunsmith');
    expect(guns).toEqual(stock('gunsmith'));
    expect(guns).not.toEqual(stock('gunsmith', { ...context, townId: 'other' }));
    expect(guns.filter((o) => o.category === 'equipment')).toHaveLength(6);
    expect(new Set(stock('barber').map((o) => o.category))).toEqual(
      new Set(['styles', 'hats', 'cowbells', 'emoticons', 'services']),
    );
  });
});
