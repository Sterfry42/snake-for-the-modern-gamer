/**
 * Inventory System
 */
import type { EquipableItem, EquipmentSlot, Item } from './item.js';
import { getItem } from './itemRegistry.js';
import type { Acquisition } from './discoveries.js';

interface FarmLot {
  count: number;
  seller?: string;
}
export class InventorySystem {
  constructor(private readonly onAcquire?: (id: string, source: Acquisition) => void) {}
  // Tracked units leave a mixed stack first, in purchase/harvest order. An
  // ordinary inventory removal (eating, dropping, etc.) spends the same units.
  private readonly farmLots = new Map<string, FarmLot[]>();
  tagFarmUnits(id: string, count: number, seller?: string): void {
    const lots = this.farmLots.get(id) ?? [];
    const last = lots[lots.length - 1];
    if (last && last.seller === seller) last.count += count;
    else lots.push({ count, seller });
    this.farmLots.set(id, lots);
  }
  farmOrigin(id: string): FarmLot | undefined {
    return this.farmLots.get(id)?.[0];
  }
  sellingToSeedSeller(id: string, count: number, seller: string): boolean {
    for (const lot of this.farmLots.get(id) ?? []) {
      if (count <= 0) break;
      if (lot.seller === seller) return true;
      count -= lot.count;
    }
    return false;
  }
  saveFarmLots() {
    return structuredClone(Object.fromEntries(this.farmLots));
  }
  restoreFarmLots(data: unknown): void {
    this.farmLots.clear();
    if (!data || typeof data !== 'object') return;
    for (const [id, lots] of Object.entries(data)) {
      let remaining = this.getItemCount(id);
      if (!Array.isArray(lots) || !remaining) continue;
      for (const lot of lots) {
        if (!Number.isSafeInteger(lot?.count) || lot.count <= 0 || lot.count > remaining) break;
        this.tagFarmUnits(id, lot.count, typeof lot.seller === 'string' ? lot.seller : undefined);
        remaining -= lot.count;
      }
    }
  }

  private readonly items: Map<string, number> = new Map();
  private readonly equipped: Map<EquipmentSlot, string> = new Map();

  addItem(itemId: string, count = 1, source: Acquisition = 'find'): void {
    const currentCount = this.items.get(itemId) ?? 0;
    this.items.set(itemId, currentCount + count);
    if (count > 0 && currentCount === 0) this.onAcquire?.(itemId, source);
  }

  removeItem(itemId: string, count = 1): boolean {
    const currentCount = this.items.get(itemId) ?? 0;
    if (currentCount < count) {
      return false;
    }
    const lots = this.farmLots.get(itemId);
    if (lots) {
      let remaining = count;
      while (remaining > 0 && lots.length) {
        const first = lots[0];
        const used = Math.min(remaining, first.count);
        first.count -= used;
        remaining -= used;
        if (!first.count) lots.shift();
      }
      if (!lots.length) this.farmLots.delete(itemId);
    }
    this.items.set(itemId, currentCount - count);
    if (this.items.get(itemId) === 0) {
      this.items.delete(itemId);
      for (const [slot, equippedId] of this.equipped) {
        if (equippedId === itemId) {
          this.equipped.delete(slot);
        }
      }
    }
    return true;
  }

  getItemCount(itemId: string): number {
    return this.items.get(itemId) ?? 0;
  }

  getAllItems(): [string, number][] {
    return Array.from(this.items.entries());
  }

  clear(): void {
    this.farmLots.clear();
    this.items.clear();
    this.equipped.clear();
  }

  // Equipment API
  getEquipped(slot: EquipmentSlot): string | undefined {
    return this.equipped.get(slot);
  }

  getAllEquipped(): [EquipmentSlot, string][] {
    return Array.from(this.equipped.entries());
  }

  equip(item: Item | string): boolean {
    const resolvedItem = typeof item === 'string' ? getItem(item) : item;
    const equip = resolvedItem as EquipableItem | undefined;
    if (!equip || equip.kind !== 'equipment') {
      return false;
    }
    // Ensure we have the item in inventory
    const count = this.getItemCount(equip.id);
    if (count <= 0) {
      return false;
    }
    this.equipped.set(equip.slot, equip.id);
    return true;
  }

  unequip(slot: EquipmentSlot): boolean {
    const had = this.equipped.has(slot);
    this.equipped.delete(slot);
    return had;
  }
}
