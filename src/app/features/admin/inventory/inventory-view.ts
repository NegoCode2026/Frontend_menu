import type { Ingredient, Page } from '../../../core/models/models';

export type StockState = 'Agotado' | 'Por reponer' | 'Disponible' | 'Sin control';
export type StockRow = Ingredient & { state: StockState; shortfall: number };

function state(item: Ingredient): StockState {
  if (!item.trackStock) return 'Sin control';
  if (item.stockQuantity <= 0) return 'Agotado';
  return item.stockQuantity <= item.lowStockThreshold ? 'Por reponer' : 'Disponible';
}

const priority: Record<StockState, number> = {
  Agotado: 0,
  'Por reponer': 1,
  Disponible: 2,
  'Sin control': 3,
};
const names = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

export function stockRows(ingredients: Ingredient[]): StockRow[] {
  return ingredients
    .map((item) => ({
      ...item,
      state: state(item),
      shortfall: Math.max(0, Math.round((item.lowStockThreshold - item.stockQuantity) * 100) / 100),
    }))
    .sort((a, b) => {
      const order = priority[a.state] - priority[b.state];
      if (order) return order;
      if (a.state === 'Por reponer') {
        // Compara cuánto queda del mínimo para poder ordenar kg, litros y unidades.
        const coverage = a.stockQuantity / a.lowStockThreshold - b.stockQuantity / b.lowStockThreshold;
        if (coverage) return coverage;
      }
      return names.compare(a.name, b.name);
    });
}

// Spring entrega los metadatos bajo "page" cuando usa VIA_DTO.
export function pageCount<T>(response: Page<T> & { page?: { totalPages: number } }): number {
  return response.page?.totalPages ?? response.totalPages ?? 1;
}

export function searchText(text: string): string {
  return text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es');
}
