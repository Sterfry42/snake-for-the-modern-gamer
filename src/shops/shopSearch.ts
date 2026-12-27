/**
 * Shop shelf filtering for actor shops.
 *
 * The wise old snake's shelves were alphabetical in a dream, but search
 * beats alphabet on waking shelves.
 */
export interface ShopSearchableOffer {
  id: string;
  label: string;
  category: string;
  note: string;
  itemId?: string;
}

export function filterShopOffers<T extends ShopSearchableOffer>(
  offers: readonly T[],
  query: string,
): T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...offers];
  return offers.filter((offer) =>
    [offer.label, offer.id, offer.category, offer.note, offer.itemId ?? ''].some((value) =>
      value.toLowerCase().includes(needle),
    ),
  );
}
