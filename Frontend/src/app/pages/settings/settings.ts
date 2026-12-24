import { AsyncPipe, CommonModule } from '@angular/common';
import { Component, HostListener, Input, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import * as XLSX from 'xlsx';
import { SliderModule } from 'primeng/slider';
import { DialogModule } from 'primeng/dialog';

import {
  ContactSectionConfig,
  ContactFormField,
  ContentCard,
  CustomPageItem,
  FaqItem,
  FooterSettings,
  HeaderMenuOption,
  HeaderSettings,
  MenuDropdownItem,
  MenuItem,
  ThemeSettings,
  WebsiteSection,
  HeroSlide,
} from '../../core/models/website.models';
import {
  WebsiteDataService,
  defaultFooterSettings,
  defaultHeaderSettings,
  defaultThemeSettings,
} from '../../core/services/website-data.service';
import { AgentConfigService } from '../../core/services/agent-config.service';
import { ThemeService } from '../../core/services/theme.service';
import {
  WEBSITE_TEMPLATES,
  WebsiteTemplateDefinition,
  buildTemplateAgentConfigJson,
} from '../../core/data/website-templates.data';
import { DynamicSectionComponent } from '../../shared/dynamic-section/dynamic-section';
import { AgentConfigComponent } from '../admin/agent-config/agent-config';

@Component({
  selector: 'app-settings',
  imports: [CommonModule, AsyncPipe, ReactiveFormsModule, RouterLink, DynamicSectionComponent, AgentConfigComponent, SliderModule, DialogModule],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings {
  @Input() tenantSlug: string | null = null;

  private readonly fb = inject(FormBuilder);
  private readonly websiteData = inject(WebsiteDataService);
  private readonly agentConfigService = inject(AgentConfigService);
  private readonly themeService = inject(ThemeService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(Router);

  readonly user$ = this.websiteData.user$;
  readonly isSuperAdmin$ = this.websiteData.isSuperAdmin$;
  readonly menus$ = this.websiteData.allMenus$;
  readonly sections$ = this.websiteData.allSections$;
  readonly themeSettings$ = this.websiteData.themeSettings$;
  readonly footerSettings$ = this.websiteData.footerSettings$;
  readonly headerSettings$ = this.websiteData.headerSettings$;
  readonly activeTab = signal<
    'menus' | 'sections' | 'theme' | 'footer' | 'header' | 'pages' | 'templates' | 'history' | 'agent-config'
  >('sections');

  readonly famousFonts: Array<{ name: string; category: string }> = [
    { name: 'Inter', category: 'Sans-Serif' },
    { name: 'Poppins', category: 'Sans-Serif' },
    { name: 'Roboto', category: 'Sans-Serif' },
    { name: 'Open Sans', category: 'Sans-Serif' },
    { name: 'Montserrat', category: 'Sans-Serif' },
    { name: 'Lato', category: 'Sans-Serif' },
    { name: 'Nunito', category: 'Sans-Serif' },
    { name: 'Plus Jakarta Sans', category: 'Sans-Serif' },
    { name: 'DM Sans', category: 'Sans-Serif' },
    { name: 'Outfit', category: 'Sans-Serif' },
    { name: 'Work Sans', category: 'Sans-Serif' },
    { name: 'Raleway', category: 'Sans-Serif' },
    { name: 'Rubik', category: 'Sans-Serif' },
    { name: 'Manrope', category: 'Sans-Serif' },
    { name: 'Urbanist', category: 'Sans-Serif' },
    { name: 'Quicksand', category: 'Sans-Serif' },
    { name: 'Mulish', category: 'Sans-Serif' },
    { name: 'Ubuntu', category: 'Sans-Serif' },
    { name: 'Source Sans 3', category: 'Sans-Serif' },
    { name: 'PT Sans', category: 'Sans-Serif' },
    { name: 'Karla', category: 'Sans-Serif' },
    { name: 'Barlow', category: 'Sans-Serif' },
    { name: 'Jost', category: 'Sans-Serif' },
    { name: 'Figtree', category: 'Sans-Serif' },
    { name: 'Space Grotesk', category: 'Sans-Serif' },
    { name: 'Playfair Display', category: 'Serif' },
    { name: 'Merriweather', category: 'Serif' },
    { name: 'Lora', category: 'Serif' },
    { name: 'PT Serif', category: 'Serif' },
    { name: 'Crimson Text', category: 'Serif' },
    { name: 'EB Garamond', category: 'Serif' },
    { name: 'Libre Baskerville', category: 'Serif' },
    { name: 'Cormorant Garamond', category: 'Serif' },
    { name: 'DM Serif Display', category: 'Serif' },
    { name: 'Bitter', category: 'Serif' },
    { name: 'Georgia', category: 'System Serif' },
    { name: 'Times New Roman', category: 'System Serif' },
    { name: 'Oswald', category: 'Display' },
    { name: 'Bebas Neue', category: 'Display' },
    { name: 'Anton', category: 'Display' },
    { name: 'Righteous', category: 'Display' },
    { name: 'Cinzel', category: 'Display' },
    { name: 'Pacifico', category: 'Handwriting' },
    { name: 'Dancing Script', category: 'Handwriting' },
    { name: 'Caveat', category: 'Handwriting' },
    { name: 'Lobster', category: 'Handwriting' },
    { name: 'JetBrains Mono', category: 'Monospace' },
    { name: 'Fira Code', category: 'Monospace' },
    { name: 'Source Code Pro', category: 'Monospace' },
    { name: 'IBM Plex Mono', category: 'Monospace' },
    { name: 'Space Mono', category: 'Monospace' },
    { name: 'Arial', category: 'System Sans' },
    { name: 'Verdana', category: 'System Sans' },
    { name: 'Courier New', category: 'System Mono' },
  ];

  readonly isThemeFontDropdownOpen = signal(false);
  readonly themeFontFilter = signal('');
  readonly livePreviewFont = signal(defaultThemeSettings.fontFamily);

  readonly filteredFamousFonts = computed(() => {
    const q = this.themeFontFilter().trim().toLowerCase();
    if (!q) return this.famousFonts;
    return this.famousFonts.filter(
      (f) => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q),
    );
  });

  @HostListener('document:click')
  onDocumentClickCloseFontDropdown(): void {
    this.isThemeFontDropdownOpen.set(false);
  }

  openThemeFontDropdown(event: Event): void {
    event.stopPropagation();
    this.themeFontFilter.set('');
    this.isThemeFontDropdownOpen.set(true);
    for (const f of this.famousFonts.slice(0, 20)) {
      this.themeService.loadGoogleFont(f.name);
    }
  }

  onThemeFontInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.themeFontFilter.set(value);
    this.isThemeFontDropdownOpen.set(true);
    this.applyLiveFontPreview(value);
  }

  selectThemeFont(fontName: string, event?: Event): void {
    event?.stopPropagation();
    this.themeForm.controls.fontFamily.setValue(fontName);
    this.themeFontFilter.set('');
    this.isThemeFontDropdownOpen.set(false);
    this.applyLiveFontPreview(fontName);
  }

  private applyLiveFontPreview(fontName: string): void {
    const clean = (fontName || '').trim() || defaultThemeSettings.fontFamily;
    this.livePreviewFont.set(clean);
    this.themeService.loadGoogleFont(clean);
    this.themeService.applySettings({
      ...this.themeService.settings(),
      ...this.themeForm.getRawValue(),
      fontFamily: clean,
    });
  }

  // Templates & Content History state
  readonly templates = WEBSITE_TEMPLATES;
  readonly templateSearch = signal('');
  readonly selectedTemplateCategory = signal('All');
  readonly templateCategories = [
    'All',
    ...Array.from(new Set(WEBSITE_TEMPLATES.map((t) => t.category))),
  ];
  readonly filteredTemplates = computed(() => {
    const q = this.templateSearch().trim().toLowerCase();
    const cat = this.selectedTemplateCategory();
    return this.templates.filter((t) => {
      if (cat !== 'All' && t.category !== cat) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q)
      );
    });
  });

  readonly contentHistory = signal<
    Array<{
      id: number;
      label: string;
      sourceType: string;
      templateName?: string | null;
      createdAt: string;
      hasAgentConfig: boolean;
    }>
  >([]);
  readonly isHistoryLoading = signal(false);
  readonly isApplyingContent = signal(false);
  readonly isContentWarningOpen = signal(false);
  readonly pendingTemplate = signal<WebsiteTemplateDefinition | null>(null);
  readonly pendingHistoryItem = signal<{
    id: number;
    label: string;
    templateName?: string | null;
  } | null>(null);
  readonly status = signal('');
  readonly toastMessage = signal('');
  readonly toastType = signal<'success' | 'error'>('success');
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  readonly uploadStatus = signal('');
  readonly excelStatus = signal('');
  readonly previewSection = signal<WebsiteSection | null>(null);
  readonly copiedId = signal(false);
  readonly selectedImageFileName = signal('');
  readonly selectedLogoFileName = signal('');
  readonly showAdvancedFields = signal(false);
  readonly showCardsSection = signal(false);
  readonly showFaqsSection = signal(false);
  readonly showGallerySection = signal(false);
  readonly showContactConfigSection = signal(true);
  readonly editorCards = signal<ContentCard[]>([]);
  readonly editorFaqs = signal<FaqItem[]>([]);
  readonly editorGallery = signal<string[]>([]);
  readonly editorContactConfig = signal<ContactSectionConfig>(this.createDefaultContactConfig());
  readonly cardUploadIndex = signal<number | null>(null);
  readonly galleryUploadIndex = signal<number | null>(null);
  readonly draggedSectionKey = signal<string | null>(null);
  readonly dragOverSectionKey = signal<string | null>(null);
  readonly editorDropdownItems = signal<MenuDropdownItem[]>([]);

  // Custom HTML/CSS/JS Pages state
  readonly customPages = signal<CustomPageItem[]>([]);
  readonly activeCodeTab = signal<'html' | 'css' | 'js'>('html');
  readonly pageRouteCopied = signal(false);
  readonly livePagePreviewDoc = signal<SafeHtml>(this.sanitizer.bypassSecurityTrustHtml(''));

  readonly pageForm = this.fb.nonNullable.group({
    id: [''],
    name: ['HTML Playground', Validators.required],
    routeSlug: ['html-playground', Validators.required],
    html: [
      `<div class="hero-card">
  <header class="header">
    <nav class="navbar">
      <div class="brand">
        <span class="brand-badge">&lt;/&gt;</span>
        <span class="brand-title">HTML Playground</span>
      </div>
      <ul class="menu">
        <li><a href="#" class="active">Home</a></li>
        <li><a href="#">Playground</a></li>
        <li><a href="#">Tools</a></li>
        <li><a href="#">About</a></li>
      </ul>
    </nav>
  </header>
  <main class="content">
    <section class="hero">
      <span class="eyebrow">LIVE PLAYGROUND</span>
      <h1 class="title">Build HTML, CSS, and JavaScript <span class="accent">together</span></h1>
      <p class="description">
        Edit the structure, style it with the CSS panel, and add interactions with JavaScript.
      </p>
      <div class="actions">
        <button id="demo-btn" class="btn btn-primary">Click me</button>
        <p id="demo-output" class="output">Waiting for interaction...</p>
      </div>
    </section>
  </main>
</div>`,
    ],
    css: [
      `.hero-card {
  min-height: 100vh;
  background: radial-gradient(circle at top left, #1e293b, #0f172a 55%, #1e1b4b);
  color: #f8fafc;
  font-family: Inter, system-ui, sans-serif;
  display: flex;
  flex-direction: column;
}
.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 32px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
}
.brand-badge {
  background: #6366f1;
  padding: 6px 10px;
  border-radius: 10px;
  font-size: 12px;
}
.menu {
  display: flex;
  gap: 18px;
  list-style: none;
  margin: 0;
  padding: 0;
}
.menu a {
  color: #cbd5e1;
  text-decoration: none;
  font-size: 14px;
  padding: 6px 12px;
  border-radius: 999px;
}
.menu a.active {
  background: #6366f1;
  color: #fff;
}
.content {
  flex: 1;
  display: grid;
  place-items: center;
  padding: 32px;
}
.hero {
  max-width: 520px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 20px;
  padding: 36px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}
.eyebrow {
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #818cf8;
  font-weight: 700;
}
.title {
  margin: 12px 0;
  font-size: 32px;
  line-height: 1.15;
}
.accent {
  color: #818cf8;
}
.description {
  color: #cbd5e1;
  line-height: 1.6;
}
.btn-primary {
  margin-top: 16px;
  background: #6366f1;
  color: #fff;
  border: none;
  padding: 10px 20px;
  border-radius: 999px;
  font-weight: 700;
  cursor: pointer;
}
.output {
  margin-top: 14px;
  color: #facc15;
  font-weight: 600;
}`,
    ],
    js: [
      `const btn = document.getElementById('demo-btn');
const output = document.getElementById('demo-output');
let count = 0;
if (btn && output) {
  btn.addEventListener('click', () => {
    count += 1;
    output.textContent = 'Button clicked ' + count + ' time(s)!';
  });
}`,
    ],
  });

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.email]],
    password: [''],
  });

  readonly menuForm = this.fb.nonNullable.group({
    id: [''],
    title: ['', Validators.required],
    routeKey: ['', Validators.required],
    order: [1, Validators.required],
    isVisible: [true],
    sectionId: [''],
  });

  readonly sectionForm = this.fb.nonNullable.group({
    id: [''],
    sectionId: ['', Validators.required],
    title: ['', Validators.required],
    subtitle: [''],
    description: [''],
    imageUrl: [''],
    buttonText: [''],
    buttonLink: [''],
    backgroundColor: [''],
    textColor: [''],
    fontFamily: ['Inter'],
    fontSize: ['16px'],
    layoutType: ['default' as WebsiteSection['layoutType']],
    isDarkSection: [false],
    isVisible: [true],
    order: [1, Validators.required],
    bgTransparency: [22],
    cardsJson: ['[]'],
    faqsJson: ['[]'],
    galleryJson: ['[]'],
  });

  // Slide management state
  readonly editorSlides = signal<HeroSlide[]>([]);
  readonly isSlideDialogOpen = signal(false);
  readonly editingSlideIndex = signal<number | null>(null);
  readonly uploadSlideStatus = signal('');

  readonly slideForm = this.fb.nonNullable.group({
    imageUrl: ['', Validators.required],
    title: ['', Validators.required],
    subtitle: [''],
    description: [''],
    buttonText: [''],
    buttonLink: [''],
    textPosition: ['left' as 'left' | 'center' | 'right'],
  });

  readonly themeForm = this.fb.nonNullable.group({
    primaryColor: [defaultThemeSettings.primaryColor],
    secondaryColor: [defaultThemeSettings.secondaryColor],
    backgroundColor: [defaultThemeSettings.backgroundColor],
    textColor: [defaultThemeSettings.textColor],
    buttonColor: [defaultThemeSettings.buttonColor],
    fontFamily: [defaultThemeSettings.fontFamily],
    fontSize: [defaultThemeSettings.fontSize],
    fontWeight: [defaultThemeSettings.fontWeight],
    letterSpacing: [defaultThemeSettings.letterSpacing],
    lineHeight: [defaultThemeSettings.lineHeight],
    sectionSpacing: [defaultThemeSettings.sectionSpacing],
    borderRadius: [defaultThemeSettings.borderRadius],
    cardShadow: [defaultThemeSettings.cardShadow],
    containerWidth: [defaultThemeSettings.containerWidth],
    showTopNavMenu: [defaultThemeSettings.showTopNavMenu],
    showHeader: [defaultThemeSettings.showHeader],
    themeMode: [defaultThemeSettings.themeMode],
  });

  readonly footerForm = this.fb.nonNullable.group({
    description: [defaultFooterSettings.description],
    importantLinksJson: [JSON.stringify(defaultFooterSettings.importantLinks, null, 2)],
    socialLinksJson: [JSON.stringify(defaultFooterSettings.socialLinks, null, 2)],
    copyright: [defaultFooterSettings.copyright],
  });

  readonly headerForm = this.fb.nonNullable.group({
    logoUrl: [defaultHeaderSettings.logoUrl],
    websiteName: [defaultHeaderSettings.websiteName, Validators.required],
    logoAlt: [defaultHeaderSettings.logoAlt || ''],
    logoWidth: [defaultHeaderSettings.logoWidth || '32px'],
    logoHeight: [defaultHeaderSettings.logoHeight || '32px'],
    headerWidth: [defaultHeaderSettings.headerWidth || 'fit-content'],
    headerMenuOption: [
      (defaultHeaderSettings.headerMenuOption || 'no-full-width') as HeaderMenuOption,
    ],
  });

  constructor() {
    this.sectionForm.valueChanges.subscribe(() =>
      this.previewSection.set(this.buildSectionFromForm(false)),
    );
    this.themeSettings$.subscribe((settings) => {
      this.themeForm.patchValue(settings, { emitEvent: false });
      this.livePreviewFont.set(settings.fontFamily || defaultThemeSettings.fontFamily);
      this.themeService.loadGoogleFont(settings.fontFamily);
    });
    this.footerSettings$.subscribe((settings) => {
      this.footerForm.patchValue(
        {
          description: settings.description,
          importantLinksJson: JSON.stringify(settings.importantLinks, null, 2),
          socialLinksJson: JSON.stringify(settings.socialLinks, null, 2),
          copyright: settings.copyright,
        },
        { emitEvent: false },
      );
    });
    this.headerSettings$.subscribe((settings) => {
      const resolvedOption: HeaderMenuOption =
        settings.headerMenuOption ||
        (settings.headerWidth?.trim() === '100%' ? 'full-width' : 'no-full-width');
      this.headerForm.patchValue(
        {
          ...settings,
          headerMenuOption: resolvedOption,
        },
        { emitEvent: false },
      );
    });

    this.websiteData.customPages$.subscribe((pages) => {
      this.customPages.set(pages.map((p) => ({ ...p })));
    });

    this.updateLivePagePreview();
    this.pageForm.valueChanges.subscribe(() => {
      this.updateLivePagePreview();
    });
  }

  async signInWithGoogle(): Promise<void> {
    await this.runTask(() => this.websiteData.signInWithGoogle(), 'Signed in with Google.');
    await this.checkRoleAndRedirect();
  }

  async signInWithEmail(): Promise<void> {
    const { email, password } = this.loginForm.getRawValue();
    await this.runTask(() => this.websiteData.signInWithEmail(email, password), 'Signed in.');
    await this.checkRoleAndRedirect();
  }

  async registerWithEmail(): Promise<void> {
    const { email, password } = this.loginForm.getRawValue();
    await this.runTask(
      () => this.websiteData.registerWithEmail(email, password),
      'Admin account created.',
    );
    await this.checkRoleAndRedirect();
  }

  private async checkRoleAndRedirect(): Promise<void> {
    try {
      const isSuper = await firstValueFrom(this.websiteData.isSuperAdmin$);
      if (isSuper) {
        void this.router.navigate(['/official/super-admin']);
        return;
      }
      const isAdmin = await firstValueFrom(this.websiteData.isAdmin$);
      if (isAdmin) {
        return;
      }
      void this.router.navigate(['/']);
    } catch (error) {
      console.error('Error checking role after login', error);
      void this.router.navigate(['/']);
    }
  }

  async signOut(): Promise<void> {
    await this.runTask(() => this.websiteData.signOut(), 'Signed out.');
  }

  editMenu(menu: MenuItem): void {
    this.menuForm.patchValue(menu);
    this.editorDropdownItems.set((menu.children ?? []).map((c) => ({ ...c })));
    this.activeTab.set('menus');
  }

  addDropdownItem(): void {
    this.editorDropdownItems.set([
      ...this.editorDropdownItems(),
      { title: '', routeKey: '' },
    ]);
  }

  updateDropdownItem(index: number, field: keyof MenuDropdownItem, value: string): void {
    this.editorDropdownItems.set(
      this.editorDropdownItems().map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  moveDropdownItem(index: number, direction: 'up' | 'down'): void {
    const items = [...this.editorDropdownItems()];
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    this.editorDropdownItems.set(items);
  }

  removeDropdownItem(index: number): void {
    this.editorDropdownItems.set(this.editorDropdownItems().filter((_, i) => i !== index));
  }

  async addNewMenu(): Promise<void> {
    const existing = await firstValueFrom(this.menus$);
    const maxOrder = existing.reduce((max, m) => Math.max(max, Number(m.order) || 0), 0);
    const nextOrder = maxOrder + 1;

    const existingKeys = new Set(
      existing.flatMap((m) => [
        (m.routeKey || '').toLowerCase(),
        (m.sectionId || '').toLowerCase(),
      ]),
    );
    let suffix = nextOrder;
    let routeKey = `menu-${suffix}`;
    while (existingKeys.has(routeKey)) {
      suffix++;
      routeKey = `menu-${suffix}`;
    }

    const newMenu: MenuItem = {
      id: '',
      title: `New Menu ${suffix}`,
      routeKey,
      sectionId: routeKey,
      order: nextOrder,
      isVisible: true,
      children: [],
    };

    this.menuForm.patchValue(newMenu);
    this.editorDropdownItems.set([]);
    await this.runTask(
      () => this.websiteData.upsertMenu(newMenu),
      'New menu added with default details.',
    );
  }

  async saveMenu(): Promise<void> {
    const raw = this.menuForm.getRawValue();
    const payload: MenuItem = {
      ...raw,
      sectionId: (raw.sectionId || raw.routeKey || 'menu').trim(),
      children: this.editorDropdownItems()
        .map((c) => ({ title: c.title.trim(), routeKey: c.routeKey.trim() }))
        .filter((c) => c.title.length > 0 && c.routeKey.length > 0),
    };
    await this.runTask(
      () => this.websiteData.upsertMenu(payload),
      'Menu saved.',
    );
    this.menuForm.reset({
      id: '',
      title: '',
      routeKey: '',
      order: 1,
      isVisible: true,
      sectionId: '',
    });
    this.editorDropdownItems.set([]);
  }

  async deleteMenu(menu: MenuItem): Promise<void> {
    if (menu.id) {
      await this.runTask(() => this.websiteData.deleteMenu(menu.id!), 'Menu deleted.');
    }
  }

  editSection(section: WebsiteSection): void {
    this.sectionForm.patchValue({
      ...section,
      bgTransparency: section.bgTransparency !== undefined ? section.bgTransparency : 22,
      cardsJson: JSON.stringify(section.cards ?? [], null, 2),
      faqsJson: JSON.stringify(section.faqs ?? [], null, 2),
      galleryJson: JSON.stringify(section.gallery ?? [], null, 2),
    });
    this.editorCards.set((section.cards ?? []).map((c) => ({ ...c })));
    this.editorFaqs.set((section.faqs ?? []).map((f) => ({ ...f })));
    this.editorGallery.set([...(section.gallery ?? [])]);
    this.editorContactConfig.set(this.cloneContactConfig(section.contactConfig));
    this.editorSlides.set(section.slides || []);
    this.previewSection.set(section);
    this.activeTab.set('sections');
  }

  async addNewSection(): Promise<void> {
    const existing = await firstValueFrom(this.sections$);
    const maxOrder = existing.reduce((max, s) => Math.max(max, Number(s.order) || 0), 0);
    const nextOrder = maxOrder + 1;

    const existingKeys = new Set(existing.map((s) => (s.sectionId || '').toLowerCase()));
    let suffix = nextOrder;
    let sectionId = `section-${suffix}`;
    while (existingKeys.has(sectionId)) {
      suffix++;
      sectionId = `section-${suffix}`;
    }

    const layout: WebsiteSection['layoutType'] = 'default';
    const defaults = this.getLayoutDefaults(layout);

    this.sectionForm.patchValue({
      id: '',
      sectionId,
      order: nextOrder,
      layoutType: layout,
      isVisible: true,
      fontFamily: 'Inter',
      fontSize: '16px',
      bgTransparency: defaults.bgTransparency ?? 22,
      title: defaults.title,
      subtitle: defaults.subtitle,
      description: defaults.description,
      imageUrl: defaults.imageUrl,
      buttonText: defaults.buttonText,
      buttonLink: defaults.buttonLink,
      backgroundColor: defaults.backgroundColor,
      textColor: defaults.textColor,
      isDarkSection: defaults.isDarkSection,
      cardsJson: JSON.stringify(defaults.cards, null, 2),
      faqsJson: JSON.stringify(defaults.faqs, null, 2),
      galleryJson: JSON.stringify(defaults.gallery, null, 2),
    });
    this.editorCards.set(defaults.cards.map((c) => ({ ...c })));
    this.editorFaqs.set(defaults.faqs.map((f) => ({ ...f })));
    this.editorGallery.set([...defaults.gallery]);
    this.editorContactConfig.set(this.createDefaultContactConfig());
    this.editorSlides.set(defaults.slides || []);

    const newSection = this.buildSectionFromForm(true);
    if (!newSection) {
      return;
    }

    this.previewSection.set(newSection);
    await this.runTask(async () => {
      await this.websiteData.upsertSection(newSection);
      await this.ensureMenuForSection(newSection);
    }, 'New section and menu added with default details.');
  }

  onLayoutChange(layoutValue: string): void {
    const layout = (layoutValue || 'default') as WebsiteSection['layoutType'];
    const defaults = this.getLayoutDefaults(layout);

    this.sectionForm.patchValue({
      layoutType: layout,
      title: defaults.title,
      subtitle: defaults.subtitle,
      description: defaults.description,
      imageUrl: defaults.imageUrl,
      buttonText: defaults.buttonText,
      buttonLink: defaults.buttonLink,
      backgroundColor: defaults.backgroundColor,
      textColor: defaults.textColor,
      isDarkSection: defaults.isDarkSection,
      bgTransparency: defaults.bgTransparency ?? 22,
      cardsJson: JSON.stringify(defaults.cards, null, 2),
      faqsJson: JSON.stringify(defaults.faqs, null, 2),
      galleryJson: JSON.stringify(defaults.gallery, null, 2),
    });
    this.editorCards.set(defaults.cards.map((c) => ({ ...c })));
    this.editorFaqs.set(defaults.faqs.map((f) => ({ ...f })));
    this.editorGallery.set([...defaults.gallery]);
    this.editorContactConfig.set(this.createDefaultContactConfig());
    this.editorSlides.set(defaults.slides || []);
    this.previewSection.set(this.buildSectionFromForm(false));
    this.status.set(`Loaded default content for "${layout}" layout.`);
  }

  private getLayoutDefaults(layout: WebsiteSection['layoutType']): {
    title: string;
    subtitle: string;
    description: string;
    imageUrl: string;
    buttonText: string;
    buttonLink: string;
    backgroundColor: string;
    textColor: string;
    isDarkSection: boolean;
    bgTransparency?: number;
    cards: ContentCard[];
    faqs: FaqItem[];
    gallery: string[];
    slides: HeroSlide[];
  } {
    switch (layout) {
      case 'hero':
        return {
          title: 'You Imagine It. We Develop It. The World Sees It.',
          subtitle: 'YOUR IDEAS. OUR EXPERTISE.',
          description:
            'Turn your business ideas into powerful digital experiences with Dysi. Share your requirements, preview your website during development, and launch with your own domain.',
          imageUrl:
            'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1800&q=80',
          buttonText: 'Get Started',
          buttonLink: '/official/admin',
          backgroundColor: '#09265C',
          textColor: '#FFFFFF',
          isDarkSection: true,
          bgTransparency: 30,
          cards: [
            { icon: 'fa-solid fa-display', title: 'Live Preview', description: 'Preview before launch' },
            { icon: 'fa-solid fa-globe', title: 'Custom Domain', description: 'Launch on your domain' },
            { icon: 'fa-solid fa-headset', title: 'Ongoing Support', description: 'Dedicated assistance' },
          ],
          faqs: [],
          gallery: [],
          slides: [
            {
              id: `slide-${Date.now()}`,
              imageUrl:
                'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1800&q=80',
              title: 'You Imagine It. We Develop It. The World Sees It.',
              subtitle: 'YOUR IDEAS. OUR EXPERTISE.',
              description:
                'Turn your business ideas into powerful digital experiences with Dysi.',
              buttonText: 'Get Started',
              buttonLink: '/official/admin',
              textPosition: 'left',
            },
          ],
        };
      case 'about':
        return {
          title: 'Your Vision. Our Development. Your Website.',
          subtitle: 'ABOUT US',
          description:
            'We partner with founders and growing businesses to design, develop, and launch reliable websites tailored to real requirements.',
          imageUrl: '',
          buttonText: '',
          buttonLink: '',
          backgroundColor: '#F3F7FF',
          textColor: '#102A56',
          isDarkSection: false,
          cards: [
            { icon: 'fa-solid fa-bullseye', title: 'Our Mission', description: 'Deliver clear, requirement-driven websites.' },
            { icon: 'fa-solid fa-eye', title: 'Our Vision', description: 'Make professional web development accessible to everyone.' },
            { icon: 'fa-solid fa-handshake', title: 'Our Values', description: 'Transparency, quality, and dependable support.' },
          ],
          faqs: [],
          gallery: [],
          slides: [],
        };
      case 'services':
        return {
          title: 'Our Website Development Services',
          subtitle: 'OUR EXPERTISE',
          description:
            'Choose the right website development solution based on your business goals, functionality, and budget.',
          imageUrl: '',
          buttonText: 'Explore Services',
          buttonLink: '/official/services',
          backgroundColor: '#FFFFFF',
          textColor: '#102A56',
          isDarkSection: false,
          cards: [
            {
              icon: 'fa-solid fa-window-maximize',
              title: 'Static Website',
              description: 'Professional, responsive, and informative websites to establish your online presence.',
            },
            {
              icon: 'fa-solid fa-sliders',
              title: 'Dynamic CMS Website',
              description: 'Manage sections, menus, themes, and images effortlessly with your own Website Manager.',
            },
            {
              icon: 'fa-solid fa-cubes',
              title: 'Complete Business Application',
              description: 'Custom web applications with authentication, portals, databases, and cloud deployment.',
            },
          ],
          faqs: [],
          gallery: [],
          slides: [],
        };
      case 'team':
        return {
          title: 'Meet Our Development Team',
          subtitle: 'OUR TEAM',
          description: 'Experienced designers, engineers, and cloud specialists focused on delivering your website.',
          imageUrl: '',
          buttonText: '',
          buttonLink: '',
          backgroundColor: '#FFFFFF',
          textColor: '#102A56',
          isDarkSection: false,
          cards: [
            {
              icon: 'fa-brands fa-linkedin-in',
              title: 'Aarav Mehta',
              description: 'Lead Solution Architect',
              imageUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=500&q=80',
            },
            {
              icon: 'fa-brands fa-linkedin-in',
              title: 'Nisha Rao',
              description: 'UI/UX Design Lead',
              imageUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=500&q=80',
            },
            {
              icon: 'fa-brands fa-linkedin-in',
              title: 'Kabir Sethi',
              description: 'Cloud & Backend Engineer',
              imageUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=500&q=80',
            },
          ],
          faqs: [],
          gallery: [],
          slides: [],
        };
      case 'testimonials':
        return {
          title: 'What Our Clients Say',
          subtitle: 'CLIENT FEEDBACK',
          description: 'Real feedback from business owners who launched their websites with Dysi.',
          imageUrl: '',
          buttonText: 'Give Feedback',
          buttonLink: '/official/add-feedback',
          backgroundColor: '#F3F7FF',
          textColor: '#102A56',
          isDarkSection: false,
          cards: [
            {
              icon: 'fa-solid fa-star',
              title: 'Rhea Kapoor',
              description: 'Clear acceptance criteria, live preview during development, and a smooth launch on our domain.',
              imageUrl: 'https://images.unsplash.com/photo-1544723795-3fb6469f5b39?auto=format&fit=crop&w=300&q=80',
              meta: 'BrightOps Retail',
              rating: 5,
            },
            {
              icon: 'fa-solid fa-star',
              title: 'Daniel Brooks',
              description: 'Professional delivery from requirement submission to final deployment.',
              imageUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80',
              meta: 'Northstar Advisory',
              rating: 5,
            },
          ],
          faqs: [],
          gallery: [],
          slides: [],
        };
      case 'contact':
        return {
          title: 'Tell Us About Your Website Idea',
          subtitle: 'CONTACT US',
          description: 'Share your goals and our team will guide you through requirements, preview, and launch.',
          imageUrl: '',
          buttonText: 'Send Message',
          buttonLink: '',
          backgroundColor: '#F3F7FF',
          textColor: '#102A56',
          isDarkSection: false,
          cards: [
            { icon: 'fa-solid fa-globe', title: 'Website', description: 'https://dysi.web.app' },
            { icon: 'fa-solid fa-envelope', title: 'Email', description: 'support@dysi.web.app' },
            { icon: 'fa-solid fa-location-dot', title: 'Availability', description: 'Online Worldwide' },
          ],
          faqs: [],
          gallery: [],
          slides: [],
        };
      case 'faq':
        return {
          title: 'Frequently Asked Questions',
          subtitle: 'FAQ',
          description: 'Quick answers about our process, preview links, and custom domain launch.',
          imageUrl: '',
          buttonText: '',
          buttonLink: '',
          backgroundColor: '#FFFFFF',
          textColor: '#102A56',
          isDarkSection: false,
          cards: [],
          faqs: [
            {
              question: 'How do I submit my website requirements?',
              answer: 'Sign in with Google to access your Dysi profile and submit your project requirements.',
            },
            {
              question: 'Can I preview my website before final launch?',
              answer: 'Yes. We provide a live preview URL under dysi.web.app before connecting your custom domain.',
            },
          ],
          gallery: [],
          slides: [],
        };
      case 'gallery':
        return {
          title: 'Portfolio & Website Previews',
          subtitle: 'GALLERY',
          description: 'Highlights of responsive websites and applications built through Dysi.',
          imageUrl: '',
          buttonText: '',
          buttonLink: '',
          backgroundColor: '#FFFFFF',
          textColor: '#102A56',
          isDarkSection: false,
          cards: [],
          faqs: [],
          gallery: [
            'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
          ],
          slides: [],
        };
      default:
        return {
          title: 'New Feature Section',
          subtitle: 'HIGHLIGHTS',
          description: 'Describe the key benefits or capabilities featured in this section.',
          imageUrl: '',
          buttonText: '',
          buttonLink: '',
          backgroundColor: '#F3F7FF',
          textColor: '#102A56',
          isDarkSection: false,
          cards: [
            { icon: 'fa-solid fa-list-check', title: 'Requirement-Based', description: 'Tailored to your business goals.' },
            { icon: 'fa-solid fa-display', title: 'Live Preview', description: 'Review progress anytime.' },
            { icon: 'fa-solid fa-globe', title: 'Custom Domain', description: 'Launch on your preferred domain.' },
          ],
          faqs: [],
          gallery: [],
          slides: [],
        };
    }
  }

  async saveSection(): Promise<void> {
    const section = this.buildSectionFromForm(true);
    if (!section) {
      return;
    }
    const isNewSection = !section.id || !/^\d+$/.test(section.id);
    await this.runTask(async () => {
      await this.websiteData.upsertSection(section);
      if (isNewSection) {
        await this.ensureMenuForSection(section);
      }
    }, isNewSection ? 'Section and menu saved.' : 'Section saved.');
  }

  private async ensureMenuForSection(section: WebsiteSection): Promise<void> {
    const sectionKey = (section.sectionId || '').trim();
    if (!sectionKey) {
      return;
    }

    const existingMenus = await firstValueFrom(this.menus$);
    const normalizedKey = sectionKey.toLowerCase();
    const alreadyExists = existingMenus.some(
      (m) =>
        (m.sectionId || '').trim().toLowerCase() === normalizedKey ||
        (m.routeKey || '').trim().toLowerCase() === normalizedKey,
    );
    if (alreadyExists) {
      return;
    }

    const maxOrder = existingMenus.reduce((max, m) => Math.max(max, Number(m.order) || 0), 0);
    const rawTitle = (section.title || '').trim();
    const rawSubtitle = (section.subtitle || '').trim();
    const menuTitle =
      rawTitle && rawTitle.length <= 35
        ? rawTitle
        : rawSubtitle && rawSubtitle.length <= 35
          ? rawSubtitle
          : rawTitle || sectionKey;

    await this.websiteData.upsertMenu({
      title: menuTitle,
      routeKey: normalizedKey,
      sectionId: sectionKey,
      order: maxOrder + 1,
      isVisible: section.isVisible !== false,
    });
  }

  async deleteSection(section: WebsiteSection): Promise<void> {
    if (section.id) {
      await this.runTask(() => this.websiteData.deleteSection(section.id!), 'Section deleted.');
    }
  }

  async uploadImage(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    this.selectedImageFileName.set(file.name);
    this.uploadStatus.set('Uploading image...');
    try {
      const url = await this.websiteData.uploadImage(file);
      this.sectionForm.patchValue({ imageUrl: url });
      this.uploadStatus.set('Image uploaded and attached.');
    } catch (error) {
      this.uploadStatus.set('Image upload failed. Check Firebase Storage rules.');
      console.error(error);
    }
  }

  async uploadLogoImage(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    this.selectedLogoFileName.set(file.name);
    this.uploadStatus.set('Uploading logo...');
    try {
      const url = await this.websiteData.uploadImage(file);
      this.headerForm.patchValue({ logoUrl: url });
      this.uploadStatus.set('Logo uploaded and attached.');
    } catch (error) {
      this.uploadStatus.set('Logo upload failed. Check Firebase Storage rules.');
      console.error(error);
    }
  }

  getUserInitial(user: { displayName?: string | null; email?: string | null } | null): string {
    const label = (user?.displayName || user?.email || 'A').trim();
    return label.charAt(0).toUpperCase();
  }

  getSectionKey(section: WebsiteSection): string {
    return section.id || section.sectionId;
  }

  getSectionThumbnail(section: WebsiteSection): string {
    return section.imageUrl || section.slides?.[0]?.imageUrl || '';
  }

  async copySectionId(): Promise<void> {
    const value = this.sectionForm.controls.id.value || this.sectionForm.controls.sectionId.value;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      this.copiedId.set(true);
      setTimeout(() => this.copiedId.set(false), 1800);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  }

  applyDescriptionFormat(action: 'bold' | 'italic' | 'bullet' | 'clear'): void {
    const current = this.sectionForm.controls.description.value || '';
    if (action === 'clear') {
      this.sectionForm.controls.description.setValue('');
      return;
    }
    if (action === 'bold') {
      this.sectionForm.controls.description.setValue(`${current}${current ? ' ' : ''}**bold text**`);
    } else if (action === 'italic') {
      this.sectionForm.controls.description.setValue(`${current}${current ? ' ' : ''}_italic text_`);
    } else if (action === 'bullet') {
      this.sectionForm.controls.description.setValue(`${current}${current ? '\n' : ''}• `);
    }
  }

  viewLiveSite(): void {
    if (this.tenantSlug) {
      void this.router.navigate(['/', this.tenantSlug]);
    } else {
      void this.router.navigate(['/official']);
    }
  }

  viewOfficialSite(): void {
    void this.router.navigate(['/official']);
  }

  onSectionDragStart(event: DragEvent, section: WebsiteSection): void {
    const key = this.getSectionKey(section);
    this.draggedSectionKey.set(key);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', key);
    }
  }

  onSectionDragOver(event: DragEvent, section: WebsiteSection): void {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    const key = this.getSectionKey(section);
    if (this.draggedSectionKey() !== key) {
      this.dragOverSectionKey.set(key);
    }
  }

  onSectionDragLeave(section: WebsiteSection): void {
    if (this.dragOverSectionKey() === this.getSectionKey(section)) {
      this.dragOverSectionKey.set(null);
    }
  }

  async onSectionDrop(event: DragEvent, targetSection: WebsiteSection, sections: WebsiteSection[]): Promise<void> {
    event.preventDefault();
    const draggedKey = this.draggedSectionKey();
    const targetKey = this.getSectionKey(targetSection);
    this.draggedSectionKey.set(null);
    this.dragOverSectionKey.set(null);

    if (!draggedKey || draggedKey === targetKey) {
      return;
    }

    const ordered = [...sections].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const fromIdx = ordered.findIndex((s) => this.getSectionKey(s) === draggedKey);
    const toIdx = ordered.findIndex((s) => this.getSectionKey(s) === targetKey);
    if (fromIdx === -1 || toIdx === -1) {
      return;
    }

    const [moved] = ordered.splice(fromIdx, 1);
    ordered.splice(toIdx, 0, moved);

    await this.runTask(async () => {
      await Promise.all(
        ordered.map((sec, idx) => {
          const newOrder = idx + 1;
          if (sec.order !== newOrder) {
            return this.websiteData.upsertSection({ ...sec, order: newOrder });
          }
          return Promise.resolve();
        }),
      );
    }, 'Section order updated.');
  }

  onSectionDragEnd(): void {
    this.draggedSectionKey.set(null);
    this.dragOverSectionKey.set(null);
  }

  openAddSlide(): void {
    this.editingSlideIndex.set(null);
    this.slideForm.reset({
      imageUrl: '',
      title: '',
      subtitle: '',
      description: '',
      buttonText: '',
      buttonLink: '',
      textPosition: 'left',
    });
    this.uploadSlideStatus.set('');
    this.isSlideDialogOpen.set(true);
  }

  editSlide(slide: HeroSlide, index: number): void {
    this.editingSlideIndex.set(index);
    this.slideForm.setValue({
      imageUrl: slide.imageUrl || '',
      title: slide.title || '',
      subtitle: slide.subtitle || '',
      description: slide.description || '',
      buttonText: slide.buttonText || '',
      buttonLink: slide.buttonLink || '',
      textPosition: slide.textPosition || 'left',
    });
    this.uploadSlideStatus.set('');
    this.isSlideDialogOpen.set(true);
  }

  saveSlide(): void {
    if (this.slideForm.invalid) {
      return;
    }
    const val = this.slideForm.getRawValue();
    const slides = [...this.editorSlides()];
    const index = this.editingSlideIndex();

    if (index !== null) {
      // Edit existing
      slides[index] = { ...slides[index], ...val };
    } else {
      // Add new
      slides.push({
        id: crypto.randomUUID(),
        ...val,
      });
    }

    this.editorSlides.set(slides);
    this.isSlideDialogOpen.set(false);
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  deleteSlide(index: number): void {
    const slides = [...this.editorSlides()];
    slides.splice(index, 1);
    this.editorSlides.set(slides);
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  private syncCardsToForm(cards: ContentCard[]): void {
    this.editorCards.set(cards);
    this.sectionForm.patchValue({ cardsJson: JSON.stringify(cards, null, 2) }, { emitEvent: false });
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  addCard(): void {
    const cards = [
      ...this.editorCards(),
      {
        icon: 'fa-solid fa-star',
        title: '',
        subtitle: '',
        description: '',
        imageUrl: '',
        link: '',
      },
    ];
    this.syncCardsToForm(cards);
  }

  updateCard(index: number, field: keyof ContentCard, value: string): void {
    const cards = this.editorCards().map((card, i) =>
      i === index ? { ...card, [field]: value } : card,
    );
    this.syncCardsToForm(cards);
  }

  removeCard(index: number): void {
    const cards = this.editorCards().filter((_, i) => i !== index);
    this.syncCardsToForm(cards);
  }

  async uploadCardImage(index: number, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.cardUploadIndex.set(index);
    this.uploadStatus.set('Uploading card image...');
    try {
      const url = await this.websiteData.uploadImage(file);
      this.updateCard(index, 'imageUrl', url);
      this.uploadStatus.set('Card image uploaded.');
    } catch (error) {
      this.uploadStatus.set('Card image upload failed.');
      console.error(error);
    } finally {
      this.cardUploadIndex.set(null);
      input.value = '';
    }
  }

  private syncFaqsToForm(faqs: FaqItem[]): void {
    this.editorFaqs.set(faqs);
    this.sectionForm.patchValue({ faqsJson: JSON.stringify(faqs, null, 2) }, { emitEvent: false });
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  addFaq(): void {
    const faqs = [...this.editorFaqs(), { question: '', answer: '' }];
    this.syncFaqsToForm(faqs);
  }

  updateFaq(index: number, field: keyof FaqItem, value: string): void {
    const faqs = this.editorFaqs().map((faq, i) =>
      i === index ? { ...faq, [field]: value } : faq,
    );
    this.syncFaqsToForm(faqs);
  }

  removeFaq(index: number): void {
    const faqs = this.editorFaqs().filter((_, i) => i !== index);
    this.syncFaqsToForm(faqs);
  }

  private syncGalleryToForm(gallery: string[]): void {
    this.editorGallery.set(gallery);
    this.sectionForm.patchValue({ galleryJson: JSON.stringify(gallery, null, 2) }, { emitEvent: false });
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  addGalleryImage(): void {
    const gallery = [...this.editorGallery(), ''];
    this.syncGalleryToForm(gallery);
  }

  updateGalleryImage(index: number, value: string): void {
    const gallery = this.editorGallery().map((url, i) => (i === index ? value : url));
    this.syncGalleryToForm(gallery);
  }

  removeGalleryImage(index: number): void {
    const gallery = this.editorGallery().filter((_, i) => i !== index);
    this.syncGalleryToForm(gallery);
  }

  async uploadGalleryImage(index: number, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.galleryUploadIndex.set(index);
    this.uploadStatus.set('Uploading gallery image...');
    try {
      const url = await this.websiteData.uploadImage(file);
      this.updateGalleryImage(index, url);
      this.uploadStatus.set('Gallery image uploaded.');
    } catch (error) {
      this.uploadStatus.set('Gallery image upload failed.');
      console.error(error);
    } finally {
      this.galleryUploadIndex.set(null);
      input.value = '';
    }
  }

  moveSlide(index: number, direction: 'up' | 'down'): void {
    const slides = [...this.editorSlides()];
    if (direction === 'up' && index > 0) {
      const temp = slides[index];
      slides[index] = slides[index - 1];
      slides[index - 1] = temp;
    } else if (direction === 'down' && index < slides.length - 1) {
      const temp = slides[index];
      slides[index] = slides[index + 1];
      slides[index + 1] = temp;
    }
    this.editorSlides.set(slides);
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  private createDefaultContactConfig(): ContactSectionConfig {
    return {
      viewStyle: 'split',
      showMap: true,
      mapTitle: 'Our Location',
      mapAddress: 'Chennai, Tamil Nadu, India',
      mapEmbedUrl: '',
      fields: [
        { id: 'name', label: 'Name', type: 'text', placeholder: 'Your name', required: true, readonly: false },
        { id: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', required: true, readonly: false },
        { id: 'message', label: 'Message', type: 'textarea', placeholder: 'Tell us about your project', required: true, readonly: false },
      ],
    };
  }

  private cloneContactConfig(config?: ContactSectionConfig): ContactSectionConfig {
    if (!config) {
      return this.createDefaultContactConfig();
    }
    return {
      viewStyle: config.viewStyle || 'split',
      showMap: config.showMap !== false,
      mapTitle: config.mapTitle || 'Our Location',
      mapAddress: config.mapAddress || '',
      mapEmbedUrl: config.mapEmbedUrl || '',
      fields: (config.fields ?? []).length
        ? config.fields.map((f) => ({ ...f }))
        : this.createDefaultContactConfig().fields,
    };
  }

  updateContactConfigField<K extends keyof ContactSectionConfig>(
    key: K,
    value: ContactSectionConfig[K],
  ): void {
    this.editorContactConfig.set({
      ...this.editorContactConfig(),
      [key]: value,
    });
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  addContactFormField(readonly = false): void {
    const current = this.editorContactConfig();
    const index = current.fields.length + 1;
    const newField: ContactFormField = {
      id: `field-${Date.now()}-${index}`,
      label: readonly ? `Info Field ${index}` : `Field ${index}`,
      type: readonly ? 'readonly' : 'text',
      placeholder: readonly ? '' : 'Enter value...',
      defaultValue: readonly ? 'Read-only details' : '',
      required: false,
      readonly,
      options: '',
    };
    this.editorContactConfig.set({
      ...current,
      fields: [...current.fields, newField],
    });
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  updateContactFormField(
    index: number,
    key: keyof ContactFormField,
    value: string | boolean,
  ): void {
    const current = this.editorContactConfig();
    const fields = current.fields.map((field, i) => {
      if (i !== index) return field;
      const updated = { ...field, [key]: value };
      if (key === 'type' && value === 'readonly') {
        updated.readonly = true;
        updated.required = false;
      } else if (key === 'readonly' && value === true) {
        updated.required = false;
      }
      return updated;
    });
    this.editorContactConfig.set({ ...current, fields });
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  moveContactFormField(index: number, direction: 'up' | 'down'): void {
    const current = this.editorContactConfig();
    const fields = [...current.fields];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= fields.length) return;
    [fields[index], fields[targetIndex]] = [fields[targetIndex], fields[index]];
    this.editorContactConfig.set({ ...current, fields });
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  removeContactFormField(index: number): void {
    const current = this.editorContactConfig();
    const fields = current.fields.filter((_, i) => i !== index);
    this.editorContactConfig.set({ ...current, fields });
    this.previewSection.set(this.buildSectionFromForm(false));
  }

  async uploadSlideImage(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploadSlideStatus.set('Uploading slide image...');
    try {
      const url = await this.websiteData.uploadImage(file);
      this.slideForm.patchValue({ imageUrl: url });
      this.uploadSlideStatus.set('Image uploaded successfully.');
    } catch (error) {
      this.uploadSlideStatus.set('Image upload failed.');
      console.error(error);
    }
  }

  async saveTheme(): Promise<void> {
    await this.runTask(
      () => this.websiteData.saveThemeSettings({ id: 'global', ...this.themeForm.getRawValue() }),
      'Theme saved.',
    );
  }

  async saveFooter(): Promise<void> {
    const value = this.footerForm.getRawValue();
    const settings: FooterSettings = {
      id: 'global',
      description: value.description,
      importantLinks: this.parseJson(
        value.importantLinksJson,
        defaultFooterSettings.importantLinks,
      ),
      socialLinks: this.parseJson(value.socialLinksJson, defaultFooterSettings.socialLinks),
      copyright: value.copyright,
    };
    await this.runTask(() => this.websiteData.saveFooterSettings(settings), 'Footer saved.');
  }

  async saveHeader(): Promise<void> {
    const value = this.headerForm.getRawValue();
    const existingHeader = await firstValueFrom(this.websiteData.headerSettings$);
    const settings: HeaderSettings = {
      id: 'global',
      logoUrl: value.logoUrl,
      websiteName: value.websiteName,
      logoAlt: value.logoAlt,
      logoWidth: value.logoWidth,
      logoHeight: value.logoHeight,
      headerWidth: value.headerMenuOption === 'full-width' ? '100%' : value.headerWidth || 'fit-content',
      headerMenuOption: value.headerMenuOption,
      menuDropdowns: existingHeader.menuDropdowns,
      menuRoutes: existingHeader.menuRoutes,
      customPages: existingHeader.customPages,
    };
    await this.runTask(
      () => this.websiteData.saveHeaderSettings(settings),
      'Header settings saved.',
    );
  }

  // ── Custom HTML / CSS / JS Pages ──

  normalizePageSlug(raw: string): string {
    return (raw || '')
      .trim()
      .toLowerCase()
      .replace(/^\/+/, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  getPageRoutePath(slug?: string): string {
    const clean = this.normalizePageSlug(slug || this.pageForm.getRawValue().routeSlug);
    const prefix = this.tenantSlug ? `/${this.tenantSlug}` : '/official';
    return clean ? `${prefix}/${clean}` : prefix;
  }

  getActiveCodeLineNumbers(): number[] {
    const tab = this.activeCodeTab();
    const val = this.pageForm.getRawValue();
    const content = tab === 'html' ? val.html : tab === 'css' ? val.css : val.js;
    const count = Math.max(15, (content || '').split('\n').length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }

  updateLivePagePreview(): void {
    const val = this.pageForm.getRawValue();
    const doc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; }
    ${val.css || ''}
  </style>
</head>
<body>
  ${val.html || ''}
  <script>
    try {
      ${val.js || ''}
    } catch (err) {
      console.error('Preview script error:', err);
    }
  <\/script>
</body>
</html>`;
    this.livePagePreviewDoc.set(this.sanitizer.bypassSecurityTrustHtml(doc));
  }

  addNewPage(): void {
    const existing = this.customPages();
    let idx = existing.length + 1;
    let routeSlug = `custom-page-${idx}`;
    const existingSlugs = new Set(existing.map((p) => p.routeSlug.toLowerCase()));
    while (existingSlugs.has(routeSlug)) {
      idx++;
      routeSlug = `custom-page-${idx}`;
    }

    this.pageForm.patchValue({
      id: '',
      name: `Custom Page ${idx}`,
      routeSlug,
      html: `<section style="padding: 48px 24px; max-width: 900px; margin: 0 auto;">\n  <h1>Custom Page ${idx}</h1>\n  <p>Edit HTML, CSS, and JavaScript to customize this page.</p>\n</section>`,
      css: `body {\n  background: #f8fafc;\n  color: #0f172a;\n}`,
      js: `console.log('Custom Page ${idx} loaded');`,
    });
    this.activeCodeTab.set('html');
    this.updateLivePagePreview();
  }

  editPage(page: CustomPageItem): void {
    this.pageForm.patchValue({
      id: page.id,
      name: page.name,
      routeSlug: page.routeSlug,
      html: page.html || '',
      css: page.css || '',
      js: page.js || '',
    });
    this.activeTab.set('pages');
    this.updateLivePagePreview();
  }

  async savePage(): Promise<void> {
    if (this.pageForm.invalid) {
      this.showToast('Page Name and Routing Name are required.', 'error');
      return;
    }

    const val = this.pageForm.getRawValue();
    const cleanSlug = this.normalizePageSlug(val.routeSlug);
    if (!cleanSlug) {
      this.showToast('Please enter a valid routing name (letters, numbers, hyphens).', 'error');
      return;
    }

    const existing = [...this.customPages()];
    const duplicate = existing.find(
      (p) => p.routeSlug.toLowerCase() === cleanSlug && p.id !== val.id,
    );
    if (duplicate) {
      this.showToast(`Routing name "${cleanSlug}" is already used by "${duplicate.name}".`, 'error');
      return;
    }

    const pageId = val.id && /^\d+$/.test(val.id) ? val.id : '';
    const nextItem: CustomPageItem = {
      id: pageId,
      name: val.name.trim(),
      routeSlug: cleanSlug,
      html: val.html || '',
      css: val.css || '',
      js: val.js || '',
      isPublished: true,
    };

    await this.runTask(async () => {
      const saved = await this.websiteData.upsertCustomPage(nextItem);
      this.pageForm.patchValue({ id: saved.id, routeSlug: saved.routeSlug }, { emitEvent: false });
    }, `Page "${nextItem.name}" saved at ${this.getPageRoutePath(cleanSlug)}.`);
  }

  async deletePage(page: CustomPageItem): Promise<void> {
    if (this.pageForm.getRawValue().id === page.id) {
      this.addNewPage();
    }
    await this.runTask(
      () => this.websiteData.deleteCustomPage(page.id),
      `Page "${page.name}" deleted.`,
    );
  }

  copyPageRoute(routeSlug?: string): void {
    const path = this.getPageRoutePath(routeSlug);
    void navigator.clipboard.writeText(path);
    this.pageRouteCopied.set(true);
    setTimeout(() => this.pageRouteCopied.set(false), 1800);
  }

  async exportSettings(): Promise<void> {
    this.excelStatus.set('Preparing settings export...');
    try {
      const menus = await firstValueFrom(this.menus$);
      const sections = await firstValueFrom(this.sections$);
      const themeList = await firstValueFrom(this.websiteData.themeSettingsDocs$);
      const theme = themeList[0] ?? defaultThemeSettings;

      const footerList = await firstValueFrom(this.websiteData.footerSettingsDocs$);
      const footer = footerList[0] ?? defaultFooterSettings;

      const headerList = await firstValueFrom(this.websiteData.headerSettingsDocs$);
      const header = headerList[0] ?? defaultHeaderSettings;

      const workbook = XLSX.utils.book_new();
      const menuRows = menus.map((menu: MenuItem) => ({
        id: menu.id,
        title: menu.title,
        routeKey: menu.routeKey,
        order: menu.order,
        isVisible: menu.isVisible,
        sectionId: menu.sectionId,
      }));
      const sectionRows = sections.map((section: any) => ({
        id: section.id,
        sectionId: section.sectionId,
        title: section.title,
        subtitle: section.subtitle,
        description: section.description,
        imageUrl: section.imageUrl,
        buttonText: section.buttonText,
        buttonLink: section.buttonLink,
        backgroundColor: section.backgroundColor,
        textColor: section.textColor,
        fontFamily: section.fontFamily,
        fontSize: section.fontSize,
        layoutType: section.layoutType,
        isDarkSection: section.isDarkSection,
        isVisible: section.isVisible,
        order: section.order,
        bgTransparency: section.bgTransparency !== undefined ? section.bgTransparency : 22,
        slides: JSON.stringify(section.slides ?? []),
        cards: JSON.stringify(section.cards ?? []),
        faqs: JSON.stringify(section.faqs ?? []),
        gallery: JSON.stringify(section.gallery ?? []),
      }));
      const themeRows = [theme];
      const footerRows = [
        {
          description: footer.description,
          importantLinks: JSON.stringify(footer.importantLinks),
          socialLinks: JSON.stringify(footer.socialLinks),
          copyright: footer.copyright,
        },
      ];
      const headerRows = [
        {
          logoUrl: header.logoUrl,
          websiteName: header.websiteName,
          logoAlt: header.logoAlt,
          logoWidth: header.logoWidth,
          logoHeight: header.logoHeight,
          headerWidth: header.headerWidth,
          headerMenuOption: header.headerMenuOption || 'no-full-width',
        },
      ];

      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(menuRows), 'Menus');
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(sectionRows), 'Sections');
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(themeRows), 'Theme');
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(footerRows), 'Footer');
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(headerRows), 'Header');

      const excelBuffer = XLSX.write(workbook, {
        bookType: 'xlsx',
        type: 'array',
      });
      this.downloadBlob(excelBuffer, 'website-settings.xlsx');
      this.excelStatus.set('Settings exported successfully.');
    } catch (error) {
      console.error(error);
      this.excelStatus.set('Export failed. Check the file format and try again.');
    }
  }

  async importSettings(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    this.excelStatus.set('Importing settings from Excel...');
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const requiredSheets = ['Menus', 'Sections', 'Theme', 'Footer', 'Header'];
      const missingSheets = requiredSheets.filter((sheet) => !workbook.SheetNames.includes(sheet));
      if (missingSheets.length) {
        throw new Error(`Missing sheets: ${missingSheets.join(', ')}`);
      }

      const menuRows = XLSX.utils.sheet_to_json<MenuItem>(workbook.Sheets['Menus'], {
        defval: '',
      });
      const sectionRows = XLSX.utils.sheet_to_json<Partial<WebsiteSection>>(
        workbook.Sheets['Sections'],
        { defval: '' },
      );
      const themeRows = XLSX.utils.sheet_to_json<ThemeSettings>(workbook.Sheets['Theme'], {
        defval: '',
      });
      const footerRows = XLSX.utils.sheet_to_json<FooterSettings>(workbook.Sheets['Footer'], {
        defval: '',
      });
      const headerRows = XLSX.utils.sheet_to_json<HeaderSettings>(workbook.Sheets['Header'], {
        defval: '',
      });

      if (!themeRows.length || !footerRows.length || !headerRows.length) {
        throw new Error('Theme, Footer, and Header sheets must each contain one row.');
      }

      const normalizeMenu = (menu: MenuItem): MenuItem => ({
        id: menu.id || crypto.randomUUID(),
        title: menu.title || '',
        routeKey: menu.routeKey || '',
        order: Number(menu.order) || 1,
        isVisible: this.parseBoolean(menu.isVisible, true),
        sectionId: menu.sectionId || '',
      });

      const normalizeSection = (section: Partial<WebsiteSection>): WebsiteSection => ({
        id: section.id || section.sectionId || crypto.randomUUID(),
        sectionId: section.sectionId || '',
        title: section.title || '',
        subtitle: section.subtitle || '',
        description: section.description || '',
        imageUrl: section.imageUrl || '',
        buttonText: section.buttonText || '',
        buttonLink: section.buttonLink || '',
        backgroundColor: section.backgroundColor || '',
        textColor: section.textColor || '',
        fontFamily: section.fontFamily || 'Inter',
        fontSize: section.fontSize || '16px',
        layoutType: section.layoutType || 'default',
        isDarkSection: this.parseBoolean(section.isDarkSection, false),
        isVisible: this.parseBoolean(section.isVisible, true),
        order: Number(section.order) || 1,
        bgTransparency: section.bgTransparency !== undefined ? Number(section.bgTransparency) : 22,
        slides: this.parseExcelJson(section.slides, []),
        cards: this.parseExcelJson(section.cards, []),
        faqs: this.parseExcelJson(section.faqs, []),
        gallery: this.parseExcelJson(section.gallery, []),
      });

      const normalizeTheme = (themeData: Partial<ThemeSettings>): ThemeSettings => ({
        id: 'global',
        primaryColor: themeData.primaryColor || defaultThemeSettings.primaryColor,
        secondaryColor: themeData.secondaryColor || defaultThemeSettings.secondaryColor,
        backgroundColor: themeData.backgroundColor || defaultThemeSettings.backgroundColor,
        textColor: themeData.textColor || defaultThemeSettings.textColor,
        buttonColor: themeData.buttonColor || defaultThemeSettings.buttonColor,
        fontFamily: themeData.fontFamily || defaultThemeSettings.fontFamily,
        fontSize: themeData.fontSize || defaultThemeSettings.fontSize,
        fontWeight: themeData.fontWeight || defaultThemeSettings.fontWeight,
        letterSpacing: themeData.letterSpacing || defaultThemeSettings.letterSpacing,
        lineHeight: themeData.lineHeight || defaultThemeSettings.lineHeight,
        sectionSpacing: themeData.sectionSpacing || defaultThemeSettings.sectionSpacing,
        borderRadius: themeData.borderRadius || defaultThemeSettings.borderRadius,
        cardShadow: themeData.cardShadow || defaultThemeSettings.cardShadow,
        containerWidth: themeData.containerWidth || defaultThemeSettings.containerWidth,
        showTopNavMenu: this.parseBoolean(
          themeData.showTopNavMenu,
          defaultThemeSettings.showTopNavMenu,
        ),
        showHeader: this.parseBoolean(themeData.showHeader, defaultThemeSettings.showHeader),
        themeMode: themeData.themeMode || defaultThemeSettings.themeMode,
      });

      const normalizeFooter = (footerData: Partial<FooterSettings>): FooterSettings => ({
        id: 'global',
        description: footerData.description || defaultFooterSettings.description,
        importantLinks: this.parseExcelJson(
          footerData.importantLinks,
          defaultFooterSettings.importantLinks,
        ),
        socialLinks: this.parseExcelJson(footerData.socialLinks, defaultFooterSettings.socialLinks),
        copyright: footerData.copyright || defaultFooterSettings.copyright,
      });

      const normalizeHeader = (headerData: Partial<HeaderSettings>): HeaderSettings => ({
        id: 'global',
        logoUrl: headerData.logoUrl || '',
        websiteName: headerData.websiteName || defaultHeaderSettings.websiteName,
        logoAlt: headerData.logoAlt || '',
        logoWidth: headerData.logoWidth || '32px',
        logoHeight: headerData.logoHeight || '32px',
        headerWidth: headerData.headerWidth || 'fit-content',
        headerMenuOption:
          headerData.headerMenuOption === 'full-width' ||
          headerData.headerMenuOption === 'no-full-width' ||
          headerData.headerMenuOption === 'no-header'
            ? headerData.headerMenuOption
            : headerData.headerWidth === '100%'
              ? 'full-width'
              : 'no-full-width',
      });

      await Promise.all([
        ...menuRows.map((menu: any) => this.websiteData.upsertMenu(normalizeMenu(menu))),
        ...sectionRows.map((section: any) =>
          this.websiteData.upsertSection(normalizeSection(section)),
        ),
      ]);
      await this.websiteData.saveThemeSettings(normalizeTheme(themeRows[0]));
      await this.websiteData.saveFooterSettings(normalizeFooter(footerRows[0]));
      await this.websiteData.saveHeaderSettings(normalizeHeader(headerRows[0]));
      this.excelStatus.set('Settings imported successfully.');
    } catch (error) {
      console.error(error);
      this.excelStatus.set('Import failed. Ensure the Excel file contains valid settings sheets.');
    } finally {
      const inputElem = event.target as HTMLInputElement;
      if (inputElem) {
        inputElem.value = '';
      }
    }
  }

  private downloadBlob(data: ArrayBuffer, filename: string): void {
    const blob = new Blob([data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private parseBoolean(value: unknown, fallback: boolean): boolean {
    if (typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'string') {
      return ['true', '1', 'yes'].includes(value.trim().toLowerCase());
    }
    return fallback;
  }

  private parseExcelJson<T>(value: unknown, fallback: T): T {
    if (Array.isArray(value) || typeof value === 'object') {
      return value as T;
    }
    if (typeof value === 'string' && value.trim()) {
      try {
        return JSON.parse(value) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }

  async seedDefaults(): Promise<void> {
    await this.runTask(
      () => this.websiteData.seedDefaultWebsite(),
      'Default menus, sections, theme, and footer saved.',
    );
  }

  private buildSectionFromForm(showErrors: boolean): WebsiteSection | null {
    const value = this.sectionForm.getRawValue();
    const cards = this.editorCards();
    const faqs = this.editorFaqs();
    const gallery = this.editorGallery().filter((url) => !!url && url.trim().length > 0);

    if (showErrors && (!Array.isArray(cards) || !Array.isArray(faqs) || !Array.isArray(gallery))) {
      this.status.set('Cards, FAQ, and Gallery fields must contain valid JSON arrays.');
      return null;
    }

    return {
      id: value.id || value.sectionId,
      sectionId: value.sectionId,
      title: value.title,
      subtitle: value.subtitle,
      description: value.description,
      imageUrl: value.imageUrl,
      buttonText: value.buttonText,
      buttonLink: value.buttonLink,
      backgroundColor: value.backgroundColor,
      textColor: value.textColor,
      fontFamily: value.fontFamily,
      fontSize: value.fontSize,
      layoutType: value.layoutType,
      isDarkSection: value.isDarkSection,
      isVisible: value.isVisible,
      order: value.order,
      bgTransparency: Number(value.bgTransparency) !== undefined ? Number(value.bgTransparency) : 22,
      slides: this.editorSlides(),
      contactConfig: value.layoutType === 'contact' ? this.editorContactConfig() : undefined,
      cards,
      faqs,
      gallery,
    };
  }

  private parseJson<T>(value: string, fallback: T): T {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }

  openHistoryTab(): void {
    this.activeTab.set('history');
    void this.loadContentHistory();
  }

  async loadContentHistory(): Promise<void> {
    this.isHistoryLoading.set(true);
    try {
      const items = await firstValueFrom(this.websiteData.getContentHistory());
      this.contentHistory.set(items);
    } finally {
      this.isHistoryLoading.set(false);
    }
  }

  requestApplyTemplate(template: WebsiteTemplateDefinition): void {
    this.pendingHistoryItem.set(null);
    this.pendingTemplate.set(template);
    this.isContentWarningOpen.set(true);
  }

  requestRestoreHistory(item: { id: number; label: string; templateName?: string | null }): void {
    this.pendingTemplate.set(null);
    this.pendingHistoryItem.set(item);
    this.isContentWarningOpen.set(true);
  }

  cancelContentReplacement(): void {
    this.isContentWarningOpen.set(false);
    this.pendingTemplate.set(null);
    this.pendingHistoryItem.set(null);
  }

  async confirmContentReplacement(backupCurrent: boolean): Promise<void> {
    const template = this.pendingTemplate();
    const historyItem = this.pendingHistoryItem();
    if (!template && !historyItem) return;

    this.isApplyingContent.set(true);
    try {
      if (template) {
        await this.websiteData.applyTemplateSnapshot({
          backupCurrent,
          backupLabel: `Backup before applying ${template.name}`,
          templateName: template.name,
          menus: template.menus,
          sections: template.sections,
          theme: template.theme,
          header: template.header,
          footer: template.footer,
          agentConfigJson: buildTemplateAgentConfigJson(template),
        });
        this.agentConfigService.refresh();
        this.showToast(
          backupCurrent
            ? `Existing content backed up and "${template.name}" applied.`
            : `"${template.name}" applied successfully.`,
          'success',
        );
      } else if (historyItem) {
        await this.websiteData.restoreContentHistory(
          historyItem.id,
          backupCurrent,
          `Backup before restoring "${historyItem.label}"`,
        );
        this.agentConfigService.refresh();
        this.showToast(
          backupCurrent
            ? `Previous content backed up and "${historyItem.label}" restored.`
            : `"${historyItem.label}" restored successfully.`,
          'success',
        );
      }
      this.cancelContentReplacement();
      await this.loadContentHistory();
    } catch (error) {
      console.error('Failed to apply/restore content:', error);
      this.showToast('Failed to update content. Please try again.', 'error');
    } finally {
      this.isApplyingContent.set(false);
    }
  }

  async deleteHistorySnapshot(id: number, event: Event): Promise<void> {
    event.stopPropagation();
    try {
      await this.websiteData.deleteContentHistory(id);
      this.showToast('History backup deleted.', 'success');
      await this.loadContentHistory();
    } catch (error) {
      console.error(error);
      this.showToast('Could not delete history backup.', 'error');
    }
  }

  showToast(message: string, type: 'success' | 'error' = 'success'): void {
    this.toastMessage.set(message);
    this.toastType.set(type);
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.toastMessage.set('');
      this.toastTimer = null;
    }, 3500);
  }

  dismissToast(): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toastMessage.set('');
  }

  private async runTask(action: () => Promise<unknown>, success: string): Promise<void> {
    this.status.set('Saving...');
    try {
      await action();
      this.status.set(success);
      this.showToast(success, 'success');
    } catch (error) {
      const errMsg = 'Something went wrong. Please check your connection and form values.';
      this.status.set(errMsg);
      this.showToast(errMsg, 'error');
      console.error(error);
    }
  }
}
