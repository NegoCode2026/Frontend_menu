import { Component, inject, signal, OnInit, PLATFORM_ID } from '@angular/core';
import { DatePipe, isPlatformBrowser } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { RestaurantService } from '../../../core/services/restaurant.service';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../shared/ui/confirm.service';
import { Plan, Restaurant, Subscription } from '../../../core/models/models';
import { environment } from '../../../../environments/environment';

declare const ePayco: any;

@Component({
  selector: 'app-settings',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './settings.component.html',
})
export class SettingsComponent implements OnInit {
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly restaurantService = inject(RestaurantService);
  private readonly fb = inject(FormBuilder);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  readonly user = this.auth.user;

  logout(): void {
    this.auth.forceLogout();
  }

  async logoutAll(): Promise<void> {
    const ok = await this.confirm.ask({
      title: '¿Cerrar sesión en todos los dispositivos?',
      message: 'Tendrás que volver a entrar en cada uno.',
      confirmLabel: 'Cerrar todo',
    });
    if (!ok) return;
    this.auth.logoutAll().subscribe({
      next: () => this.router.navigate(['/login']),
      error: () => this.router.navigate(['/login']),
    });
  }

  readonly activeTab = signal<'general' | 'billing'>('general');
  readonly restaurant = signal<Restaurant | null>(null);
  readonly menuSlug = signal<string | null>(null);
  readonly isOpen = signal(true);

  readonly generalForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: [''],
    phone: [''],
    address: [''],
  });
  readonly savingGeneral = signal(false);
  readonly generalMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  readonly plans = signal<Plan[]>([]);
  readonly subscription = signal<Subscription | null>(null);
  readonly loading = signal(true);
  readonly subscribing = signal(false);
  readonly message = signal<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);
  readonly togglingOpen = signal(false);

  readonly billingError = signal(false);
  readonly checking = signal(true);

  readonly usage = signal<Record<string, number> | null>(null);
  loadBilling() {
    this.subscriptionService.usage().subscribe({
      next: data => this.usage.set(data), error: () => this.usage.set(null)
    });
    this.billingError.set(false);
    this.loading.set(true);
    this.checking.set(true);
    this.subscriptionService.listPlans().subscribe({
      next: plans => {
        this.plans.set(plans);
        this.loading.set(false);
      },
      error: () => {
        this.billingError.set(true);
        this.loading.set(false);
      },
    });
    this.subscriptionService.getMine().subscribe({
      next: subscription => {
        this.subscription.set(subscription);
        this.checking.set(false);
      },
      error: err => {
        this.subscription.set(null);
        this.checking.set(false);
        if (err.status !== 404) this.billingError.set(true);
      },
    });
  }

  ngOnInit(): void {
    this.loadBilling();
    this.restaurantService.getMine().subscribe({
      next: (r) => {
        this.restaurant.set(r);
        this.menuSlug.set(r.slug);
        this.isOpen.set(r.open);
        this.generalForm.patchValue({
          name: r.name,
          description: r.description ?? '',
          phone: r.phone ?? '',
          address: r.address ?? '',
        });
      },
      error: () => undefined,
    });
  }

  saveGeneral(): void {
    if (this.generalForm.invalid || this.savingGeneral()) return;
    const current = this.restaurant();
    if (!current) return;
    this.savingGeneral.set(true);
    this.generalMessage.set(null);
    const v = this.generalForm.value;
    this.restaurantService.updateMine({
      name: v.name,
      slug: current.slug,
      logoUrl: current.logoUrl ?? null,
      description: v.description || null,
      phone: v.phone || null,
      address: v.address || null,
      whatsapp: current.whatsapp ?? null,
      instagram: current.instagram ?? null,
      facebook: current.facebook ?? null,
      taxId: current.taxId ?? null,
      estimatedPrepTime: current.estimatedPrepTime ?? null,
    }).subscribe({
      next: () => {
        this.savingGeneral.set(false);
        this.generalMessage.set({ type: 'success', text: 'Datos actualizados correctamente' });
      },
      error: (err) => {
        this.savingGeneral.set(false);
        this.generalMessage.set({ type: 'error', text: err.error?.message ?? 'No se pudo guardar' });
      },
    });
  }

  /** Abre/cierra el restaurante (cerrado = no recibe pedidos). */
  toggleOpen(): void {
    if (this.togglingOpen()) return;
    this.togglingOpen.set(true);
    this.generalMessage.set(null);
    this.restaurantService.setOpen(!this.isOpen()).subscribe({
      next: (r) => {
        this.togglingOpen.set(false);
        this.isOpen.set(r.open);
        this.restaurant.set(r);
        this.generalMessage.set({
          type: 'success',
          text: r.open ? 'Restaurante abierto: ya recibe pedidos' : 'Restaurante cerrado: no recibe pedidos',
        });
      },
      error: (err) => {
        this.togglingOpen.set(false);
        this.generalMessage.set({ type: 'error', text: err.error?.message ?? 'No se pudo cambiar el estado' });
      },
    });
  }

  subscribe(code: string): void {
    if (this.subscribing() || this.checking() || this.billingError()) return;
    this.subscribing.set(true);
    this.message.set(null);

    this.subscriptionService.subscribe(code).subscribe({
      next: (result) => {
        if (result.checkoutSessionId) {
          this.openEpaycoCheckout(result.checkoutSessionId).catch(() => {
            this.subscribing.set(false);
            this.message.set({ type: 'error', text: 'No se pudo abrir el pago. Inténtalo de nuevo.' });
          });
          return;
        }
        this.subscribing.set(false);
        if (result.subscription.status === 'ACTIVE') {
          this.subscription.set(result.subscription);
          this.message.set({ type: 'success', text: 'Plan activado correctamente' });
        } else {
          this.message.set({ type: 'error', text: 'La activación todavía no está confirmada.' });
        }
      },
      error: (err) => {
        this.subscribing.set(false);
        this.message.set({ type: 'error', text: err.error?.message ?? 'No se pudo activar el plan' });
      },
    });
  }

  private async openEpaycoCheckout(sessionId: string): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;
    if (typeof ePayco === 'undefined') {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://checkout.epayco.co/checkout-v2.js';
        script.onload = () => resolve();
        script.onerror = () => { script.remove(); reject(new Error('Checkout no disponible')); };
        document.head.append(script);
      });
    }
    const checkout = ePayco.checkout.configure({ sessionId, type: 'onpage', test: environment.epaycoTest });
    checkout.setHooks({
      onResponse: () => {
        this.message.set({ type: 'info', text: 'Verifica el estado del plan al cerrar el pago.' });
      },
      onErrors: () => {
        this.message.set({ type: 'error', text: 'Error al procesar el pago' });
        this.subscribing.set(false);
      },
      onClosed: () => {
        this.subscribing.set(false);
        if (this.message()?.type === 'info') this.message.set(null);
        this.loadBilling();
      },
    });
    checkout.open();
  }

  cancel(): void {
    if (this.subscribing()) return;
    this.subscribing.set(true);
    this.message.set(null);

    this.subscriptionService.cancel().subscribe({
      next: () => {
        this.subscription.set(null);
        this.subscribing.set(false);
        this.message.set({ type: 'success', text: 'Suscripción cancelada' });
      },
      error: (err) => {
        this.subscribing.set(false);
        this.message.set({ type: 'error', text: err.error?.message ?? 'No se pudo cancelar la suscripción' });
      },
    });
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(value);
  }

  nextChargeLine(): string | null {
    const sub = this.subscription();
    if (!sub?.endsAt) return null;
    try {
      const date = new Date(sub.endsAt);
      if (Number.isNaN(date.getTime())) return null;
      const label = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
      return `Fin del periodo · ${label}`.toUpperCase();
    } catch {
      return null;
    }
  }

  scrollToPlans(): void {
    document.getElementById('planes')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** Comprobante real de la suscripción vigente (plan, precio y periodo). */
  downloadReceipt(): void {
    const sub = this.subscription();
    if (!sub) return;
    const esc = (v: unknown): string =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const name = this.restaurant()?.name ?? 'Mi restaurante';
    const period = `Desde ${sub.startsAt} · Hasta ${sub.endsAt ?? '—'}`;
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Comprobante ${esc(sub.plan.name)}</title></head><body style="font-family:sans-serif;max-width:560px;margin:40px auto;color:#1c1917"><p style="font-size:11px;letter-spacing:2px;color:#78716c">TAVITA · ${esc(name)}</p><h1>Comprobante de suscripción</h1><p><strong>Plan:</strong> ${esc(sub.plan.name)}</p><p><strong>Valor:</strong> ${this.formatCurrency(sub.plan.priceMonthly)} / mes</p><p><strong>Periodo:</strong> ${esc(period)}</p><p><strong>Estado:</strong> ${esc(sub.status)}</p></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `comprobante-${sub.plan.code ?? 'plan'}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
