import type { ShopOfferView } from '../shops/shopProfiles.js';
import type { Item } from '../inventory/item.js';

export const horseLicense = 'dlc.horseArmor';
export const donation = 'dlc.tip';
export const armor: ShopOfferView[] = (
  [
    ['leather', 'Leather', 350, 'Genuine leather. Imaginary horse.'],
    ['steel', 'Steel', 750, 'Protects all four knees. Check your knee count.'],
    ['gold', 'Golden', 1500, 'For the horse that has everything except a release date.'],
    ['royal', 'Royal', 3000, 'As seen at The Game Awards. Horse sold separately.'],
  ] as const
).map(([id, label, price, note]) => ({
  id: 'horse-armor-' + id,
  itemId: 'horse-armor-' + id,
  category: 'equipment',
  label: label + ' Horse Armor',
  price,
  note,
}));

export const armorItems: Item[] = armor.map((offer) => ({
  id: offer.id,
  name: offer.label,
  description: offer.note + ' Requires a horse.',
  kind: 'consumable',
  category: 'material',
}));

export function developerOffers(owned: boolean): ShopOfferView[] {
  const offers: ShopOfferView[] = [];
  if (!owned)
    offers.push({
      id: horseLicense,
      category: 'services',
      label: 'Horse Armor DLC',
      price: 499,
      note: 'Unlocks horse armor for sale at village and general stores this run. Armor and horse excluded.',
    });
  offers.push({
    id: donation,
    category: 'services',
    label: 'Give Score',
    price: 100,
    note: 'You give us 100 Score. That’s it.',
  });
  return offers;
}

export function developer(id?: string) {
  if (!id?.startsWith('town:dlc:')) return undefined;
  if (id.endsWith(':sterling')) return 'sterling';
  if (id.endsWith(':ryan')) return 'ryan';
  return undefined;
}
