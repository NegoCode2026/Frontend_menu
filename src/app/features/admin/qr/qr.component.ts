import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { RestaurantService } from '../../../core/services/restaurant.service';
import { TableService } from '../../../core/services/table.service';
import { BusinessMobileNavComponent } from '../business-mobile-nav/business-mobile-nav.component';

function makeCard(url: URL, label: string) {
  const matrix = QRCode.create(url.href, { errorCorrectionLevel: 'M' }).modules;
  const size = matrix.size + 8;
  const dots: string[] = [];
  for (let y = 0; y < matrix.size; y++) {
    for (let x = 0; x < matrix.size; x++) {
      if (matrix.get(y, x)) dots.push(`M${x + 4} ${y + 4}h1v1h-1z`);
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="512" height="512" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="${dots.join('')}"/></svg>`;
  return { label, url: url.href, image: 'data:image/svg+xml;base64,' + btoa(svg) };
}

@Component({
  selector: 'app-qr',
  imports: [BusinessMobileNavComponent, RouterLink],
  templateUrl: './qr.component.html',
  styleUrl: './qr.component.css',
})
export class QrComponent implements OnInit, OnDestroy {
  private readonly restaurants = inject(RestaurantService);
  private readonly tables = inject(TableService);
  private frame?: HTMLIFrameElement;
  readonly restaurant = signal<{name: string; slug: string} | null>(null);
  readonly numbers = signal<string[]>([]);
  readonly mode = signal<'one' | 'all' | 'menu'>('one');
  readonly selected = signal('');
  readonly loadError = signal(false);
  readonly printError = signal(false);
  readonly printing = signal(false);

  readonly cards = computed(() => {
    const restaurant = this.restaurant();
    if (!restaurant) return [];
    const menu = new URL('/menu/' + encodeURIComponent(restaurant.slug), location.origin);
    if (this.mode() === 'menu') return [makeCard(menu, 'Carta digital')];
    const numbers = this.mode() === 'all' ? this.numbers() : [this.selected()].filter(Boolean);
    return numbers.map(number => {
      const url = new URL(menu);
      url.searchParams.set('mesa', number);
      return makeCard(url, /^mesa\b/i.test(number) ? number : 'Mesa ' + number);
    });
  });

  ngOnInit() { this.load(); }

  load() {
    this.loadError.set(false);
    forkJoin({ restaurant: this.restaurants.getMine(), tables: this.tables.list() }).subscribe({
      next: ({ restaurant, tables }) => {
        const numbers = tables.map(t => t.number).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
        this.numbers.set(numbers);
        this.selected.set(numbers[0] ?? '');
        this.mode.set(numbers.length ? 'one' : 'menu');
        this.restaurant.set(restaurant);
      },
      error: () => this.loadError.set(true),
    });
  }

  async print() {
    const cards = this.cards();
    if (!cards.length || this.printing()) return;
    this.printing.set(true);
    this.printError.set(false);
    this.frame?.remove();
    const frame = document.createElement('iframe');
    this.frame = frame;
    frame.title = 'Tarjetas para imprimir';
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:180mm;height:240mm;border:0';
    document.body.append(frame);
    try {
      const doc = frame.contentDocument!;
      doc.documentElement.lang = 'es';
      doc.title = 'Códigos QR · ' + this.restaurant()!.name;
      const style = doc.createElement('style');
      style.textContent = `
        @page { size: auto; margin: 12mm; }
        * { box-sizing: border-box; }
        body { margin: 0; color: #18181b; font: 13pt Arial, sans-serif; }
        article { width: 100%; max-width: 118mm; margin: 0 auto; padding: 7mm 4mm;
          text-align: center; overflow-wrap: anywhere; border: .3mm solid #ddd4ca;
          border-radius: 4mm; break-inside: avoid; page-break-inside: avoid; }
        article + article { break-before: page; page-break-before: always; }
        h1 { font: bold 21pt Georgia, serif; margin: 0 0 3mm; }
        img { display: block; width: 76mm; max-width: 100%; height: auto; margin: 2mm auto; }
        p { margin: 0; }
      `;
      doc.head.append(style);
      const images = cards.map(card => {
        const article = doc.createElement('article');
        const name = doc.createElement('h1');
        name.textContent = this.restaurant()!.name;
        const label = doc.createElement('strong');
        label.textContent = card.label;
        const image = doc.createElement('img');
        image.src = card.image;
        image.alt = card.label;
        const caption = doc.createElement('p');
        caption.textContent = 'Escanea para ver la carta';
        article.append(name, label, image, caption);
        doc.body.append(article);
        return image;
      });
      await Promise.all(images.map(image => image.decode()));
      if (frame.isConnected) frame.contentWindow!.print();
    } catch {
      this.printError.set(true);
    } finally {
      this.printing.set(false);
    }
  }

  ngOnDestroy() { this.frame?.remove(); }
}
