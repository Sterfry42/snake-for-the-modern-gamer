/**
 * Inventory search and sort for the pause-menu Items tab.
 *
 * Pure over plain entries so the tab stays a dumb renderer: the overlay
 * maps registry items to entries, this decides what shows and in what order.
 */

export type InventorySortMode = 'name' | 'count-desc' | 'count-asc' | 'category';

export const INVENTORY_SORT_ORDER: readonly InventorySortMode[] = [
  'name',
  'count-desc',
  'count-asc',
  'category',
];

export const INVENTORY_SORT_LABELS: Record<InventorySortMode, string> = {
  name: 'Name',
  'count-desc': 'Most stacked',
  'count-asc': 'Fewest',
  category: 'Category',
};

export interface InventorySearchEntry {
  id: string;
  name: string;
  category: string;
  count: number;
}

export function nextInventorySortMode(mode: InventorySortMode): InventorySortMode {
  const index = INVENTORY_SORT_ORDER.indexOf(mode);
  return INVENTORY_SORT_ORDER[(index + 1) % INVENTORY_SORT_ORDER.length]!;
}

export function filterInventoryItems(
  entries: readonly InventorySearchEntry[],
  query: string,
  sort: InventorySortMode,
): InventorySearchEntry[] {
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? entries.filter(
        (entry) =>
          entry.name.toLowerCase().includes(needle) ||
          entry.id.toLowerCase().includes(needle) ||
          entry.category.toLowerCase().includes(needle),
      )
    : [...entries];
  switch (sort) {
    case 'name':
      return filtered.sort((a, b) => a.name.localeCompare(b.name));
    case 'count-desc':
      return filtered.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    case 'count-asc':
      return filtered.sort((a, b) => a.count - b.count || a.name.localeCompare(b.name));
    case 'category':
      return filtered.sort(
        (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
      );
  }
}
