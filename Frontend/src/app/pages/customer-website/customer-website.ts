import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { Subscription } from 'rxjs';

import {
  ApiWebsiteMenu,
  ApiWebsiteSection,
  PublicWebsitePagesPayload,
} from '../../core/models/multi-tenant-website.models';
import { LayoutType, WebsiteSection } from '../../core/models/website.models';
import { MultiTenantWebsiteService } from '../../core/services/multi-tenant-website.service';
import { DynamicSectionComponent } from '../../shared/dynamic-section/dynamic-section';

@Component({
  selector: 'app-customer-website',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, DynamicSectionComponent],
  template: `
    @if (isLoading()) {
      <section class="tenant-state">
        <div class="tenant-state__card">
          <div class="tenant-spinner" aria-label="Loading website"></div>
          <p>Loading website...</p>
        </div>
      </section>
    } @else if (viewState() === 'not-found') {
      <section class="tenant-state">
        <div class="tenant-state__card">
          <div class="tenant-state__code">404</div>
          <h1>Website Not Found</h1>
          <p>{{ statusMessage() }}</p>
          <a routerLink="/official" class="btn btn--primary">Visit DySi Official</a>
        </div>
      </section>
    } @else if (viewState() === 'unavailable') {
      <section class="tenant-state">
        <div class="tenant-state__card">
          <div class="tenant-state__icon"><i class="fa-solid fa-clock"></i></div>
          <h1>Website Unavailable</h1>
          <p>{{ statusMessage() }}</p>
          <a routerLink="/official" class="btn btn--secondary">Back to DySi</a>
        </div>
      </section>
    } @else if (viewState() === 'error') {
      <section class="tenant-state">
        <div class="tenant-state__card">
          <div class="tenant-state__icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
          <h1>Unable to Load Website</h1>
          <p>{{ statusMessage() }}</p>
          <button type="button" class="btn btn--primary" (click)="reload()">Try Again</button>
        </div>
      </section>
    } @else if (payload(); as site) {
      <div class="tenant-shell" [style.--tenant-primary]="site.website.primaryColor || '#2563eb'">
        <header class="tenant-header">
          <div class="tenant-header__inner">
            <a class="tenant-brand" [routerLink]="['/', slug()]">
              <span class="tenant-brand__dot"></span>
              <span>{{ site.website.businessName }}</span>
            </a>

            <nav class="tenant-nav" aria-label="Website navigation">
              @for (item of navItems(); track item.routeKey) {
                <a
                  [routerLink]="item.path"
                  routerLinkActive="is-active"
                  [routerLinkActiveOptions]="{ exact: item.exact }"
                >
                  {{ item.title }}
                </a>
              }
              <a class="tenant-nav__admin" [routerLink]="['/', slug(), 'admin']">Admin</a>
            </nav>
          </div>
        </header>

        <main class="tenant-main">
          @if (activeSections().length > 0) {
            @for (section of activeSections(); track section.id || section.sectionId) {
              <app-dynamic-section [section]="section" />
            }
          } @else {
            <section class="tenant-hero">
              <div class="tenant-hero__inner">
                <span class="tenant-badge">{{ site.website.businessType || 'Business Website' }}</span>
                <h1>{{ pageHeading() }}</h1>
                <p class="tenant-lead">{{ pageLead() }}</p>
                <div class="tenant-hero__actions">
                  <a class="btn btn--primary" [routerLink]="['/', slug(), 'services']">Our Services</a>
                  <a class="btn btn--secondary" [routerLink]="['/', slug(), 'contact']">Contact Us</a>
                </div>
              </div>
            </section>
          }
        </main>

        <footer class="tenant-footer">
          <div class="tenant-footer__inner">
            <div>
              <strong>{{ site.website.businessName }}</strong>
              @if (site.website.primaryDomain) {
                <span class="tenant-footer__domain"> · {{ site.website.primaryDomain }}</span>
              }
            </div>
            <div class="tenant-footer__links">
              <a [routerLink]="['/', slug()]">Home</a>
              <a [routerLink]="['/', slug(), 'about']">About</a>
              <a [routerLink]="['/', slug(), 'services']">Services</a>
              <a [routerLink]="['/', slug(), 'contact']">Contact</a>
              <a [routerLink]="['/', slug(), 'admin']">Admin</a>
            </div>
          </div>
        </footer>
      </div>
    }
  `,
  styles: [
    `
      .tenant-state {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
        background: var(--bg, #f7f9ff);
        color: var(--text, #172033);
      }
      .tenant-state__card {
        width: 100%;
        max-width: 480px;
        padding: 2.75rem 2rem;
        border-radius: 18px;
        background: var(--surface-solid, #ffffff);
        border: 1px solid var(--border, rgba(52, 76, 140, 0.12));
        box-shadow: 0 1rem 2.4rem rgba(30, 41, 59, 0.1);
        text-align: center;
      }
      .tenant-state__code {
        font-size: 3.5rem;
        font-weight: 800;
        color: var(--primary, #2563eb);
        margin-bottom: 0.5rem;
      }
      .tenant-state__icon {
        font-size: 2.5rem;
        color: #f59e0b;
        margin-bottom: 0.75rem;
      }
      .tenant-spinner {
        width: 42px;
        height: 42px;
        margin: 0 auto 1rem;
        border-radius: 50%;
        border: 3px solid rgba(37, 99, 235, 0.18);
        border-top-color: #2563eb;
        animation: tenant-spin 0.8s linear infinite;
      }
      @keyframes tenant-spin {
        to {
          transform: rotate(360deg);
        }
      }
      .tenant-shell {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        background: var(--bg, #f7f9ff);
        color: var(--text, #172033);
      }
      .tenant-header {
        position: sticky;
        top: 0;
        z-index: 50;
        background: rgba(255, 255, 255, 0.92);
        backdrop-filter: blur(12px);
        border-bottom: 1px solid rgba(15, 23, 42, 0.08);
      }
      .tenant-header__inner {
        max-width: 1120px;
        margin: 0 auto;
        padding: 1rem 1.5rem;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
      }
      .tenant-brand {
        display: inline-flex;
        align-items: center;
        gap: 0.6rem;
        font-weight: 700;
        font-size: 1.15rem;
        text-decoration: none;
        color: #0f172a;
      }
      .tenant-brand__dot {
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: var(--tenant-primary, #2563eb);
      }
      .tenant-nav {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 1.25rem;
      }
      .tenant-nav a {
        text-decoration: none;
        color: #475569;
        font-weight: 500;
        font-size: 0.95rem;
        transition: color 0.15s ease;
      }
      .tenant-nav a:hover,
      .tenant-nav a.is-active {
        color: var(--tenant-primary, #2563eb);
      }
      .tenant-nav__admin {
        padding: 0.4rem 0.85rem;
        border-radius: 999px;
        background: var(--tenant-primary, #2563eb);
        color: #ffffff !important;
        font-size: 0.85rem !important;
      }
      .tenant-main {
        flex: 1;
      }
      .tenant-hero {
        padding: 5rem 1.5rem;
      }
      .tenant-hero__inner {
        max-width: 820px;
        margin: 0 auto;
        padding: 3rem 2.5rem;
        border-radius: 20px;
        background: #ffffff;
        border: 1px solid rgba(15, 23, 42, 0.08);
        box-shadow: 0 1rem 2.4rem rgba(15, 23, 42, 0.06);
      }
      .tenant-badge {
        display: inline-block;
        padding: 0.35rem 0.85rem;
        border-radius: 999px;
        background: rgba(37, 99, 235, 0.1);
        color: var(--tenant-primary, #2563eb);
        font-size: 0.8rem;
        font-weight: 600;
        margin-bottom: 1rem;
      }
      .tenant-hero h1 {
        margin: 0 0 1rem;
        font-size: clamp(1.9rem, 4vw, 2.75rem);
        color: #0f172a;
      }
      .tenant-lead {
        margin: 0 0 2rem;
        font-size: 1.05rem;
        color: #475569;
        line-height: 1.7;
      }
      .tenant-hero__actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.85rem;
      }
      .tenant-footer {
        border-top: 1px solid rgba(15, 23, 42, 0.08);
        background: #ffffff;
      }
      .tenant-footer__inner {
        max-width: 1120px;
        margin: 0 auto;
        padding: 1.5rem;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        font-size: 0.9rem;
        color: #64748b;
      }
      .tenant-footer__links {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
      }
      .tenant-footer__links a {
        text-decoration: none;
        color: #475569;
      }
    `,
  ],
})
export class CustomerWebsiteComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly tenantService = inject(MultiTenantWebsiteService);

  readonly isLoading = signal(true);
  readonly viewState = signal<'available' | 'unavailable' | 'not-found' | 'error'>('available');
  readonly statusMessage = signal('');
  readonly slug = signal('');
  readonly currentPage = signal('home');
  readonly payload = signal<PublicWebsitePagesPayload | null>(null);

  private readonly sub = new Subscription();

  readonly navItems = computed(() => {
    const s = this.slug();
    const apiMenus: ApiWebsiteMenu[] = this.payload()?.menus || [];
    if (apiMenus.length > 0) {
      return apiMenus.map((m) => {
        const key = (m.routeKey || m.sectionKey || 'home').toLowerCase();
        const isHome = key === 'home';
        return {
          title: m.title,
          routeKey: key,
          path: isHome ? ['/', s] : ['/', s, key],
          exact: isHome,
        };
      });
    }

    return [
      { title: 'Home', routeKey: 'home', path: ['/', s], exact: true },
      { title: 'About', routeKey: 'about', path: ['/', s, 'about'], exact: false },
      { title: 'Services', routeKey: 'services', path: ['/', s, 'services'], exact: false },
      { title: 'Products', routeKey: 'products', path: ['/', s, 'products'], exact: false },
      { title: 'Contact', routeKey: 'contact', path: ['/', s, 'contact'], exact: false },
    ];
  });

  readonly activeSections = computed<WebsiteSection[]>(() => {
    const rawSections = this.payload()?.sections || [];
    if (!rawSections.length) return [];

    const mapped = rawSections.map((s) => this.mapApiSection(s));
    const page = this.currentPage().toLowerCase();
    if (page === 'home') {
      return mapped;
    }

    const filtered = mapped.filter(
      (s) =>
        s.sectionId.toLowerCase() === page ||
        s.layoutType.toLowerCase() === page,
    );
    return filtered;
  });

  readonly pageHeading = computed(() => {
    const biz = this.payload()?.website.businessName || 'Welcome';
    const page = this.currentPage().toLowerCase();
    switch (page) {
      case 'about':
        return `About ${biz}`;
      case 'services':
        return `Services by ${biz}`;
      case 'products':
        return `Products from ${biz}`;
      case 'contact':
        return `Contact ${biz}`;
      default:
        return `Welcome to ${biz}`;
    }
  });

  readonly pageLead = computed(() => {
    const site = this.payload()?.website;
    const biz = site?.businessName || 'this business';
    const type = site?.businessType ? ` (${site.businessType})` : '';
    const page = this.currentPage().toLowerCase();
    switch (page) {
      case 'about':
        return `Learn more about ${biz}${type} and our mission to deliver exceptional value to our customers.`;
      case 'services':
        return `Explore the tailored services offered by ${biz}${type}.`;
      case 'products':
        return `Discover the products and solutions available from ${biz}${type}.`;
      case 'contact':
        return `Get in touch with the ${biz} team to discuss your needs or request support.`;
      default:
        return `${biz}${type} is powered by DySi. Customize your homepage, about, services, and contact sections anytime from your Admin dashboard.`;
    }
  });

  ngOnInit(): void {
    this.sub.add(
      this.route.paramMap.subscribe(async (params) => {
        const nextSlug = this.tenantService.normalizeSlug(params.get('slug'));
        const nextPage = (params.get('page') || 'home').trim().toLowerCase();
        this.currentPage.set(nextPage);

        if (nextSlug !== this.slug() || !this.payload()) {
          this.slug.set(nextSlug);
          await this.loadWebsite(nextSlug);
        }
      }),
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  async reload(): Promise<void> {
    await this.loadWebsite(this.slug(), true);
  }

  private async loadWebsite(slug: string, forceRefresh = false): Promise<void> {
    this.isLoading.set(true);
    const result = await this.tenantService.resolveWebsitePages(slug, forceRefresh);

    if (result.status === 'available') {
      this.payload.set(result.data);
      this.viewState.set('available');
      this.statusMessage.set('');
    } else {
      this.payload.set(null);
      this.viewState.set(result.status);
      this.statusMessage.set(result.message);
    }
    this.isLoading.set(false);
  }

  private mapApiSection(s: ApiWebsiteSection): WebsiteSection {
    return {
      id: String(s.id),
      sectionId: s.sectionKey,
      title: s.title,
      subtitle: s.subtitle,
      description: s.description,
      imageUrl: s.imageUrl,
      buttonText: s.buttonText,
      buttonLink: s.buttonLink,
      backgroundColor: s.backgroundColor,
      textColor: s.textColor,
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      layoutType: (s.layoutType as LayoutType) || 'default',
      isDarkSection: s.isDarkSection,
      isVisible: s.isVisible,
      order: s.sortOrder,
      bgTransparency: s.bgTransparency ?? undefined,
      cards: this.safeParse(s.cardsJson, []),
      faqs: this.safeParse(s.faqsJson, []),
      gallery: this.safeParse(s.galleryJson, []),
      slides: this.safeParse(s.slidesJson, []),
    };
  }

  private safeParse<T>(json: string | null | undefined, fallback: T): T {
    if (!json) return fallback;
    try {
      return JSON.parse(json) as T;
    } catch {
      return fallback;
    }
  }
}
