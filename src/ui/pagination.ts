/**
 * Page slicing and Previous/More navigation for choice-popup shelves.
 *
 * Every shop shelf pages five rows at a time; this is the only place the
 * clamping and navigation-option rules live, so a new paged shelf gets
 * the same behavior instead of a third copy of the arithmetic.
 */

import type { NormalizedChoiceOption } from './choicePopupModel.js';

export const DEFAULT_PAGE_SIZE = 5;

export interface PagedSlice<T> {
  /** The clamped page actually shown. */
  page: number;
  pageCount: number;
  items: T[];
}

export function paginate<T>(
  items: readonly T[],
  page: number,
  pageSize: number = DEFAULT_PAGE_SIZE,
): PagedSlice<T> {
  const safePageSize = Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 1;
  const pageCount = Math.max(1, Math.ceil(items.length / safePageSize));
  const clampedPage = Math.max(0, Math.min(page, pageCount - 1));
  return {
    page: clampedPage,
    pageCount,
    items: items.slice(clampedPage * safePageSize, (clampedPage + 1) * safePageSize),
  };
}

export interface PageNavOptionsInput {
  /** Option id prefix, e.g. 'cards-page' yields 'cards-page:0'. */
  prefix: string;
  page: number;
  pageCount: number;
  previousTitle?: string;
  nextTitle?: string;
  previousDescription?: string;
  nextDescription?: string;
}

export function pageNavOptions(input: PageNavOptionsInput): NormalizedChoiceOption[] {
  const options: NormalizedChoiceOption[] = [];
  if (input.page > 0) {
    options.push({
      id: `${input.prefix}:${input.page - 1}`,
      title: input.previousTitle ?? 'Previous',
      description: input.previousDescription ?? 'Browse the previous shelf.',
    });
  }
  if (input.page < input.pageCount - 1) {
    options.push({
      id: `${input.prefix}:${input.page + 1}`,
      title: input.nextTitle ?? 'More',
      description: input.nextDescription ?? 'Browse the next shelf.',
    });
  }
  return options;
}
