import { CommonModule, ViewportScroller } from '@angular/common';
import { AfterViewInit, Component, HostListener, OnDestroy, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, Subscription } from 'rxjs';

import { HeaderComponent } from './components/header/header';
import { HeaderSettings, MenuItem } from './core/models/website.models';
import { ScrollService } from './core/services/scroll.service';
import { ThemeService } from './core/services/theme.service';
import {
  WebsiteDataService,
  defaultHeaderSettings,
} from './core/services/website-data.service';
import { U2AssistantComponent } from './shared/u2-assistant/u2-assistant';

const SHARED_HEADER_ROUTES = new Set([
  '/official/services',
  '/official/bookTicket',
  '/official/add-feedback',
  '/official/test',
]);

@Component({
  selector: 'app-root',
  imports: [
    CommonModule,
    RouterOutlet,
    HeaderComponent,
    U2AssistantComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit, AfterViewInit, OnDestroy {
  readonly showSharedHeader = signal(false);
  readonly isSuperAdmin = signal(false);
  readonly isAdmin = signal(false);
  readonly menus = signal<MenuItem[]>([]);
  readonly headerSettings = signal<HeaderSettings>(defaultHeaderSettings);

  private readonly subscriptions = new Subscription();

  constructor(
    private readonly router: Router,
    private readonly viewportScroller: ViewportScroller,
    readonly scrollService: ScrollService,
    readonly themeService: ThemeService,
    private readonly websiteData: WebsiteDataService,
  ) {}

  ngOnInit(): void {
    this.subscriptions.add(
      this.websiteData.menus$.subscribe((menus) => this.menus.set(menus)),
    );
    this.subscriptions.add(
      this.websiteData.themeSettings$.subscribe((settings) =>
        this.themeService.applySettings(settings),
      ),
    );
    this.subscriptions.add(
      this.websiteData.headerSettings$.subscribe((settings) => this.headerSettings.set(settings)),
    );
    this.subscriptions.add(
      this.websiteData.isSuperAdmin$.subscribe((isSuper) => this.isSuperAdmin.set(isSuper)),
    );
    this.subscriptions.add(
      this.websiteData.isAdmin$.subscribe((isAdmin) => this.isAdmin.set(isAdmin)),
    );
    this.subscriptions.add(
      this.router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe(() => {
          const path = this.router.url.split('#')[0].split('?')[0];
          this.showSharedHeader.set(SHARED_HEADER_ROUTES.has(path));
        }),
    );
  }

  ngAfterViewInit(): void {
    this.viewportScroller.setOffset([0, 86]);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.scrollService.setBackToTopVisibility();
  }

  scrollToSection(sectionId: string): void {
    if (!sectionId) return;
    void this.router.navigate(['/official'], { fragment: sectionId });
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}
