import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { BusinessMobileNavComponent } from '../business-mobile-nav/business-mobile-nav.component';

type Type = 'OFFER' | 'COMBO';
interface Option {
  id: number;
  name: string;
  price: number;
}
interface Offer {
  id: number;
  name: string;
  type: Type;
  contents: string;
  price: number;
  active: boolean;
}
interface Line {
  product: Option;
  quantity: number;
}

@Component({
  selector: 'app-promotions',
  imports: [FormsModule, BusinessMobileNavComponent],
  templateUrl: './promotions.component.html',
  styleUrl: './promotions.component.css',
})
export class PromotionsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly destroy = inject(DestroyRef);
  readonly options = signal<Option[]>([]);
  readonly offers = signal<Offer[]>([]);
  readonly lines = signal<Line[]>([]);
  readonly type = signal<Type>('OFFER');
  readonly editing = signal(false);
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly busy = signal(false);
  readonly notice = signal('');
  readonly error = signal('');
  readonly regular = computed(() =>
    this.lines().reduce((sum, line) => sum + line.quantity * line.product.price, 0),
  );
  readonly units = computed(() => this.lines().reduce((sum, line) => sum + line.quantity, 0));
  readonly money = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 2,
  });
  name = '';
  price: number | null = null;
  choice: number | null = null;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.error.set('');
    forkJoin({
      offers: this.api.get<Offer[]>('/promotions'),
      options: this.api.get<Option[]>('/promotions/options'),
    })
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (result) => {
          this.options.set(result.options);
          this.offers.set(result.offers);
          this.loading.set(false);
        },
        error: () => {
          this.failed.set(true);
          this.loading.set(false);
          this.error.set('No se pudieron cargar las promociones.');
        },
      });
  }

  start(): void {
    this.name = '';
    this.price = null;
    this.choice = null;
    this.lines.set([]);
    this.type.set('OFFER');
    this.error.set('');
    this.notice.set('');
    this.editing.set(true);
  }

  changeType(type: Type): void {
    if (type === 'OFFER' && this.lines().length) {
      this.lines.set([{ product: this.lines()[0].product, quantity: 1 }]);
    }
    this.type.set(type);
    this.choice = null;
  }

  add(): void {
    const product = this.options().find((p) => p.id === this.choice);
    if (!product || this.lines().some((l) => l.product.id === product.id)) return;
    this.lines.update((lines) => [...lines, { product, quantity: 1 }]);
    this.choice = null;
  }
  contains(id: number): boolean {
    return this.lines().some((l) => l.product.id === id);
  }
  remove(id: number): void {
    this.lines.update((lines) => lines.filter((l) => l.product.id !== id));
  }
  quantity(id: number, qty: number): void {
    this.lines.update((lines) =>
      lines.map((line) => (line.product.id === id ? { ...line, quantity: qty } : line)),
    );
  }
  save(): void {
    if (this.busy()) return;
    if (
      !this.name.trim() ||
      !this.lines().length ||
      (this.type() === 'COMBO' && this.units() < 2) ||
      this.lines().some((l) => !Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > 99) ||
      this.price == null ||
      this.price <= 0 ||
      this.price >= this.regular()
    ) {
      this.error.set(
        'Revisa el nombre, las cantidades y el precio. Un combo requiere al menos dos unidades y el precio debe ser inferior al habitual.',
      );
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.api
      .post<Offer>('/promotions', {
        name: this.name.trim(),
        type: this.type(),
        price: this.price,
        items: this.lines().map((l) => ({ productId: l.product.id, quantity: l.quantity })),
      })
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (offer) => {
          this.offers.update((rows) => [offer, ...rows]);
          this.editing.set(false);
          this.busy.set(false);
          this.notice.set('Oferta publicada en la carta.');
        },
        error: (err) => {
          this.busy.set(false);
          this.error.set(err.error?.message ?? 'No se pudo publicar la oferta.');
        },
      });
  }
  publish(offer: Offer): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    this.api
      .put<Offer>('/promotions/' + offer.id + '/publication', { active: !offer.active })
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (updated) => {
          this.offers.update((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
          this.busy.set(false);
          this.notice.set(updated.active ? 'Oferta publicada.' : 'Oferta pausada.');
        },
        error: (err) => {
          this.busy.set(false);
          this.error.set(err.error?.message ?? 'No se pudo cambiar la publicación.');
        },
      });
  }
}
