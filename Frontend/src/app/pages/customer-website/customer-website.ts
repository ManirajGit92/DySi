import { CommonModule, ViewportScroller } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { FooterComponent } from '../../components/footer/footer';
import { HeaderComponent } from '../../components/header/header';
import {
  ApiWebsiteMenu,
  ApiWebsiteSection,
  PublicWebsitePagesPayload,
} from '../../core/models/multi-tenant-website.models';
import {
  CustomPageItem,
  FooterSettings,
  HeaderSettings,
  LayoutType,
  MenuItem,
  ThemeSettings,
  WebsiteSection,
} from '../../core/models/website.models';
import { CustomPageComponent } from '../custom-page/custom-page';
import { AuthService } from '../../core/services/auth.service';
import { MultiTenantWebsiteService } from '../../core/services/multi-tenant-website.service';
import { ScrollService } from '../../core/services/scroll.service';
import { ThemeService } from '../../core/services/theme.service';
import {
  defaultFooterSettings,
  defaultHeaderSettings,
  defaultThemeSettings,
} from '../../core/services/website-data.service';
import { DynamicSectionComponent } from '../../shared/dynamic-section/dynamic-section';

@Component({
  selector: 'app-customer-website',
  standalone: true,
  imports: [CommonModule, RouterLink, HeaderComponent, FooterComponent, DynamicSectionComponent, CustomPageComponent],
  template: `
    @if (isLoading()) {
      <div class="loader" aria-label="Loading">
        <div class="loader__mark"></div>
        <p>Loading website...</p>
      </div>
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
    } @else if (payload()) {
      @if (themeService.settings().showHeader && headerSettings().headerMenuOption !== 'no-header') {
        <app-header
          [menus]="resolvedMenus()"
          [activeSection]="scrollService.activeSection()"
          [isDarkTheme]="themeService.isDark()"
          [showTopNavMenu]="themeService.settings().showTopNavMenu"
          [headerSettings]="headerSettings()"
          [isAdmin]="canAccessTenantAdmin()"
          [isSuperAdmin]="isSuperAdmin()"
          [adminRoute]="'/' + slug() + '/admin'"
          (sectionSelected)="scrollToSection($event)"
          (themeToggled)="toggleTheme()"
        />
      }

      <main>
        @if (matchedCustomPage(); as customPage) {
          <app-custom-page [pageData]="customPage" [homeLink]="'/' + slug()" />
        } @else {
          @for (section of resolvedSections(); track section.id || section.sectionId) {
            <app-dynamic-section [section]="section" (sectionAction)="scrollToSection($event)" />
          }
        }
      </main>

      <app-footer
        [menus]="resolvedMenus()"
        [footerSettings]="footerSettings()"
        (sectionSelected)="scrollToSection($event)"
      />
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
        color: #dc2626;
        margin-bottom: 0.5rem;
      }
      .tenant-state__icon {
        font-size: 2.5rem;
        color: #f59e0b;
        margin-bottom: 0.75rem;
      }
    `,
  ],
})
export class CustomerWebsiteComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly viewportScroller = inject(ViewportScroller);
  private readonly multiTenantApi = inject(MultiTenantWebsiteService);
  private readonly authService = inject(AuthService);
  readonly scrollService = inject(ScrollService);
  readonly themeService = inject(ThemeService);

  readonly slug = signal('');
  readonly page = signal('home');
  readonly isLoading = signal(true);
  readonly viewState = signal<'ready' | 'not-found' | 'unavailable' | 'error'>('ready');
  readonly statusMessage = signal('');
  readonly payload = signal<PublicWebsitePagesPayload | null>(null);
  readonly isSuperAdmin = signal(false);
  readonly canAccessTenantAdmin = signal(false);

  private fadeObserver: IntersectionObserver | null = null;
  private readonly subscriptions = new Subscription();

  readonly headerSettings = computed<HeaderSettings>(() => {
    const site = this.payload();
    const fallbackName = site?.website.businessName || 'My Website';
    const raw = site?.settings?.headerSettingsJson;
    if (raw) {
      try {
        return { ...defaultHeaderSettings, websiteName: fallbackName, ...JSON.parse(raw) };
      } catch {
        // fall through to defaults
      }
    }
    return {
      ...defaultHeaderSettings,
      websiteName: fallbackName,
      logoAlt: `${fallbackName} logo`,
      headerMenuOption: 'full-width',
      headerWidth: '100%',
    };
  });

  readonly footerSettings = computed<FooterSettings>(() => {
    const site = this.payload();
    const fallbackName = site?.website.businessName || 'My Website';
    const raw = site?.settings?.footerSettingsJson;
    if (raw) {
      try {
        return { ...defaultFooterSettings, companyName: fallbackName, ...JSON.parse(raw) };
      } catch {
        // fall through to defaults
      }
    }
    return {
      ...defaultFooterSettings,
      companyName: fallbackName,
      tagline: `${fallbackName} — Powered by DySi`,
      copyrightText: `© ${new Date().getFullYear()} ${fallbackName}. All rights reserved.`,
    };
  });

  readonly resolvedMenus = computed<MenuItem[]>(() => {
    const site = this.payload();
    const apiMenus = site?.menus || [];
    const header = this.headerSettings();
    const dropdowns = header?.menuDropdowns || {};
    const fullRoutes = header?.menuRoutes || {};
    if (apiMenus.length > 0) {
      return apiMenus.map((m: ApiWebsiteMenu) => {
        const idKey = String(m.id).toLowerCase();
        const secKey = (m.sectionKey || '').toLowerCase();
        return {
          id: String(m.id),
          title: m.title,
          routeKey: fullRoutes[idKey] || fullRoutes[secKey] || m.routeKey || m.sectionKey,
          sectionId: m.sectionKey || m.routeKey,
          order: m.sortOrder,
          isVisible: m.isVisible,
          children: dropdowns[idKey] || dropdowns[secKey] || [],
        };
      });
    }
    return [
      { id: 'home', title: 'Home', routeKey: 'home', sectionId: 'home', order: 1, isVisible: true },
      { id: 'how-to-edit', title: 'Guide', routeKey: 'how-to-edit', sectionId: 'how-to-edit', order: 2, isVisible: true },
      { id: 'about', title: 'About Us', routeKey: 'about', sectionId: 'about', order: 3, isVisible: true },
      { id: 'services', title: 'Services', routeKey: 'services', sectionId: 'services', order: 4, isVisible: true },
      { id: 'contact', title: 'Contact', routeKey: 'contact', sectionId: 'contact', order: 5, isVisible: true },
    ];
  });

  readonly matchedCustomPage = computed<CustomPageItem | null>(() => {
    const target = this.page().trim().toLowerCase();
    if (!target || target === 'home') return null;
    const apiPages = this.payload()?.customPages || [];
    const matched = apiPages.find((p) => (p.routeSlug || '').trim().toLowerCase() === target);
    if (!matched) return null;
    return {
      id: String(matched.id),
      name: matched.name,
      routeSlug: matched.routeSlug,
      html: matched.html,
      css: matched.css,
      js: matched.js,
      isPublished: matched.isPublished,
      updatedAt: matched.updatedAt ?? undefined,
    };
  });

  readonly resolvedSections = computed<WebsiteSection[]>(() => {
    const site = this.payload();
    if (!site) return [];

    const mapped = (site.sections || []).map((s: ApiWebsiteSection) => this.mapApiSection(s));
    const allSections = mapped.length > 0 ? mapped : this.buildDefaultStarterSections(site);

    const targetPage = this.page().toLowerCase();
    if (!targetPage || targetPage === 'home') {
      return allSections;
    }

    const matched = allSections.filter(
      (s) => s.sectionId.toLowerCase() === targetPage,
    );
    return matched.length > 0 ? matched : allSections;
  });

  ngOnInit(): void {
    this.subscriptions.add(
      this.authService.user$.subscribe((user) => {
        this.isSuperAdmin.set(Boolean(user?.isSuperAdmin));
        this.canAccessTenantAdmin.set(Boolean(user && !user.isRestricted));
      }),
    );

    this.subscriptions.add(
      this.route.paramMap.subscribe((params) => {
        const nextSlug = (params.get('slug') || '').trim().toLowerCase();
        const nextPage = (params.get('page') || 'home').trim().toLowerCase();
        const slugChanged = nextSlug !== this.slug();

        this.slug.set(nextSlug);
        this.page.set(nextPage);

        if (slugChanged || !this.payload()) {
          this.loadWebsite(nextSlug);
        } else if (nextPage && nextPage !== 'home') {
          window.setTimeout(() => this.scrollToSection(nextPage), 80);
        }
      }),
    );
  }

  ngAfterViewInit(): void {
    this.viewportScroller.setOffset([0, 86]);
  }

  ngOnDestroy(): void {
    this.fadeObserver?.disconnect();
    this.subscriptions.unsubscribe();
  }

  reload(): void {
    if (this.slug()) {
      this.loadWebsite(this.slug(), true);
    }
  }

  scrollToSection(sectionId: string): void {
    if (!sectionId) return;
    const normalized = sectionId.trim().replace(/^\/+/, '').toLowerCase();
    const customPage = (this.payload()?.customPages || []).find(
      (p) => (p.routeSlug || '').trim().toLowerCase() === normalized,
    );
    if (customPage) {
      void this.router.navigate(['/', this.slug(), customPage.routeSlug]);
      return;
    }
    this.scrollService.scrollToSection(sectionId);
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  private async loadWebsite(slug: string, forceRefresh = false): Promise<void> {
    if (!slug) {
      this.isLoading.set(false);
      this.viewState.set('not-found');
      this.statusMessage.set('The requested website could not be found.');
      return;
    }

    this.isLoading.set(true);
    this.statusMessage.set('');

    const result = await this.multiTenantApi.resolveWebsitePages(slug, forceRefresh);
    if (result.status === 'available') {
      this.payload.set(result.data);
      this.applyTenantTheme(result.data);
      this.viewState.set('ready');
      this.isLoading.set(false);
      window.setTimeout(() => {
        this.refreshNavigationTargets();
        this.initFadeObserver();
        if (this.page() && this.page() !== 'home') {
          this.scrollToSection(this.page());
        }
      }, 80);
    } else {
      this.payload.set(null);
      this.isLoading.set(false);
      this.viewState.set(result.status);
      this.statusMessage.set(result.message);
    }
  }

  private applyTenantTheme(data: PublicWebsitePagesPayload): void {
    let settings: ThemeSettings = { ...defaultThemeSettings };
    if (data.settings?.themeSettingsJson) {
      try {
        settings = { ...settings, ...JSON.parse(data.settings.themeSettingsJson) };
      } catch {
        // ignore invalid json
      }
    } else if (data.website.primaryColor) {
      settings = { ...settings, primaryColor: data.website.primaryColor };
    }
    this.themeService.applySettings(settings);
  }

  private buildDefaultStarterSections(site: PublicWebsitePagesPayload): WebsiteSection[] {
    const name = site.website.businessName || 'Your Business';
    const bizType = site.website.businessType || 'Business Website';
    const slug = site.website.websiteSlug || this.slug();
    const domain = site.website.primaryDomain || 'your custom domain';

    const baseStyle = {
      backgroundColor: '',
      textColor: '',
      fontFamily: 'Inter',
      fontSize: '16px',
      cards: [] as WebsiteSection['cards'],
      faqs: [] as WebsiteSection['faqs'],
      gallery: [] as WebsiteSection['gallery'],
    };

    return [
      {
        ...baseStyle,
        id: 'default-home',
        sectionId: 'home',
        title: `Welcome to ${name}.`,
        subtitle: 'YOUR NEW DYSI WEBSITE IS LIVE',
        description: `Congratulations! Your ${bizType} website is live at /${slug}. Click Admin in the top navigation bar anytime to customize this hero banner, text, images, menus, and theme.`,
        imageUrl: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1600&q=80',
        buttonText: 'Edit This Website',
        buttonLink: `/${slug}/admin`,
        layoutType: 'hero',
        isDarkSection: true,
        bgTransparency: 40,
        isVisible: true,
        order: 1,
      },
      {
        ...baseStyle,
        id: 'default-guide',
        sectionId: 'how-to-edit',
        title: 'How to Use & Edit Your Website',
        subtitle: 'QUICK START GUIDE',
        description: 'Follow these simple steps to personalize your website and prepare it for launch.',
        imageUrl: '',
        buttonText: '',
        buttonLink: '',
        layoutType: 'default',
        isDarkSection: false,
        isVisible: true,
        order: 2,
        cards: [
          {
            icon: 'fa-globe',
            title: '1. Share Your Live Preview Link',
            description: `Your site is live at /${slug}. Share this address with your team or customers anytime.`,
          },
          {
            icon: 'fa-sliders',
            title: '2. Open Your Admin Editor',
            description: `Click Admin in the top menu (or go to /${slug}/admin) to open your full Website Manager.`,
          },
          {
            icon: 'fa-pen-to-square',
            title: '3. Edit Sections & Text',
            description: 'Go to Settings → Sections to edit titles, subtitles, descriptions, buttons, and images, or add new sections.',
          },
          {
            icon: 'fa-palette',
            title: '4. Customize Menus & Theme',
            description: 'Update navigation links in Menus, brand colors & fonts in Theme, and branding in Header & Footer.',
          },
          {
            icon: 'fa-layer-group',
            title: '5. Switch Ready-Made Templates',
            description: 'Open Templates in Admin to switch designs in one click, with automatic backups in Content History.',
          },
          {
            icon: 'fa-rocket',
            title: '6. Launch on Your Domain',
            description: `Once finalized, our DySi team will help connect ${domain} for your public launch.`,
          },
        ],
      },
      {
        ...baseStyle,
        id: 'default-about',
        sectionId: 'about',
        title: `About ${name}`,
        subtitle: 'OUR STORY',
        description: `Tell visitors about ${name}, your mission, and what makes your ${bizType} stand out. Replace this starter text anytime from /${slug}/admin.`,
        imageUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
        buttonText: '',
        buttonLink: '',
        layoutType: 'about',
        isDarkSection: false,
        isVisible: true,
        order: 3,
      },
      {
        ...baseStyle,
        id: 'default-services',
        sectionId: 'services',
        title: 'Our Services & Offerings',
        subtitle: 'WHAT WE DO',
        description: `Highlight the core services and products offered by ${name}. Edit or add service cards from /${slug}/admin → Settings → Sections.`,
        imageUrl: '',
        buttonText: '',
        buttonLink: '',
        layoutType: 'services',
        isDarkSection: false,
        isVisible: true,
        order: 4,
        cards: [
          { icon: 'fa-star', title: 'Core Offering 1', description: 'Describe your primary service or product package here.' },
          { icon: 'fa-briefcase', title: 'Core Offering 2', description: 'Highlight key features, pricing, or benefits for customers.' },
          { icon: 'fa-headset', title: 'Core Offering 3', description: 'Add custom packages, support plans, or booking options.' },
        ],
      },
      {
        ...baseStyle,
        id: 'default-contact',
        sectionId: 'contact',
        title: `Connect with ${name}`,
        subtitle: 'GET IN TOUCH',
        description: `Ready to talk? Update your contact email, phone number, address, and enquiry button from /${slug}/admin.`,
        imageUrl: '',
        buttonText: 'Open Admin Panel',
        buttonLink: `/${slug}/admin`,
        layoutType: 'contact',
        isDarkSection: false,
        isVisible: true,
        order: 5,
      },
    ];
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
      cards: this.safeParseJson(s.cardsJson, []),
      faqs: this.safeParseJson(s.faqsJson, []),
      gallery: this.safeParseJson(s.galleryJson, []),
      slides: this.extractSlides(s.slidesJson),
      contactConfig: this.extractContactConfig(s.slidesJson),
    };
  }

  private extractSlides(raw: string | null | undefined): WebsiteSection['slides'] {
    const parsed = this.safeParseJson<any>(raw, []);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    if (parsed && Array.isArray(parsed.slides)) {
      return parsed.slides;
    }
    return [];
  }

  private extractContactConfig(raw: string | null | undefined): WebsiteSection['contactConfig'] {
    const parsed = this.safeParseJson<any>(raw, null);
    if (parsed && !Array.isArray(parsed) && parsed.contactConfig) {
      return parsed.contactConfig;
    }
    return undefined;
  }

  private safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private initFadeObserver(): void {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
      return;
    }
    this.fadeObserver?.disconnect();
    this.fadeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            this.fadeObserver?.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.16 },
    );
    document.querySelectorAll('.reveal').forEach((el) => this.fadeObserver?.observe(el));
  }

  private refreshNavigationTargets(): void {
    const sectionIds = this.resolvedSections().map((s) => s.sectionId);
    const menuTargets = this.resolvedMenus().map((m) => m.sectionId);
    this.scrollService.watchSections([...new Set([...sectionIds, ...menuTargets])]);
  }
}
