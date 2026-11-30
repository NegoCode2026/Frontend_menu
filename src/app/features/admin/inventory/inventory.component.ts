import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, Subscription, expand, forkJoin, map, last } from 'rxjs';
import { Ingredient, MovementReason, StockMovement } from '../../../core/models/models';
import { InventoryService } from '../../../core/services/inventory.service';
import { ToastService } from '../../../shared/ui/toast.service';
import { adviseInventory } from '../../../shared/assistants/inventory-advisor';
import { BusinessMobileNavComponent } from '../business-mobile-nav/business-mobile-nav.component';
import { StockRow, StockState, pageCount, searchText, stockRows } from './inventory-view';

@Component({
  selector: 'app-inventory',
  imports: [FormsModule, BusinessMobileNavComponent],
  templateUrl: './inventory.component.html',
  styleUrl: './inventory.component.css',
})
export class InventoryComponent implements OnInit {
  private readonly inventory = inject(InventoryService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sheet = viewChild.required<ElementRef<HTMLDialogElement>>('sheet');
  private catalogRequest?: Subscription;
  private historyRequest?: Subscription;
  readonly ingredients = signal<Ingredient[]>([]);
  readonly rows = computed(() => stockRows(this.ingredients()));
  readonly filters = ['Todos', 'Agotado', 'Por reponer'] as const;
  readonly scope = signal<'Todos' | StockState>('Todos');
  readonly query = signal('');
  readonly limit = signal(30);
  readonly counts = computed(() => {
    const rows = this.rows();
    return {
      Todos: rows.length,
      Agotado: rows.filter((r) => r.state === 'Agotado').length,
      'Por reponer': rows.filter((r) => r.state === 'Por reponer').length,
    };
  });
  readonly filtered = computed(() => {
    const query = searchText(this.query());
    return this.rows().filter(
      (row) =>
        (this.scope() === 'Todos' || row.state === this.scope()) && searchText(row.name).includes(query),
    );
  });
  readonly purchases = computed(() =>
    this.rows().filter((row) => row.state === 'Agotado' || row.state === 'Por reponer'),
  );
  readonly section = signal<'stock' | 'history' | 'shopping'>('stock');
  readonly loading = signal(true);
  readonly catalogError = signal('');
  readonly movements = signal<StockMovement[]>([]);
  readonly historyPage = signal(0);
  readonly historyPages = signal(0);
  readonly historyError = signal('');
  readonly historyLoading = signal(false);
  readonly reviewing = signal(false);
  readonly advice = signal<string[]>([]);
  readonly reviewedAt = signal('');
  readonly dialog = signal<'adjust' | 'ingredient' | 'delete'>('adjust');
  readonly selected = signal<StockRow | null>(null);
  readonly saving = signal(false);
  readonly formError = signal('');
  form = {
    name: '',
    unit: 'und',
    quantity: null as number | null,
    threshold: 5,
    cost: 0,
    reason: 'ADJUST' as MovementReason,
  };
  private readonly numbers = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });
  private readonly dates = new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  private readonly movementNames = computed(() => new Map(this.rows().map((r) => [r.id, r])));

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.catalogRequest?.unsubscribe();
    this.loading.set(true);
    this.catalogError.set('');
    this.catalogRequest = this.inventory
      .ingredients()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.ingredients.set(data);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.catalogError.set('No se pudieron actualizar las existencias.');
        },
      });
    if (this.section() === 'history') this.loadHistory(0);
  }

  showStock(scope = this.scope()): void {
    this.section.set('stock');
    this.scope.set(scope);
    this.limit.set(30);
  }

  chooseSummary(scope: (typeof this.filters)[number]): void {
    this.query.set('');
    this.showStock(scope);
  }

  loadHistory(index: number): void {
    this.section.set('history');
    this.historyRequest?.unsubscribe();
    if (index === 0) this.movements.set([]);
    this.historyPage.set(index);
    this.historyLoading.set(true);
    this.historyError.set('');
    const read = (number: number) =>
      this.inventory
        .movements(undefined, number, 100)
        .pipe(
          map((page) => ({
            entries: page.content.filter((m) => m.ingredientId != null),
            number,
            pages: pageCount(page),
          })),
        );
    this.historyRequest = read(index)
      .pipe(
        expand((page) =>
          !page.entries.length && page.number + 1 < page.pages ? read(page.number + 1) : EMPTY,
        ),
        last(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (page) => {
          this.movements.update((previous) => [
            ...previous,
            ...page.entries.filter((m) => !previous.some((p) => p.id === m.id)),
          ]);
          this.historyPage.set(page.number);
          this.historyPages.set(page.pages);
          this.historyLoading.set(false);
        },
        error: () => {
          this.historyLoading.set(false);
          this.historyError.set('No se pudo cargar el historial.');
        },
      });
  }

  movementItem(m: StockMovement): StockRow | undefined {
    return m.ingredientId == null ? undefined : this.movementNames().get(m.ingredientId);
  }

  reasonLabel(reason: MovementReason): string {
    return (
      { ORDER: 'Venta', CANCEL_RESTORE: 'Devolución', RESTOCK: 'Reposición', ADJUST: 'Conteo o merma' }[
        reason
      ] ?? 'Ajuste'
    );
  }

  number(value: number): string {
    return this.numbers.format(value);
  }
  date(value: string): string {
    return this.dates.format(new Date(value));
  }
  open(mode: 'adjust' | 'ingredient', row: StockRow | null = null, reason: MovementReason = 'ADJUST'): void {
    this.dialog.set(mode);
    this.selected.set(row);
    this.formError.set('');
    const ingredient = mode === 'ingredient' && row ? row : undefined;
    this.form = {
      name: ingredient?.name ?? '',
      unit: ingredient?.unit ?? 'und',
      quantity: mode === 'adjust' ? null : 0,
      threshold: ingredient?.lowStockThreshold ?? 5,
      cost: ingredient?.unitCost ?? 0,
      reason,
    };
    this.sheet().nativeElement.showModal();
  }

  close(): void {
    if (!this.saving()) this.sheet().nativeElement.close();
  }

  submit(): void {
    if (this.saving()) return;
    const row = this.selected();
    const f = this.form;
    const name = f.name.trim();
    const mode = this.dialog();
    if (mode !== 'adjust' && mode !== 'delete' && !name) {
      this.formError.set('Escribe el nombre del ingrediente.');
      return;
    }
    let action: Observable<unknown>;
    let message: string;
    if (mode === 'adjust' && row) {
      const qty = f.quantity;
      if (
        qty == null ||
        !Number.isFinite(qty) ||
        qty < 0 ||
        qty === row.stockQuantity ||
        (f.reason === 'RESTOCK' && qty < row.stockQuantity)
      ) {
        this.formError.set('Revisa la cantidad final y el motivo del cambio.');
        return;
      }
      action = this.inventory.adjustIngredient(row.id, qty, f.reason);
      message = 'Existencias actualizadas';
    } else if (mode === 'ingredient') {
      const payload = {
        name,
        unit: f.unit.trim() || 'und',
        lowStockThreshold: f.threshold,
        unitCost: f.cost,
      };
      action = row
        ? this.inventory.updateIngredient(row.id, payload)
        : this.inventory.createIngredient({ ...payload, stockQuantity: f.quantity, trackStock: true });
      message = row ? 'Ingrediente actualizado' : 'Ingrediente creado';
    } else if (mode === 'delete' && row) {
      action = this.inventory.deleteIngredient(row.id);
      message = 'Ingrediente eliminado';
    } else return;
    this.saving.set(true);
    this.formError.set('');
    action.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.close();
        this.toast.success(message, row?.name ?? name);
        this.advice.set([]);
        this.reviewedAt.set('');
        if (!row) this.chooseSummary('Todos');
        this.reload();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err.error?.message ?? 'No se pudo guardar el cambio. Intenta nuevamente.');
      },
    });
  }

  review(question: string): void {
    if (!question.trim() || this.reviewing()) return;
    this.reviewing.set(true);
    this.advice.set([]);
    this.reviewedAt.set('');
    forkJoin({ recipes: this.inventory.capacities(), low: this.inventory.lowStockIngredients() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ recipes, low }) => {
          this.advice.set(adviseInventory(question, recipes, low));
          this.reviewedAt.set(new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }));
          this.reviewing.set(false);
        },
        error: () => {
          this.advice.set(['No se pudo consultar el inventario. Intenta nuevamente.']);
          this.reviewing.set(false);
        },
      });
  }
}
