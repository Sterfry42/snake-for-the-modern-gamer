import { getItem } from '../inventory/itemRegistry.js';
import { VILLAGE_SHOP_SUPPLIES } from '../shops/villageShop.js';
import { DAY_PHASE_ORDER, type AtmosphereState } from '../world/atmosphereTypes.js';

export const PHONE_STATE_FLAG = 'phone.state';
export const DELIVERY_TIERS = [
  { id: 'morning', label: 'Tomorrow morning', multiplier: 1.1 },
  { id: 'express', label: 'In three hours', multiplier: 1.5 },
  { id: 'instant', label: 'Instant', multiplier: 3 },
] as const;
export type DeliveryTier = (typeof DELIVERY_TIERS)[number]['id'];

export interface PhoneOrder {
  id: number;
  itemId: string;
  dueHour: number;
  delivered: boolean;
  read: boolean;
}

export interface PhoneState {
  nextId: number;
  orders: PhoneOrder[];
}

export function emptyPhoneState(): PhoneState {
  return { nextId: 1, orders: [] };
}

/** Each simulated day consists of four six-hour clock phases. */
export function phoneWorldHour(state: AtmosphereState): number {
  return state.worldDay * 24 + (DAY_PHASE_ORDER.indexOf(state.dayPhase) + state.phaseProgress) * 6;
}

export function deliveryDueHour(state: AtmosphereState, tier: DeliveryTier): number {
  const now = phoneWorldHour(state);
  if (tier === 'morning') return (state.worldDay + 1) * 24;
  return now + (tier === 'express' ? 3 : 0);
}

export function phoneMarketOffers() {
  return VILLAGE_SHOP_SUPPLIES.filter((offer) =>
    ['healing-potion', 'senbei', 'ramen', 'animal-bait', 'orange-juice', 'bomb'].includes(offer.itemId),
  ).map((offer) => ({ ...offer, label: getItem(offer.itemId)?.name ?? offer.itemId }));
}

export function phoneMarketPrice(itemId: string, tier: DeliveryTier): number | undefined {
  const offer = phoneMarketOffers().find((entry) => entry.itemId === itemId);
  const delivery = DELIVERY_TIERS.find((entry) => entry.id === tier);
  return offer && delivery ? Math.ceil(offer.price * delivery.multiplier) : undefined;
}
