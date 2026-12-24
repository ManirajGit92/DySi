import { CommonModule } from '@angular/common';
import { Component, Input, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { CustomPageItem } from '../../core/models/website.models';
import { WebsiteDataService } from '../../core/services/website-data.service';

@Component({
  selector: 'app-custom-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    @if (isLoading()) {
      <div class="custom-page-state">
        <div class="custom-page-card">
          <i class="fa-solid fa-spinner fa-spin"></i>
          <p>Loading page...</p>
        </div>
      </div>
    } @else if (compiledDoc(); as doc) {
      <iframe
        class="custom-page-frame"
        [srcdoc]="doc"
        [title]="resolvedPage()?.name || 'Custom Page'"
        sandbox="allow-scripts allow-modals allow-forms allow-popups"
      ></iframe>
    } @else {
      <div class="custom-page-state">
        <div class="custom-page-card">
          <h1>404</h1>
          <h2>Page Not Found</h2>
          <p>The requested page "{{ requestedSlug() }}" does not exist.</p>
          <a class="btn btn--primary" [routerLink]="homeLink">Back to Home</a>
        </div>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        min-height: 100vh;
      }
      .custom-page-frame {
        display: block;
        width: 100%;
        height: 100vh;
        border: 0;
        background: #ffffff;
      }
      .custom-page-state {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
        background: var(--bg, #f7f9ff);
        color: var(--text, #172033);
      }
      .custom-page-card {
        width: 100%;
        max-width: 460px;
        padding: 2.5rem 2rem;
        border-radius: 18px;
        background: var(--surface-solid, #ffffff);
        border: 1px solid var(--border, rgba(52, 76, 140, 0.12));
        box-shadow: 0 1rem 2.4rem rgba(30, 41, 59, 0.1);
        text-align: center;
      }
      .custom-page-card h1 {
        margin: 0 0 0.5rem;
        font-size: 3rem;
      }
    `,
  ],
})
export class CustomPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly websiteData = inject(WebsiteDataService);
  private readonly sanitizer = inject(DomSanitizer);

  private readonly _inputPage = signal<CustomPageItem | null>(null);

  @Input()
  set pageData(value: CustomPageItem | null | undefined) {
    this._inputPage.set(value ?? null);
    if (value) {
      this.isLoading.set(false);
    }
  }

  @Input() homeLink = '/official';

  readonly isLoading = signal(true);
  readonly requestedSlug = signal('');
  private readonly loadedPages = signal<CustomPageItem[]>([]);
  private readonly subscriptions = new Subscription();

  readonly resolvedPage = computed<CustomPageItem | null>(() => {
    const input = this._inputPage();
    if (input) {
      return input;
    }
    const target = this.requestedSlug().trim().toLowerCase();
    if (!target) {
      return null;
    }
    return (
      this.loadedPages().find((p) => (p.routeSlug || '').trim().toLowerCase() === target) || null
    );
  });

  readonly compiledDoc = computed<SafeHtml | null>(() => {
    const page = this.resolvedPage();
    if (!page) {
      return null;
    }
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${this.escapeHtml(page.name || 'Page')}</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; }
    ${page.css || ''}
  </style>
</head>
<body>
  ${page.html || ''}
  <script>
    try {
      ${page.js || ''}
    } catch (e) {
      console.error('Custom page script error:', e);
    }
  <\/script>
</body>
</html>`;
    return this.sanitizer.bypassSecurityTrustHtml(html);
  });

  ngOnInit(): void {
    if (this._inputPage()) {
      this.isLoading.set(false);
      return;
    }

    this.websiteData.setActiveWebsiteId(null);
    this.subscriptions.add(
      this.route.paramMap.subscribe((params) => {
        const slug = (params.get('page') || '').trim().replace(/^\/+/, '').toLowerCase();
        this.requestedSlug.set(slug);
      }),
    );
    this.subscriptions.add(
      this.websiteData.customPages$.subscribe((pages) => {
        this.loadedPages.set(pages || []);
        this.isLoading.set(false);
      }),
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
