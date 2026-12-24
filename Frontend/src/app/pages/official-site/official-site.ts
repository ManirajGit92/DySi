import { CommonModule, ViewportScroller } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { FooterComponent } from '../../components/footer/footer';
import { HeaderComponent } from '../../components/header/header';
import {
  CustomPageItem,
  FooterSettings,
  HeaderSettings,
  MenuItem,
  WebsiteSection,
} from '../../core/models/website.models';
import { ScrollService } from '../../core/services/scroll.service';
import { ThemeService } from '../../core/services/theme.service';
import {
  WebsiteDataService,
  defaultFooterSettings,
  defaultHeaderSettings,
} from '../../core/services/website-data.service';
import { DynamicSectionComponent } from '../../shared/dynamic-section/dynamic-section';

/**
 * Official DySi business website rendered at /official (with / redirecting here).
 * Preserves the exact existing official DySi layout, theming, header, dynamic sections, and footer.
 */
@Component({
  selector: 'app-official-site',
  standalone: true,
  imports: [CommonModule, RouterLink, HeaderComponent, FooterComponent, DynamicSectionComponent],
  template: `
    @if (isLoading()) {
      <div class="loader" aria-label="Loading">
        <div class="loader__mark"></div>
        <p>Loading live website content</p>
      </div>
    }

    @if (themeService.settings().showHeader && headerSettings().headerMenuOption !== 'no-header') {
      <app-header
        [menus]="menus()"
        [activeSection]="scrollService.activeSection()"
        [isDarkTheme]="themeService.isDark()"
        [showTopNavMenu]="themeService.settings().showTopNavMenu"
        [headerSettings]="headerSettings()"
        [isAdmin]="isAdmin()"
        [isSuperAdmin]="isSuperAdmin()"
        (sectionSelected)="scrollToSection($event)"
        (themeToggled)="toggleTheme()"
      />
    }

    <main>
      @if (sections().length) {
        @for (section of sections(); track section.id || section.sectionId) {
          <app-dynamic-section [section]="section" (sectionAction)="scrollToSection($event)" />
        }
      } @else {
        <section class="empty-state section">
          <div class="section__inner card">
            <p class="section__eyebrow">DySi CMS</p>
            <h1 class="section__title">No visible sections found.</h1>
            <p class="section__lead">
              Sign in to the admin panel and seed or create website sections to render the page dynamically.
            </p>
            <a class="btn btn--primary" routerLink="/official/admin">Open Admin Panel</a>
          </div>
        </section>
      }
    </main>

    <app-footer
      [menus]="menus()"
      [footerSettings]="footerSettings()"
      (sectionSelected)="scrollToSection($event)"
    />
  `,
})
export class OfficialSiteComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly viewportScroller = inject(ViewportScroller);
  readonly scrollService = inject(ScrollService);
  readonly themeService = inject(ThemeService);
  private readonly websiteData = inject(WebsiteDataService);

  readonly isLoading = signal(true);
  readonly isSuperAdmin = signal(false);
  readonly isAdmin = signal(false);
  readonly menus = signal<MenuItem[]>([]);
  readonly sections = signal<WebsiteSection[]>([]);
  readonly footerSettings = signal<FooterSettings>(defaultFooterSettings);
  readonly headerSettings = signal<HeaderSettings>(defaultHeaderSettings);
  readonly customPages = signal<CustomPageItem[]>([]);

  private fadeObserver: IntersectionObserver | null = null;
  private readonly subscriptions = new Subscription();

  ngOnInit(): void {
    this.websiteData.setActiveWebsiteId(null);
    this.subscriptions.add(
      this.websiteData.menus$.subscribe((menus) => {
        this.menus.set(menus);
        window.setTimeout(() => this.refreshNavigationTargets());
      }),
    );
    this.subscriptions.add(
      this.websiteData.sections$.subscribe((sections) => {
        this.sections.set(sections);
        window.setTimeout(() => {
          this.refreshNavigationTargets();
          this.initFadeObserver();
        });
        this.isLoading.set(false);
      }),
    );
    this.subscriptions.add(
      this.websiteData.themeSettings$.subscribe((settings) =>
        this.themeService.applySettings(settings),
      ),
    );
    this.subscriptions.add(
      this.websiteData.footerSettings$.subscribe((settings) => this.footerSettings.set(settings)),
    );
    this.subscriptions.add(
      this.websiteData.headerSettings$.subscribe((settings) => this.headerSettings.set(settings)),
    );
    this.subscriptions.add(
      this.websiteData.customPages$.subscribe((pages) => this.customPages.set(pages || [])),
    );
    this.subscriptions.add(
      this.websiteData.isSuperAdmin$.subscribe((isSuper) => this.isSuperAdmin.set(isSuper)),
    );
    this.subscriptions.add(
      this.websiteData.isAdmin$.subscribe((isAdmin) => this.isAdmin.set(isAdmin)),
    );
    this.subscriptions.add(
      this.route.fragment.subscribe((fragment) => {
        if (fragment) {
          window.setTimeout(() => this.scrollToSection(fragment), 80);
        }
      }),
    );

    window.setTimeout(() => this.isLoading.set(false), 1200);
  }

  ngAfterViewInit(): void {
    this.viewportScroller.setOffset([0, 86]);
    window.setTimeout(() => this.refreshNavigationTargets());
  }

  ngOnDestroy(): void {
    this.fadeObserver?.disconnect();
    this.subscriptions.unsubscribe();
  }

  scrollToSection(sectionId: string): void {
    if (!sectionId) return;
    const normalized = sectionId.trim().replace(/^\/+/, '').toLowerCase();
    const customPage = this.customPages().find(
      (p) => (p.routeSlug || '').trim().toLowerCase() === normalized,
    );
    if (customPage) {
      void this.router.navigate(['/official', customPage.routeSlug]);
      return;
    }
    this.scrollService.scrollToSection(sectionId);
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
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
    const sectionIds = this.sections().map((s) => s.sectionId);
    const menuTargets = this.menus().map((m) => m.sectionId);
    this.scrollService.watchSections([...new Set([...sectionIds, ...menuTargets])]);
  }
}
