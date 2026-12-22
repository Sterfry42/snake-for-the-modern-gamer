import type { ComputerSaveData } from '../computers/computerRuntime.js';
import type { ParkedCar } from '../vehicles/car.js';
import { getItem, ITEMS } from '../inventory/itemRegistry.js';
import { DEFAULT_SHOP_OFFER_POOLS, referenceRetailPrice } from '../shops/shopProfiles.js';
import { CROPS, FARM_TOOLS } from '../farming/cropCatalog.js';
import { getVillageShopDefinition } from '../shops/villageShop.js';
import { getAllBiomeDefinitions } from '../world/biomes.js';
import { DAY_PHASE_ORDER, type AtmosphereState } from '../world/atmosphereTypes.js';

export const PHONE_STATE_FLAG = 'phone.state';
export const DELIVERY_TIERS = [
  { id: 'morning', label: 'Tomorrow morning', multiplier: 1 },
  { id: 'express', label: 'In three hours', multiplier: 1.5 },
  { id: 'instant', label: 'Instant', multiplier: 3 },
] as const;
export type DeliveryTier = (typeof DELIVERY_TIERS)[number]['id'];
export type TextIntent = 'Talk' | 'Ask Personally' | 'Flirt';
export type MarketCategory =
  | 'Weapons'
  | 'Equipment'
  | 'Food'
  | 'Medicine'
  | 'Supplies'
  | 'Tools'
  | 'Items';
export interface CartLine {
  itemId: string;
  quantity: number;
}
export interface PhoneOrder {
  id: number;
  itemId: string;
  lines?: CartLine[];
  dueHour: number;
  delivered: boolean;
  read: boolean;
}
export interface PhoneContact {
  actorId: string;
  name: string;
  role: string;
  nextTextHour: number;
  nextReplyHour: number;
  giftedDay?: number;
}
export interface PhoneMessage {
  id: number;
  actorId: string;
  text: string;
  outgoing: boolean;
  read: boolean;
  hour: number;
  gift?: number;
}
export interface PhoneVehicle {
  id: string;
  roomId: string;
  health: number;
  busy: boolean;
  wrecked: boolean;
  kind?: import('../vehicles/car.js').VehicleKind;
}
export const AUTOCARE_DELIVERY_PRICE = 150;
export const AUTOCARE_REPAIR_PER_HEART = 50;
export function autoCareQuote(health: number, maxHealth: number, repair: boolean): number {
  return (
    AUTOCARE_DELIVERY_PRICE +
    (repair ? Math.ceil(Math.max(0, maxHealth - health)) * AUTOCARE_REPAIR_PER_HEART : 0)
  );
}

export interface PhoneState {
  nextId: number;
  orders: PhoneOrder[];
  contacts: PhoneContact[];
  messages: PhoneMessage[];
  cart: CartLine[];
  nextSocialHour: number;
  lastGiftDay?: number;
  previewsEnabled: boolean;
  terminal?: ComputerSaveData;
  vehicleWrecks?: ParkedCar[];
}
export function emptyPhoneState(): PhoneState {
  return {
    nextId: 1,
    orders: [],
    contacts: [],
    messages: [],
    cart: [],
    nextSocialHour: 0,
    previewsEnabled: true,
  };
}
export function normalizePhoneState(state?: Partial<PhoneState>): PhoneState {
  return { ...emptyPhoneState(), ...state };
}
export function phoneWorldHour(state: AtmosphereState): number {
  return state.worldDay * 24 + (DAY_PHASE_ORDER.indexOf(state.dayPhase) + state.phaseProgress) * 6;
}
export function deliveryDueHour(state: AtmosphereState, tier: DeliveryTier): number {
  const now = phoneWorldHour(state);
  if (tier === 'morning') return (state.worldDay + 1) * 24;
  return now + (tier === 'express' ? 3 : 0);
}
export function orderLines(order: PhoneOrder): CartLine[] {
  return order.lines ?? [{ itemId: order.itemId, quantity: 1 }];
}
export function orderDescription(order: PhoneOrder): string {
  return orderLines(order)
    .map(
      (line) =>
        (getItem(line.itemId)?.name ?? line.itemId) +
        (line.quantity > 1 ? ' ×' + line.quantity : ''),
    )
    .join(', ');
}
export interface MarketOffer {
  itemId: string;
  label: string;
  price: number;
  category: MarketCategory;
  note: string;
}
function marketCategory(item: (typeof ITEMS)[number]): MarketCategory {
  if (item.kind === 'equipment') return item.slot === 'weapon' ? 'Weapons' : 'Equipment';
  if (item.category === 'food') return 'Food';
  if (/potion|tonic|mana-crystal/.test(item.id)) return 'Medicine';
  if (FARM_TOOLS.some((tool) => tool.id === item.id) || /computer|station/.test(item.id))
    return 'Tools';
  if (item.category === 'material' || /bomb|bait|^seed-/.test(item.id)) return 'Supplies';
  return 'Items';
}
let catalog: MarketOffer[] | undefined;
export function phoneMarketOffers(): readonly MarketOffer[] {
  if (catalog) return catalog;
  const prices = new Map<string, number>();
  for (const pool of DEFAULT_SHOP_OFFER_POOLS.values()) {
    if (
      pool.id.startsWith('black-market') ||
      !['items', 'equipment', 'consumables'].includes(pool.tab)
    )
      continue;
    for (const offer of pool.resolve({
      biomeId: 'elderwood-maze',
      worldSeed: 'snakemart',
      stockPeriod: 0,
      priceScalar: 1,
      stockCountBonus: 0,
      hasAlchemyStation: false,
    })) {
      if (offer.itemId) prices.set(offer.itemId, offer.price);
    }
  }
  for (const biome of getAllBiomeDefinitions()) {
    for (const offer of getVillageShopDefinition(biome.id).equipment) {
      if (!prices.has(offer.itemId)) prices.set(offer.itemId, offer.price);
    }
  }
  for (const crop of CROPS) if (!crop.contraband) prices.set(crop.seedItemId, crop.seedCost);
  for (const tool of FARM_TOOLS) prices.set(tool.id, tool.price);
  catalog = ITEMS.flatMap((item): MarketOffer[] => {
    const retail = prices.get(item.id);
    if (
      retail === undefined ||
      retail <= 0 ||
      item.category === 'quest' ||
      ['weapon-snakephone', 'alchemy-station'].includes(item.id)
    )
      return [];
    return [
      {
        itemId: item.id,
        label: item.name,
        price: Math.ceil((referenceRetailPrice(item.id) ?? retail) * 1.4),
        category: marketCategory(item),
        note: item.description,
      },
    ];
  }).sort((a, b) => a.label.localeCompare(b.label));
  return catalog;
}
export function phoneMarketPrice(itemId: string, tier: DeliveryTier): number | undefined {
  const offer = phoneMarketOffers().find((entry) => entry.itemId === itemId);
  const delivery = DELIVERY_TIERS.find((entry) => entry.id === tier);
  return offer && delivery ? Math.ceil(offer.price * delivery.multiplier) : undefined;
}
export function quotePhoneCart(lines: readonly CartLine[], tier: DeliveryTier) {
  const delivery = DELIVERY_TIERS.find((entry) => entry.id === tier);
  if (!delivery || !lines.length || lines.length > 100) return undefined;
  const seen = new Set<string>();
  let subtotal = 0;
  for (const line of lines) {
    const offer = phoneMarketOffers().find((entry) => entry.itemId === line.itemId);
    if (
      !offer ||
      seen.has(line.itemId) ||
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > 99
    )
      return undefined;
    seen.add(line.itemId);
    subtotal += offer.price * line.quantity;
  }
  const shipping = Math.ceil(subtotal * (delivery.multiplier - 1));
  const tax = Math.ceil((subtotal + shipping) * 0.05);
  return { subtotal, shipping, tax, total: subtotal + shipping + tax };
}
