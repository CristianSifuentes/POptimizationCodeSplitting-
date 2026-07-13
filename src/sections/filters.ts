import type { Category } from '../data/products';

/** Filter state shared by both the slow and fast product grids. */
export interface Filters {
  query: string;
  category: Category | 'all';
  maxPrice: number;
}

export const DEFAULT_FILTERS: Filters = {
  query: '',
  category: 'all',
  maxPrice: 1600,
};
