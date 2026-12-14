import { Component, inject, signal } from '@angular/core';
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
  readonly busy = signal(false);
  readonly away = selectedBranch() !== null;
  editing = false;
  name = '';
  slug = '';
  address = '';

  constructor() { this.load(); }

  load() {
    this.busy.set(true);
    this.error.set('');
    this.api.get<Site[]>(this.path).subscribe({
      next: sites => {
        this.sites.set(sites);
        this.busy.set(false);
      },
      error: () => {
        this.busy.set(false);
        this.error.set('No se pudieron cargar las sedes.');
      },
    });
  }

  save() {
    if (this.busy() || !this.name.trim()) return;
    this.busy.set(true);
    this.error.set('');
    const data = { name: this.name.trim(), slug: this.slug, address: this.address.trim() };
    this.api.post<Site>(this.path, data).subscribe({
      next: site => {
        this.sites.update(sites => [...sites, site]);
        this.name = this.address = this.slug = '';
        this.editing = false;
        this.busy.set(false);
      },
      error: err => {
        this.busy.set(false);
        this.error.set(err.error?.message || 'No se pudo crear la sucursal.');
      },
    });
  }

  enter(id: number | null) {
    try { switchBranch(id); }
    catch { this.error.set('Habilita el almacenamiento del navegador para cambiar de sede.'); }
  }
}
