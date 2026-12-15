import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { selectedBranch, switchBranch } from '../../../core/services/branch-context';

interface Site {
  id: number;
  name: string;
  slug: string;
  address: string | null;
  main: boolean;
  selected: boolean;
  active: boolean;
  open: boolean;
}

@Component({
  imports: [FormsModule, RouterLink],
  templateUrl: './branches.component.html',
})
export class BranchesComponent {
  private readonly api = inject(ApiService);
  private readonly path = '/restaurants/branches';
  readonly sites = signal<Site[]>([]);
  readonly error = signal('');
  readonly loadError = signal('');
  readonly created = signal('');
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly busy = computed(() => this.loading() || this.saving());
  customSlug = false;
  readonly away = selectedBranch() !== null;
  editing = false;
  name = '';
  slug = '';
  address = '';

  constructor() { this.load(); }

  updateName(value: string) {
    this.name = value;
    if (this.customSlug) return;
    const root = this.sites().find(site => site.main)?.slug;
    const suffix = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const prefix = root && suffix !== root && !suffix.startsWith(root + '-') ? root + '-' : '';
    this.slug = suffix && prefix.length + suffix.length <= 120 ? prefix + suffix : suffix;
  }

  resetForm() {
    this.name = this.address = this.slug = '';
    this.customSlug = false;
    this.editing = false;
    this.error.set('');
  }

  load() {
    if (this.busy()) return;
    this.loading.set(true);
    this.loadError.set('');
    this.api.get<Site[]>(this.path).subscribe({
      next: sites => {
        // A creation may finish while the initial list is still in flight.
        const rows = Array.isArray(sites) ? sites : [];
        const ids = new Set(rows.map(site => site.id));
        this.sites.update(current => [...rows, ...current.filter(site => !ids.has(site.id))]);
        if (!rows.length) this.loadError.set('El servidor no devolvió la lista de sedes.');
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.loadError.set(this.failure(err.status, 'No se pudieron cargar las sedes.'));
      },
    });
  }

  private failure(status: number, fallback: string) {
    if (status === 403) return 'Verifica que tu cuenta administre la sede principal y que esté activa.';
    if (status === 404 || status === 405) return 'La API de sucursales no está disponible en este servidor.';
    if (status === 409) return 'Ese enlace de carta ya está en uso. Elige otro para esta sucursal.';
    return fallback;
  }

  save() {
    if (this.saving() || !this.name.trim()) return;
    this.saving.set(true);
    this.error.set('');
    const data = { name: this.name.trim(), slug: this.slug, address: this.address.trim() };
    this.api.post<Site>(this.path, data).subscribe({
      next: site => {
        this.saving.set(false);
        if (!site?.id) {
          this.error.set('El servidor no confirmó la creación. Revisa las sedes antes de reintentar.');
          return;
        }
        this.sites.update(sites => [...sites.filter(row => row.id !== site.id), site]);
        this.resetForm();
        this.created.set(site.name);
        if (this.loadError()) this.load();
      },
      error: err => {
        this.saving.set(false);
        this.error.set(err.error?.code === "PLAN_LIMIT" ? err.error.message : this.failure(err.status, err.error?.message || 'No se pudo crear la sucursal.'));
      },
    });
  }

  enter(id: number | null) {
    try { switchBranch(id); }
    catch { this.error.set('Habilita el almacenamiento del navegador para cambiar de sede.'); }
  }
}
