import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';

interface SiteSales {
  id: number;
  name: string;
  orders: number;
  sales: number;
  cost: number;
  tips: number;
}

interface Entry {
  id: number;
  at: string;
  actor: string;
  action: string;
  type: string;
  target: number;
  detail: string;
}

@Component({
  imports: [DatePipe, FormsModule],
  templateUrl: './reports.component.html',
})
export class ReportsComponent {
  private readonly api = inject(ApiService);
  readonly money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 });
  readonly tab = signal<'sales' | 'activity'>('sales');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly sites = signal<SiteSales[]>([]);
  readonly entries = signal<Entry[]>([]);
  readonly more = signal(false);
  readonly period = signal('');
  readonly total = computed(() => this.sites().reduce((sum, row) => ({
    orders: sum.orders + row.orders,
    sales: sum.sales + row.sales,
    tips: sum.tips + row.tips,
    cost: sum.cost + row.cost,
  }), { orders: 0, sales: 0, tips: 0, cost: 0 }));
  to = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format(new Date());
  from = this.to.slice(0, 8) + '01';

  constructor() { this.sales(); }

  sales() {
    if (this.busy()) return;
    this.tab.set('sales');
    this.error.set('');
    if (!this.from || !this.to || this.to < this.from) {
      this.error.set('Revisa las fechas del reporte.');
      return;
    }
    this.busy.set(true);
    const period = this.from + ' al ' + this.to;
    this.api.get<SiteSales[]>('/reports/branches?from=' + this.from + '&to=' + this.to).subscribe({
      next: rows => {
        this.sites.set(rows);
        this.period.set(period);
        this.busy.set(false);
      },
      error: err => {
        this.error.set(err.error?.message || 'No se pudo consultar el consolidado.');
        this.busy.set(false);
      },
    });
  }

  activity(append = false) {
    if (this.busy()) return;
    this.tab.set('activity');
    this.busy.set(true);
    this.error.set('');
    const previous = append ? this.entries() : [];
    const cursor = previous.at(-1)?.id;
    this.api.get<Entry[]>('/reports/activity' + (cursor ? '?before=' + cursor : '')).subscribe({
      next: rows => {
        this.entries.set([...previous, ...rows.slice(0, 50)]);
        this.more.set(rows.length > 50);
        this.busy.set(false);
      },
      error: () => {
        this.error.set('No se pudo consultar la auditoría. Vuelve a intentarlo.');
        this.busy.set(false);
      },
    });
  }
}
