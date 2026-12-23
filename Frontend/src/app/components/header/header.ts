import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Input, Output, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { HeaderMenuOption, HeaderSettings, MenuItem } from '../../core/models/website.models';
import { WebsiteDataService } from '../../core/services/website-data.service';

@Component({
  standalone: true,
  selector: 'app-header',
  imports: [CommonModule, RouterLink],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class HeaderComponent {
  readonly websiteData = inject(WebsiteDataService);
  private readonly router = inject(Router);
  readonly user$ = this.websiteData.user$;

  @Input() activeSection = 'home';
  @Input() isDarkTheme = false;
  @Input() showTopNavMenu = true;
  @Input() menus: MenuItem[] = [];
  @Input() headerSettings: HeaderSettings | null = null;
  @Input() isAdmin = false;
  @Input() isSuperAdmin = false;
  @Input() adminRoute = '/official/admin';
  @Output() sectionSelected = new EventEmitter<string>();
  @Output() themeToggled = new EventEmitter<void>();

  readonly isMenuOpen = signal(false);
  readonly isSearchOpen = signal(false);
  readonly isProfileMenuOpen = signal(false);
  readonly openDropdownKey = signal<string | null>(null);
  readonly searchTerm = signal('');

  @HostListener('document:click')
  onDocumentClick(): void {
    this.isProfileMenuOpen.set(false);
    this.openDropdownKey.set(null);
  }

  getMenuKey(item: MenuItem): string {
    return item.id || item.sectionId || item.title;
  }

  toggleDropdown(key: string, event: Event): void {
    event.stopPropagation();
    this.openDropdownKey.update((current) => (current === key ? null : key));
    this.isProfileMenuOpen.set(false);
  }

  navigateMenu(routeKey?: string, sectionId?: string, event?: Event): void {
    event?.preventDefault();
    this.openDropdownKey.set(null);
    this.isMenuOpen.set(false);
    this.isSearchOpen.set(false);

    const target = (routeKey || sectionId || '').trim();
    if (!target) {
      return;
    }
    if (/^https?:\/\//i.test(target)) {
      window.location.href = target;
      return;
    }
    if (/^www\./i.test(target)) {
      window.location.href = `https://${target}`;
      return;
    }
    if (target.startsWith('/')) {
      void this.router.navigateByUrl(target);
      return;
    }
    this.selectSection((sectionId || target).replace(/^#/, ''));
  }

  getMenuHref(routeKey?: string, sectionId?: string): string {
    const target = (routeKey || sectionId || '').trim();
    if (/^https?:\/\//i.test(target) || target.startsWith('/')) {
      return target;
    }
    if (/^www\./i.test(target)) {
      return `https://${target}`;
    }
    return `#${(sectionId || target).replace(/^#/, '')}`;
  }

  toggleProfileMenu(event: Event): void {
    event.stopPropagation();
    this.isProfileMenuOpen.update((open) => !open);
    this.isSearchOpen.set(false);
  }

  closeProfileMenu(): void {
    this.isProfileMenuOpen.set(false);
  }

  async handleSignOut(): Promise<void> {
    this.isProfileMenuOpen.set(false);
    this.isMenuOpen.set(false);
    await this.websiteData.signOut();
  }

  getUserInitial(user: { displayName?: string | null; email?: string | null }): string {
    return (user.displayName || user.email || 'U').trim().charAt(0).toUpperCase();
  }

  get resolvedHeaderMode(): HeaderMenuOption {
    const option = this.headerSettings?.headerMenuOption;
    if (option === 'full-width' || option === 'no-full-width' || option === 'no-header') {
      return option;
    }
    return this.headerSettings?.headerWidth?.trim() === '100%' ? 'full-width' : 'no-full-width';
  }

  selectSection(sectionId: string): void {
    this.sectionSelected.emit(sectionId);
    this.isMenuOpen.set(false);
    this.isSearchOpen.set(false);
  }

  filteredMenus(): MenuItem[] {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) {
      return this.menus;
    }
    return this.menus.filter((item) => item.title.toLowerCase().includes(term));
  }
}
