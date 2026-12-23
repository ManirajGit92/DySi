import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Input, Output, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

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
  readonly searchTerm = signal('');

  @HostListener('document:click')
  onDocumentClick(): void {
    this.isProfileMenuOpen.set(false);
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
