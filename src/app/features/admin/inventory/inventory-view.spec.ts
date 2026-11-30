import { expect, it } from 'vitest';
import { pageCount, searchText, stockRows } from './inventory-view';
import type { Ingredient, Page } from '../../../core/models/models';

function ingredient(
  name: string,
  stockQuantity: number,
  lowStockThreshold: number,
  unit = 'kg',
  trackStock = true,
): Ingredient {
  return {
    id: 1,
    name,
    stockQuantity,
    lowStockThreshold,
    unit,
    trackStock,
    unitCost: 0,
    lowStock: false,
    createdAt: '',
    updatedAt: '',
  };
}

it('prioriza los agotados y compara la proporción que queda con independencia de la unidad', () => {
  const rows = stockRows([
    ingredient('Aceite', 2, 3, 'L'),
    ingredient('Queso', 20, 6, 'und'),
    ingredient('Tomate', 0, 2),
    ingredient('Sal', 1, 5),
    ingredient('Café', 0.2, 0.2),
    ingredient('Pan', 0, 10, 'und', false),
  ]);
  expect(rows.map((r) => [r.name, r.state])).toEqual([
    ['Tomate', 'Agotado'],
    ['Sal', 'Por reponer'],
    ['Aceite', 'Por reponer'],
    ['Café', 'Por reponer'],
    ['Queso', 'Disponible'],
    ['Pan', 'Sin control'],
  ]);
  expect(rows.map((r) => r.shortfall)).toEqual([2, 4, 1, 0, 0, 10]);
  expect(searchText(' CAFÉ ')).toBe('cafe');
});

it('respeta los decimales y admite un ingrediente agotado sin mínimo configurado', () => {
  const [empty, low] = stockRows([ingredient('Harina', 0.1, 0.3), ingredient('Arroz', 0, 0)]);
  expect([empty.state, empty.shortfall, low.shortfall]).toEqual(['Agotado', 0, 0.2]);
});

it('lee ambos formatos de paginación del API', () => {
  const page: Page<never> = { content: [], size: 100, number: 0, totalPages: 3, totalElements: 280 };
  expect(pageCount(page)).toBe(3);
  expect(pageCount({ ...page, page: { totalPages: 2 } })).toBe(2);
});
