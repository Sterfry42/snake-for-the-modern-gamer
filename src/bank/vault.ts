import { getItem } from '../inventory/itemRegistry.js';
import type { InventorySystem } from '../inventory/inventory.js';
import type { Account } from './bank.js';
export const alarmKey = 'custom.branchAlarms';
export const boxCapacity = 12;
export const tillLoot = 350,
  vaultLoot = 650;
export type Alarms = Record<
  string,
  { day: number; robber: string; emptied: boolean; response: string[] }
>;
export function physicalOrder(s: unknown): boolean {
  return (
    typeof s === 'string' && /^branch:(rob|raid|(?:secure|retrieve):[a-zA-Z0-9_-]{1,80})$/.test(s)
  );
}
export function storable(inventory: InventorySystem, id: string) {
  return (
    !!getItem(id) &&
    !inventory.farmOrigin(id) &&
    !['personal-computer', 'alchemy-station'].includes(id) &&
    inventory.getItemCount(id) > Number(inventory.getAllEquipped().some(([, key]) => key === id))
  );
}
export function transferBox(a: Account, inv: InventorySystem, id: string, deposit: boolean) {
  const item = getItem(id);
  if (!item) return { ok: false, message: 'Unknown item.' };
  const box = (a.box ??= []);
  if (deposit) {
    if (box.length >= boxCapacity) return { ok: false, message: 'Box full.' };
    if (!storable(inv, id) || !inv.removeItem(id, 1))
      return {
        ok: false,
        message: 'Choose a spare item. Equipped gear, farm lots and unique stations stay with you.',
      };
    box.push(id);
  } else {
    const i = box.indexOf(id);
    if (i < 0) return { ok: false, message: 'Item no longer in box.' };
    box.splice(i, 1);
    inv.addItem(id, 1, 'silent');
  }
  const message = (deposit ? 'Secured ' : 'Retrieved ') + item.name;
  a.entries.unshift({ day: a.day, label: message, amount: 0 });
  a.entries.length = Math.min(a.entries.length, 64);
  return { ok: true, message };
}
