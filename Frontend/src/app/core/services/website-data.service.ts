import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  deleteDoc,
  doc,
  docData,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from '@angular/fire/firestore';
import { Storage, getDownloadURL, ref, uploadBytes } from '@angular/fire/storage';
import { Observable, BehaviorSubject, catchError, combineLatest, firstValueFrom, map, of, shareReplay, startWith, switchMap } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  ContactSectionConfig,
  CustomPageItem,
  FooterSettings,
  HeaderSettings,
  HeroSlide,
  MenuDropdownItem,
  MenuItem,
  ThemeSettings,
  WebsiteSection,
} from '../models/website.models';
import { UserProfile, SiteConfig } from '../models/tenant.models';
import { AuthUser } from '../models/auth.models';
import { AuthService } from './auth.service';
import { TenantResolverService } from './tenant-resolver.service';

@Injectable({ providedIn: 'root' })
export class WebsiteDataService {
  private readonly http = inject(HttpClient);
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);
  private readonly storage = inject(Storage);
  private readonly tenantResolver = inject(TenantResolverService);

  private readonly cmsBaseUrl = `${environment.apiBaseUrl}/cms`;
  private readonly mediaBaseUrl = `${environment.apiBaseUrl}/media`;
  private readonly cmsRefreshSubject = new BehaviorSubject<number>(0);
  private menusModifiedInSession = false;
  private sectionsModifiedInSession = false;

  refreshCms(): void {
    this.cmsRefreshSubject.next(this.cmsRefreshSubject.value + 1);
  }

  readonly user$: Observable<AuthUser | null> = this.authService.user$;

  readonly activeOwnerUid$: Observable<string | null> = combineLatest([
    this.user$.pipe(map((u) => u?.uid || null)),
    this.tenantResolver.currentOwnerUid$,
  ]).pipe(
    map(([authUid, publicOwnerUid]) => publicOwnerUid || authUid || null)
  );

  readonly authInitialized$ = this.authService.authInitialized$;

  readonly isRestricted$: Observable<boolean> = this.authService.isRestricted$;

  readonly isSuperAdmin$: Observable<boolean> = this.authService.isSuperAdmin$;

  readonly isAdmin$: Observable<boolean> = this.authService.isAdmin$;

  // Legacy observables kept as safe no-op streams (Super Admin & RBAC now use .NET SQL APIs)
  readonly allUsers$ = of([] as any[]);
  readonly allAdmins$ = of([] as any[]);
  readonly allSuperAdmins$ = of([] as any[]);
  readonly allRestricted$ = of([] as any[]);
  readonly allAllowed$ = of([] as any[]);
  readonly usersWithRoles$: Observable<any[]> = of([]);
  readonly accessControlLogs$ = of([] as any[]);
  readonly allAdminSectionsPermissions$ = of([] as any[]);
  readonly adminsWithPermissions$: Observable<any[]> = of([]);

  readonly userSectionsPermission$: Observable<Record<string, boolean>> = this.user$.pipe(
    map((user) => {
      const defaultPermissions: Record<string, boolean> = {
        dashboard: true,
        products: true,
        settings: true,
        users: true,
        analytics: true,
        bookings: true,
        'booking-settings': true,
        'feedback-questions': true,
      };
      if (!user?.email) return {};
      if (user.isSuperAdmin && !user.isRestricted) {
        return defaultPermissions;
      }
      if (!user.sectionPermissionsJson) {
        return defaultPermissions;
      }
      try {
        const parsed = JSON.parse(user.sectionPermissionsJson);
        if (parsed && typeof parsed === 'object') {
          return { ...defaultPermissions, ...parsed };
        }
      } catch {
        // fallback to default permissions if JSON is malformed
      }
      return defaultPermissions;
    }),
  );

  constructor() {}

  async grantAdmin(email: string, performedBy: string): Promise<void> {
    const adminRef = doc(this.firestore, 'admins', email);
    await setDoc(adminRef, {
      email,
      grantedAt: serverTimestamp(),
      grantedBy: performedBy,
    });
    await this.logAccessChange(email, 'grant_admin', performedBy);
  }

  async removeAdmin(email: string, performedBy: string): Promise<void> {
    const adminRef = doc(this.firestore, 'admins', email);
    await deleteDoc(adminRef);
    await this.logAccessChange(email, 'remove_admin', performedBy);
  }

  async grantSuperAdmin(email: string, performedBy: string): Promise<void> {
    const ref = doc(this.firestore, 'super_admin', email);
    await setDoc(ref, {
      email,
      grantedAt: serverTimestamp(),
      grantedBy: performedBy,
    });
    await this.logAccessChange(email, 'grant_super_admin', performedBy);
  }

  async removeSuperAdmin(email: string, performedBy: string): Promise<void> {
    if (email === 'manirajmca.ac@gmail.com') return;
    const ref = doc(this.firestore, 'super_admin', email);
    await deleteDoc(ref);
    await this.logAccessChange(email, 'remove_super_admin', performedBy);
  }

  async restrictUser(email: string, performedBy: string): Promise<void> {
    const restrictedRef = doc(this.firestore, 'restricted_users', email);
    await setDoc(restrictedRef, {
      email,
      restrictedAt: serverTimestamp(),
      restrictedBy: performedBy,
    });

    const allowedRef = doc(this.firestore, 'allowed_users', email);
    await deleteDoc(allowedRef);

    await this.logAccessChange(email, 'restrict_access', performedBy);
  }

  async allowUser(email: string, performedBy: string): Promise<void> {
    const restrictedRef = doc(this.firestore, 'restricted_users', email);
    await deleteDoc(restrictedRef);

    const allowedRef = doc(this.firestore, 'allowed_users', email);
    await setDoc(allowedRef, {
      email,
      allowedAt: serverTimestamp(),
      allowedBy: performedBy,
    });

    await this.logAccessChange(email, 'allow_access', performedBy);
  }

  async updateAdminSectionPermission(email: string, sections: Record<string, boolean>, performedBy: string): Promise<void> {
    const docRef = doc(this.firestore, 'admin_sections_permissions', email);
    await setDoc(docRef, {
      email,
      sections,
      updatedAt: serverTimestamp(),
      updatedBy: performedBy
    }, { merge: true });
    await this.logAccessChange(email, `update_sections_visibility`, performedBy);
  }

  private async logAccessChange(email: string, action: string, performedBy: string): Promise<void> {
    const logRef = doc(collection(this.firestore, 'access_control'));
    await setDoc(logRef, {
      id: logRef.id,
      email,
      action,
      timestamp: serverTimestamp(),
      performedBy,
    });
  }

  readonly userSite$: Observable<SiteConfig | null> = of(null);

  readonly allSites$ = of([] as SiteConfig[]);

  private activeWebsiteId: number | null = null;

  setActiveWebsiteId(websiteId: number | null): void {
    if (this.activeWebsiteId === websiteId) return;
    this.activeWebsiteId = websiteId;
    this.menusModifiedInSession = false;
    this.sectionsModifiedInSession = false;
    this.refreshCms();
  }

  getActiveWebsiteId(): number | null {
    return this.activeWebsiteId;
  }

  private getCmsReadQuery(prefix: '?' | '&' = '?'): string {
    return this.activeWebsiteId != null ? `${prefix}websiteId=${this.activeWebsiteId}` : '';
  }

  private getCmsScopeQuery(prefix: '?' | '&' = '?'): string {
    if (this.activeWebsiteId != null) {
      return `${prefix}websiteId=${this.activeWebsiteId}`;
    }
    return this.authService.currentUser?.isSuperAdmin ? `${prefix}globalScope=true` : '';
  }

  readonly allMenus$: Observable<MenuItem[]> = combineLatest([
    this.cmsRefreshSubject.pipe(
      switchMap(() =>
        this.http.get<any[]>(`${this.cmsBaseUrl}/menus?includeHidden=true${this.getCmsReadQuery('&')}`).pipe(
          map((items): MenuItem[] =>
            items.length
              ? items.map((m): MenuItem => ({
                  id: String(m.id),
                  ownerUid: m.ownerFirebaseUid ?? undefined,
                  title: m.title,
                  routeKey: m.routeKey,
                  sectionId: m.sectionKey,
                  order: m.sortOrder,
                  isVisible: m.isVisible,
                }))
              : this.menusModifiedInSession
                ? []
                : defaultMenus,
          ),
          catchError(() => of(this.menusModifiedInSession ? [] : defaultMenus)),
        ),
      ),
    ),
    this.cmsRefreshSubject.pipe(
      switchMap(() =>
        this.http.get<any>(`${this.cmsBaseUrl}/settings${this.getCmsReadQuery('?')}`).pipe(
          catchError(() => of(null)),
        ),
      ),
    ),
  ]).pipe(
    map(([menus, cmsSettings]) => {
      const parsedHeader = this.safeParseJson<Partial<HeaderSettings>>(
        cmsSettings?.headerSettingsJson,
        {},
      );
      const dropdowns = parsedHeader?.menuDropdowns || {};
      const fullRoutes = parsedHeader?.menuRoutes || {};
      return menus.map((item) => {
        const key = (item.id || item.sectionId || item.title || '').toLowerCase();
        const sectionKey = (item.sectionId || '').toLowerCase();
        const children = dropdowns[key] || dropdowns[sectionKey] || item.children || [];
        const routeKey = fullRoutes[key] || fullRoutes[sectionKey] || item.routeKey;
        return {
          ...item,
          routeKey,
          children: children.map((c) => ({ ...c })),
        };
      });
    }),
    shareReplay(1),
  );

  readonly menus$ = this.allMenus$.pipe(
    map((items) => items.filter((x) => x.isVisible !== false)),
    catchError(() => of(defaultMenus))
  );

  readonly customPages$: Observable<CustomPageItem[]> = this.cmsRefreshSubject.pipe(
    switchMap(() =>
      this.http.get<any[]>(`${this.cmsBaseUrl}/pages?includeHidden=true${this.getCmsReadQuery('&')}`).pipe(
        map((items) =>
          (items || []).map((p): CustomPageItem => ({
            id: String(p.id),
            name: p.name || '',
            routeSlug: p.routeSlug || '',
            html: p.htmlContent || '',
            css: p.cssContent || '',
            js: p.jsContent || '',
            isPublished: p.isPublished !== false,
            updatedAt: p.updatedAt || undefined,
          })),
        ),
        catchError(() => of([])),
      ),
    ),
    shareReplay(1),
  );

  readonly allSections$: Observable<WebsiteSection[]> = this.cmsRefreshSubject.pipe(
    switchMap(() =>
      this.http.get<any[]>(`${this.cmsBaseUrl}/sections?includeHidden=true${this.getCmsReadQuery('&')}`).pipe(
        map((items) =>
          items.length
            ? items.map((s) => ({
                id: String(s.id),
                ownerUid: s.ownerFirebaseUid ?? undefined,
                sectionId: s.sectionKey,
                title: s.title || '',
                subtitle: s.subtitle || '',
                description: s.description || '',
                imageUrl: s.imageUrl || '',
                buttonText: s.buttonText || '',
                buttonLink: s.buttonLink || '',
                backgroundColor: s.backgroundColor || '',
                textColor: s.textColor || '',
                fontFamily: s.fontFamily || 'Inter',
                fontSize: s.fontSize || '16px',
                layoutType: s.layoutType || 'default',
                isDarkSection: Boolean(s.isDarkSection),
                isVisible: s.isVisible !== false,
                order: Number(s.sortOrder) || 0,
                bgTransparency: s.bgTransparency ?? undefined,
                cards: this.safeParseJson(s.cardsJson, []),
                faqs: this.safeParseJson(s.faqsJson, []),
                gallery: this.safeParseJson(s.galleryJson, []),
                slides: this.extractSlides(s.slidesJson),
                contactConfig: this.extractContactConfig(s.slidesJson),
              }))
            : this.sectionsModifiedInSession
              ? []
              : defaultSections,
        ),
        catchError(() => of(this.sectionsModifiedInSession ? [] : defaultSections)),
      ),
    ),
    shareReplay(1),
  );

  readonly sections$ = this.allSections$.pipe(
    map((items) => {
      const visible = items.filter((x) => x.isVisible !== false);
      return visible.length ? visible : defaultSections;
    }),
    startWith(defaultSections),
    catchError(() => of(defaultSections))
  );

  private readonly cmsSettings$ = this.cmsRefreshSubject.pipe(
    switchMap(() =>
      this.http.get<any>(`${this.cmsBaseUrl}/settings${this.getCmsReadQuery('?')}`).pipe(
        catchError(() => of(null)),
      ),
    ),
    shareReplay(1),
  );

  readonly themeSettings$: Observable<ThemeSettings> = this.cmsSettings$.pipe(
    map((doc) => ({
      ...defaultThemeSettings,
      ...this.safeParseJson<Partial<ThemeSettings>>(doc?.themeSettingsJson, {}),
    })),
    startWith(defaultThemeSettings),
    catchError(() => of(defaultThemeSettings)),
  );

  readonly footerSettings$: Observable<FooterSettings> = this.cmsSettings$.pipe(
    map((doc) => ({
      ...defaultFooterSettings,
      ...this.safeParseJson<Partial<FooterSettings>>(doc?.footerSettingsJson, {}),
    })),
    startWith(defaultFooterSettings),
    catchError(() => of(defaultFooterSettings)),
  );

  readonly headerSettings$: Observable<HeaderSettings> = this.cmsSettings$.pipe(
    map((doc) => ({
      ...defaultHeaderSettings,
      ...this.safeParseJson<Partial<HeaderSettings>>(doc?.headerSettingsJson, {}),
    })),
    startWith(defaultHeaderSettings),
    catchError(() => of(defaultHeaderSettings)),
  );

  readonly themeSettingsDocs$: Observable<ThemeSettings[]> = this.themeSettings$.pipe(
    map((s) => [s]),
  );

  readonly footerSettingsDocs$: Observable<FooterSettings[]> = this.footerSettings$.pipe(
    map((s) => [s]),
  );

  readonly headerSettingsDocs$: Observable<HeaderSettings[]> = this.headerSettings$.pipe(
    map((s) => [s]),
  );

  signInWithGoogle(returnUrl?: string): Promise<void> {
    return this.authService.startGoogleSignIn(returnUrl);
  }

  signInWithEmail(_email: string, _password: string): Promise<unknown> {
    return Promise.reject(new Error('Please use Continue with Google to sign in.'));
  }

  registerWithEmail(_email: string, _password: string): Promise<unknown> {
    return Promise.reject(new Error('Please use Continue with Google to create your account.'));
  }

  sendPasswordReset(_email: string): Promise<void> {
    return Promise.reject(new Error('Password reset is managed through your Google account.'));
  }

  async changePassword(_currentPassword: string, _newPassword: string): Promise<void> {
    throw new Error('Password management is handled through your Google account.');
  }

  signOut(): Promise<void> {
    return this.authService.logout();
  }

  async getUserSite(uid: string): Promise<SiteConfig | null> {
    if (!uid) return null;
    const sitesRef = collection(this.firestore, 'sites');
    const q = query(sitesRef, where('ownerUid', '==', uid));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const docSnap = snap.docs[0];
      return { id: docSnap.id, ...docSnap.data() } as SiteConfig;
    }
    return null;
  }

  async registerTenantAndSite(params: {
    uid: string;
    email: string;
    displayName: string;
    phone: string;
    authProvider: 'google' | 'email';
    siteName: string;
    siteType: 'custom-domain' | 'subdomain';
    domain?: string | null;
    subdomain?: string | null;
  }): Promise<SiteConfig> {
    const userRef = doc(this.firestore, 'users', params.uid);
    const siteRef = doc(collection(this.firestore, 'sites'));
    const siteId = siteRef.id;

    const normalizedSubdomain = params.subdomain
      ? this.tenantResolver.normalizeSubdomain(params.subdomain)
      : null;
    const normalizedDomain = params.domain
      ? this.tenantResolver.normalizeDomain(params.domain)
      : null;

    const siteConfig: SiteConfig = {
      id: siteId,
      siteId,
      ownerUid: params.uid,
      siteName: params.siteName,
      siteType: params.siteType,
      domain: params.domain || null,
      subdomain: params.subdomain || null,
      normalizedDomain,
      normalizedSubdomain,
      status: 'active',
      domainStatus: params.siteType === 'custom-domain' ? 'PENDING' : 'ACTIVE',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const userProfile: UserProfile = {
      uid: params.uid,
      email: params.email,
      displayName: params.displayName,
      phone: params.phone,
      authProvider: params.authProvider,
      status: 'active',
      siteId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, userProfile, { merge: true });
    await setDoc(siteRef, siteConfig);

    // Grant admin access so permissions & dashboard work for user
    await this.grantAdmin(params.email, 'system_registration');

    // Seed default website configuration for this tenant UID
    await this.seedDefaultWebsiteForUser(params.uid, params.siteName);

    return siteConfig;
  }

  async seedDefaultWebsiteForUser(ownerUid: string, siteName: string): Promise<void> {
    const userMenus = defaultMenus.map((m) => ({
      ...m,
      id: `${ownerUid}_${m.id}`,
      ownerUid,
    }));

    const userSections = defaultSections.map((s) => ({
      ...s,
      id: `${ownerUid}_${s.id}`,
      ownerUid,
    }));

    const userTheme: ThemeSettings = {
      ...defaultThemeSettings,
      id: ownerUid,
      ownerUid,
    };

    const userFooter: FooterSettings = {
      ...defaultFooterSettings,
      id: ownerUid,
      ownerUid,
    };

    const userHeader: HeaderSettings = {
      ...defaultHeaderSettings,
      id: ownerUid,
      websiteName: siteName || defaultHeaderSettings.websiteName,
      ownerUid,
    };

    await Promise.all([
      ...userMenus.map((m) => setDoc(doc(this.firestore, 'menus', m.id), m, { merge: true })),
      ...userSections.map((s) => setDoc(doc(this.firestore, 'sections', s.id), s, { merge: true })),
      setDoc(doc(this.firestore, 'themeSettings', ownerUid), userTheme, { merge: true }),
      setDoc(doc(this.firestore, 'footerSettings', ownerUid), userFooter, { merge: true }),
      setDoc(doc(this.firestore, 'headerSettings', ownerUid), userHeader, { merge: true }),
    ]);
  }

  async updateSiteConfig(siteConfig: Partial<SiteConfig> & { id: string }): Promise<void> {
    const siteRef = doc(this.firestore, 'sites', siteConfig.id);
    const updates: any = {
      ...siteConfig,
      updatedAt: serverTimestamp(),
    };
    if (siteConfig.subdomain !== undefined) {
      updates.normalizedSubdomain = siteConfig.subdomain
        ? this.tenantResolver.normalizeSubdomain(siteConfig.subdomain)
        : null;
    }
    if (siteConfig.domain !== undefined) {
      updates.normalizedDomain = siteConfig.domain
        ? this.tenantResolver.normalizeDomain(siteConfig.domain)
        : null;
    }
    await setDoc(siteRef, updates, { merge: true });
  }

  async upsertMenu(menu: MenuItem): Promise<void> {
    const rawRoute = (menu.routeKey || menu.sectionId || 'menu').trim();
    const rawSection = (menu.sectionId || rawRoute || 'menu').trim();
    const payload = {
      title: menu.title,
      routeKey: rawRoute.slice(0, 100),
      sectionKey: rawSection.slice(0, 100),
      sortOrder: Number(menu.order) || 0,
      isVisible: menu.isVisible !== false,
    };
    const numericId = menu.id && /^\d+$/.test(menu.id) ? Number(menu.id) : null;
    let savedId = menu.id;
    if (numericId) {
      await firstValueFrom(this.http.put(`${this.cmsBaseUrl}/menus/${numericId}`, payload));
    } else {
      const scopeQuery = this.getCmsScopeQuery('?');
      const created = await firstValueFrom(
        this.http.post<any>(`${this.cmsBaseUrl}/menus${scopeQuery}`, payload),
      );
      if (created?.id) {
        savedId = String(created.id);
      }
    }

    const children = (menu.children || [])
      .map((c) => ({ title: (c.title || '').trim(), routeKey: (c.routeKey || '').trim() }))
      .filter((c) => c.title.length > 0 && c.routeKey.length > 0);
    const currentHeader = await firstValueFrom(this.headerSettings$);
    const nextDropdowns: Record<string, MenuDropdownItem[]> = {
      ...(currentHeader.menuDropdowns || {}),
    };
    const nextRoutes: Record<string, string> = {
      ...(currentHeader.menuRoutes || {}),
    };
    const storageKey = (savedId || rawSection).toLowerCase();
    const sectionStorageKey = rawSection.toLowerCase();

    if (children.length > 0) {
      nextDropdowns[storageKey] = children;
    } else {
      delete nextDropdowns[storageKey];
      delete nextDropdowns[sectionStorageKey];
    }

    if (rawRoute.length > 100) {
      nextRoutes[storageKey] = rawRoute;
    } else {
      delete nextRoutes[storageKey];
      delete nextRoutes[sectionStorageKey];
    }

    await this.saveHeaderSettings({
      ...currentHeader,
      menuDropdowns: nextDropdowns,
      menuRoutes: nextRoutes,
      customPages: currentHeader.customPages,
    });
    this.refreshCms();
  }

  async saveCustomPages(customPages: CustomPageItem[]): Promise<void> {
    const currentHeader = await firstValueFrom(this.headerSettings$);
    await this.saveHeaderSettings({
      ...currentHeader,
      customPages,
    });
  }

  async upsertCustomPage(page: CustomPageItem): Promise<CustomPageItem> {
    const payload = {
      name: page.name,
      routeSlug: page.routeSlug,
      htmlContent: page.html || '',
      cssContent: page.css || '',
      jsContent: page.js || '',
      isPublished: page.isPublished !== false,
    };
    const numericId = page.id && /^\d+$/.test(page.id) ? Number(page.id) : null;
    const saved = numericId
      ? await firstValueFrom(this.http.put<any>(`${this.cmsBaseUrl}/pages/${numericId}`, payload))
      : await firstValueFrom(
          this.http.post<any>(`${this.cmsBaseUrl}/pages${this.getCmsScopeQuery('?')}`, payload),
        );
    this.refreshCms();
    return {
      id: String(saved.id),
      name: saved.name || page.name,
      routeSlug: saved.routeSlug || page.routeSlug,
      html: saved.htmlContent ?? page.html ?? '',
      css: saved.cssContent ?? page.css ?? '',
      js: saved.jsContent ?? page.js ?? '',
      isPublished: saved.isPublished !== false,
      updatedAt: saved.updatedAt || undefined,
    };
  }

  async deleteCustomPage(id: string): Promise<void> {
    if (/^\d+$/.test(id)) {
      await firstValueFrom(this.http.delete(`${this.cmsBaseUrl}/pages/${id}`));
      this.refreshCms();
    }
  }

  async deleteMenu(id: string): Promise<void> {
    this.menusModifiedInSession = true;
    if (/^\d+$/.test(id)) {
      await firstValueFrom(this.http.delete(`${this.cmsBaseUrl}/menus/${id}`));
    } else {
      // Deleting a fallback default menu before SQL menus were initialized:
      // persist the remaining default menus so the deleted one is removed permanently.
      const remaining = defaultMenus.filter((m) => m.id !== id && m.sectionId !== id);
      const scopeQuery = this.getCmsScopeQuery('?');
      for (const menu of remaining) {
        await firstValueFrom(
          this.http.post(`${this.cmsBaseUrl}/menus${scopeQuery}`, {
            title: menu.title,
            routeKey: menu.routeKey || menu.sectionId,
            sectionKey: menu.sectionId,
            sortOrder: Number(menu.order) || 0,
            isVisible: menu.isVisible !== false,
          }),
        );
      }
    }
    this.refreshCms();
  }

  async upsertSection(section: WebsiteSection): Promise<void> {
    const payload = {
      sectionKey: section.sectionId || section.id || 'section',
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
      isDarkSection: Boolean(section.isDarkSection),
      isVisible: section.isVisible !== false,
      sortOrder: Number(section.order) || 0,
      bgTransparency: section.bgTransparency ?? null,
      cardsJson: JSON.stringify(section.cards || []),
      faqsJson: JSON.stringify(section.faqs || []),
      galleryJson: JSON.stringify(section.gallery || []),
      slidesJson: this.serializeSlidesOrContact(section),
    };
    const numericId = section.id && /^\d+$/.test(section.id) ? Number(section.id) : null;
    if (numericId) {
      await firstValueFrom(this.http.put(`${this.cmsBaseUrl}/sections/${numericId}`, payload));
    } else {
      const scopeQuery = this.getCmsScopeQuery('?');
      await firstValueFrom(this.http.post(`${this.cmsBaseUrl}/sections${scopeQuery}`, payload));
    }
    this.refreshCms();
  }

  async deleteSection(id: string): Promise<void> {
    this.sectionsModifiedInSession = true;
    if (/^\d+$/.test(id)) {
      await firstValueFrom(this.http.delete(`${this.cmsBaseUrl}/sections/${id}`));
    } else {
      const remaining = defaultSections.filter((s) => s.id !== id && s.sectionId !== id);
      const scopeQuery = this.getCmsScopeQuery('?');
      for (const section of remaining) {
        await firstValueFrom(
          this.http.post(`${this.cmsBaseUrl}/sections${scopeQuery}`, {
            sectionKey: section.sectionId || section.id || 'section',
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
            isDarkSection: Boolean(section.isDarkSection),
            isVisible: section.isVisible !== false,
            sortOrder: Number(section.order) || 0,
            bgTransparency: section.bgTransparency ?? null,
            cardsJson: JSON.stringify(section.cards || []),
            faqsJson: JSON.stringify(section.faqs || []),
            galleryJson: JSON.stringify(section.gallery || []),
            slidesJson: this.serializeSlidesOrContact(section),
          }),
        );
      }
    }
    this.refreshCms();
  }

  async saveThemeSettings(settings: ThemeSettings): Promise<void> {
    const scopeQuery = this.getCmsScopeQuery('?');
    await firstValueFrom(
      this.http.put(`${this.cmsBaseUrl}/settings${scopeQuery}`, {
        themeSettingsJson: JSON.stringify(settings),
      }),
    );
    this.refreshCms();
  }

  async saveFooterSettings(settings: FooterSettings): Promise<void> {
    const scopeQuery = this.getCmsScopeQuery('?');
    await firstValueFrom(
      this.http.put(`${this.cmsBaseUrl}/settings${scopeQuery}`, {
        footerSettingsJson: JSON.stringify(settings),
      }),
    );
    this.refreshCms();
  }

  async saveHeaderSettings(settings: HeaderSettings): Promise<void> {
    const scopeQuery = this.getCmsScopeQuery('?');
    await firstValueFrom(
      this.http.put(`${this.cmsBaseUrl}/settings${scopeQuery}`, {
        headerSettingsJson: JSON.stringify(settings),
      }),
    );
    this.refreshCms();
  }

  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await firstValueFrom(
      this.http.post<{ url: string }>(`${this.mediaBaseUrl}/upload`, formData),
    );
    return res.url;
  }

  async seedDefaultWebsite(): Promise<void> {
    for (const menu of defaultMenus) {
      await this.upsertMenu({ ...menu, id: undefined });
    }
    for (const section of defaultSections) {
      await this.upsertSection({ ...section, id: undefined });
    }
    await this.saveThemeSettings(defaultThemeSettings);
    await this.saveFooterSettings(defaultFooterSettings);
    await this.saveHeaderSettings(defaultHeaderSettings);
    this.refreshCms();
  }

  getContentHistory(): Observable<
    Array<{
      id: number;
      label: string;
      sourceType: string;
      templateName?: string | null;
      createdAt: string;
      hasAgentConfig: boolean;
    }>
  > {
    const scopeQuery = this.getCmsScopeQuery('?');
    return this.http.get<any[]>(`${this.cmsBaseUrl}/history${scopeQuery}`).pipe(
      catchError(() => of([])),
    );
  }

  async applyTemplateSnapshot(payload: {
    backupCurrent: boolean;
    backupLabel?: string;
    templateName: string;
    menus: MenuItem[];
    sections: WebsiteSection[];
    theme: ThemeSettings;
    header: HeaderSettings;
    footer: FooterSettings;
    agentConfigJson?: string;
  }): Promise<void> {
    const scopeQuery = this.getCmsScopeQuery('?');
    await firstValueFrom(
      this.http.post(`${this.cmsBaseUrl}/apply-snapshot${scopeQuery}`, {
        backupCurrent: payload.backupCurrent,
        backupLabel: payload.backupLabel,
        templateName: payload.templateName,
        menus: payload.menus.map((m) => ({
          title: m.title,
          routeKey: m.routeKey || m.sectionId,
          sectionKey: m.sectionId,
          sortOrder: Number(m.order) || 0,
          isVisible: m.isVisible !== false,
        })),
        sections: payload.sections.map((s) => ({
          sectionKey: s.sectionId || s.id || 'section',
          title: s.title || '',
          subtitle: s.subtitle || '',
          description: s.description || '',
          imageUrl: s.imageUrl || '',
          buttonText: s.buttonText || '',
          buttonLink: s.buttonLink || '',
          backgroundColor: s.backgroundColor || '',
          textColor: s.textColor || '',
          fontFamily: s.fontFamily || 'Inter',
          fontSize: s.fontSize || '16px',
          layoutType: s.layoutType || 'default',
          isDarkSection: Boolean(s.isDarkSection),
          isVisible: s.isVisible !== false,
          sortOrder: Number(s.order) || 0,
          bgTransparency: s.bgTransparency ?? null,
          cardsJson: JSON.stringify(s.cards || []),
          faqsJson: JSON.stringify(s.faqs || []),
          galleryJson: JSON.stringify(s.gallery || []),
          slidesJson: this.serializeSlidesOrContact(s),
        })),
        themeSettingsJson: JSON.stringify(payload.theme),
        headerSettingsJson: JSON.stringify(payload.header),
        footerSettingsJson: JSON.stringify(payload.footer),
        agentConfigJson: payload.agentConfigJson ?? null,
      }),
    );
    this.menusModifiedInSession = true;
    this.sectionsModifiedInSession = true;
    this.refreshCms();
  }

  async restoreContentHistory(id: number, backupCurrent: boolean, backupLabel?: string): Promise<void> {
    const scopeQuery = this.getCmsScopeQuery('?');
    await firstValueFrom(
      this.http.post(`${this.cmsBaseUrl}/history/${id}/restore${scopeQuery}`, {
        backupCurrent,
        backupLabel,
      }),
    );
    this.menusModifiedInSession = true;
    this.sectionsModifiedInSession = true;
    this.refreshCms();
  }

  async deleteContentHistory(id: number): Promise<void> {
    const scopeQuery = this.getCmsScopeQuery('?');
    await firstValueFrom(this.http.delete(`${this.cmsBaseUrl}/history/${id}${scopeQuery}`));
  }

  private extractSlides(raw: string | null | undefined): HeroSlide[] {
    const parsed = this.safeParseJson<any>(raw, []);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    if (parsed && Array.isArray(parsed.slides)) {
      return parsed.slides;
    }
    return [];
  }

  private extractContactConfig(raw: string | null | undefined): ContactSectionConfig | undefined {
    const parsed = this.safeParseJson<any>(raw, null);
    if (parsed && !Array.isArray(parsed) && parsed.contactConfig) {
      return parsed.contactConfig as ContactSectionConfig;
    }
    return undefined;
  }

  private serializeSlidesOrContact(section: WebsiteSection): string {
    if (section.contactConfig) {
      return JSON.stringify({
        slides: section.slides || [],
        contactConfig: section.contactConfig,
      });
    }
    return JSON.stringify(section.slides || []);
  }

  private safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  private async removeNonDefaultDocuments(
    collectionName: 'menus' | 'sections',
    allowedIds: string[],
  ): Promise<void> {
    const allowed = new Set(allowedIds);
    const snapshot = await getDocs(collection(this.firestore, collectionName));
    await Promise.all(
      snapshot.docs
        .filter((item) => !allowed.has(item.id))
        .map((item) => deleteDoc(doc(this.firestore, collectionName, item.id))),
    );
  }
}

export const defaultThemeSettings: ThemeSettings = {
  id: 'global',
  primaryColor: '#2563eb',
  secondaryColor: '#7c3aed',
  backgroundColor: '#f7f9ff',
  textColor: '#172033',
  buttonColor: '#2563eb',
  fontFamily: 'Inter',
  fontSize: '16px',
  fontWeight: '400',
  letterSpacing: '0px',
  lineHeight: '1.6',
  sectionSpacing: '6rem',
  borderRadius: '18px',
  cardShadow: '0 1rem 2.4rem rgba(30, 41, 59, 0.12)',
  containerWidth: '1120px',
  showTopNavMenu: true,
  showHeader: true,
  themeMode: 'light',
};

export const defaultFooterSettings: FooterSettings = {
  id: 'global',
  description:
    'Modern digital systems for teams that care about clarity, speed, and reliable growth.',
  importantLinks: [
    { label: 'Privacy Policy', url: '#' },
    { label: 'Terms of Service', url: '#' },
    { label: 'Careers', url: '#' },
  ],
  socialLinks: [
    { label: 'LinkedIn', url: '#', icon: 'fa-brands fa-linkedin-in' },
    { label: 'Instagram', url: '#', icon: 'fa-brands fa-instagram' },
    { label: 'X', url: '#', icon: 'fa-brands fa-x-twitter' },
  ],
  copyright: 'Copyright 2026 DySi. All rights reserved.',
};

export const defaultHeaderSettings: HeaderSettings = {
  id: 'global',
  logoUrl: '',
  websiteName: 'DySi',
  logoAlt: 'DySi Logo',
  logoWidth: '32px',
  logoHeight: '32px',
  headerWidth: 'fit-content',
  headerMenuOption: 'no-full-width',
};

export const defaultMenus: MenuItem[] = [
  { id: 'home', title: 'Home', routeKey: 'home', order: 1, isVisible: true, sectionId: 'home' },
  {
    id: 'about',
    title: 'About Us',
    routeKey: 'about',
    order: 2,
    isVisible: true,
    sectionId: 'about',
  },
  {
    id: 'services',
    title: 'Services',
    routeKey: 'services',
    order: 3,
    isVisible: true,
    sectionId: 'services',
  },
  { id: 'team', title: 'Team', routeKey: 'team', order: 4, isVisible: true, sectionId: 'team' },
  {
    id: 'feedback',
    title: 'Feedback',
    routeKey: 'feedback',
    order: 5,
    isVisible: true,
    sectionId: 'feedback',
  },
  {
    id: 'contact',
    title: 'Contact Us',
    routeKey: 'contact',
    order: 6,
    isVisible: true,
    sectionId: 'contact',
  },
  {
    id: 'footer',
    title: 'Footer',
    routeKey: 'footer',
    order: 7,
    isVisible: true,
    sectionId: 'footer',
  },
  { id: 'faq', title: 'FAQ', routeKey: 'faq', order: 8, isVisible: true, sectionId: 'faq' },
  {
    id: 'gallery',
    title: 'Gallery',
    routeKey: 'gallery',
    order: 9,
    isVisible: true,
    sectionId: 'gallery',
  },
];

export const defaultSections: WebsiteSection[] = [
  {
    id: 'home',
    sectionId: 'home',
    title: 'Build smarter customer experiences with DySi.###',
    subtitle: 'Digital systems that feel effortless',
    description:
      'We design scalable web platforms, automation workflows, and data-led digital products for ambitious businesses.',
    imageUrl:
      'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1800&q=80',
    buttonText: 'Book a Tour',
    buttonLink: '/bookings',
    backgroundColor: '#101a4a',
    textColor: '#ffffff',
    fontFamily: 'Inter',
    fontSize: '18px',
    layoutType: 'hero',
    isDarkSection: true,
    isVisible: true,
    order: 1,
    cards: [
      { icon: 'fa-solid fa-arrow-trend-up', title: '98%', description: 'client retention' },
      { icon: 'fa-solid fa-rocket', title: '42+', description: 'products launched' },
      { icon: 'fa-solid fa-headset', title: '24/7', description: 'delivery support' },
    ],
    slides: [
      {
        id: 'slide-1',
        imageUrl: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1800&q=80',
        title: 'Build smarter customer experiences with DySi.',
        subtitle: 'Digital systems that feel effortless',
        description: 'We design scalable web platforms, automation workflows, and data-led digital products for ambitious businesses.',
        buttonText: 'Book a Tour',
        buttonLink: '/bookings',
        textPosition: 'left'
      },
      {
        id: 'slide-2',
        imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1800&q=80',
        title: 'Next-Gen Digital Systems.',
        subtitle: 'Seamless and Responsive Integrations',
        description: 'Empower your teams with real-time operations, modern cloud solutions, and beautifully designed user experiences.',
        buttonText: 'Start a Project',
        buttonLink: '/bookings',
        textPosition: 'center'
      }
    ],
    faqs: [],
    gallery: [],
  },
  {
    id: 'about',
    sectionId: 'about',
    title: 'A product-minded technology team for growing companies.',
    subtitle: 'About Us',
    description:
      'DySi partners with founders, operators, and enterprise teams to plan, design, build, and improve digital systems.',
    imageUrl: '',
    buttonText: '',
    buttonLink: '',
    backgroundColor: '',
    textColor: '',
    fontFamily: 'Inter',
    fontSize: '16px',
    layoutType: 'about',
    isDarkSection: false,
    isVisible: true,
    order: 2,
    cards: [
      {
        icon: 'fa-solid fa-bullseye',
        title: 'Mission',
        description: 'Turn complex goals into reliable products.',
      },
      {
        icon: 'fa-solid fa-eye',
        title: 'Vision',
        description: 'Make modern software useful and beautifully simple.',
      },
      {
        icon: 'fa-solid fa-handshake',
        title: 'Values',
        description: 'Partnership, clarity, outcomes, and care.',
      },
    ],
    faqs: [],
    gallery: [],
  },
  {
    id: 'services',
    sectionId: 'services',
    title: 'Digital services shaped around outcomes.',
    subtitle: 'Services',
    description:
      'From strategy to launch and beyond, we create systems that teams can actually operate.',
    imageUrl: '',
    buttonText: 'View More Services',
    buttonLink: '/official/services',
    backgroundColor: '',
    textColor: '',
    fontFamily: 'Inter',
    fontSize: '16px',
    layoutType: 'services',
    isDarkSection: false,
    isVisible: true,
    order: 3,
    cards: [
      {
        icon: 'fa-solid fa-code',
        title: 'Web App Development',
        description: 'Responsive Angular and cloud apps.',
      },
      {
        icon: 'fa-solid fa-chart-line',
        title: 'Growth Analytics',
        description: 'Dashboards and product insights.',
      },
      {
        icon: 'fa-solid fa-shield-halved',
        title: 'Cloud Architecture',
        description: 'Secure deployment pipelines.',
      },
      {
        icon: 'fa-solid fa-robot',
        title: 'Automation',
        description: 'Workflow systems that reduce busywork.',
      },
    ],
    faqs: [],
    gallery: [],
  },
  {
    id: 'team',
    sectionId: 'team',
    title: 'Experienced people, calm delivery.',
    subtitle: 'Team',
    description:
      'Meet the operators, designers, and engineers who keep projects moving with care and clarity.',
    imageUrl: '',
    buttonText: '',
    buttonLink: '',
    backgroundColor: '',
    textColor: '',
    fontFamily: 'Inter',
    fontSize: '16px',
    layoutType: 'team',
    isDarkSection: false,
    isVisible: true,
    order: 4,
    cards: [
      {
        icon: 'fa-brands fa-linkedin-in',
        title: 'Aarav Mehta',
        description: 'Product Strategist',
        imageUrl:
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=500&q=80',
      },
      {
        icon: 'fa-brands fa-linkedin-in',
        title: 'Nisha Rao',
        description: 'UX Design Lead',
        imageUrl:
          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=500&q=80',
      },
      {
        icon: 'fa-brands fa-linkedin-in',
        title: 'Kabir Sethi',
        description: 'Cloud Architect',
        imageUrl:
          'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=500&q=80',
      },
    ],
    faqs: [],
    gallery: [],
  },
  {
    id: 'feedback',
    sectionId: 'feedback',
    title: 'What clients say after launch.',
    subtitle: 'Feedback',
    description: 'Real outcomes from teams that trusted DySi with their digital platforms.',
    imageUrl: '',
    buttonText: 'Give Feedback',
    buttonLink: '/official/add-feedback',
    backgroundColor: '',
    textColor: '',
    fontFamily: 'Inter',
    fontSize: '16px',
    layoutType: 'testimonials',
    isDarkSection: false,
    isVisible: true,
    order: 5,
    cards: [
      {
        icon: 'fa-solid fa-star',
        title: 'Rhea Kapoor',
        description: 'DySi replaced a slow workflow with a polished portal our team enjoys using.',
        imageUrl:
          'https://images.unsplash.com/photo-1544723795-3fb6469f5b39?auto=format&fit=crop&w=300&q=80',
        meta: 'BrightOps',
        rating: 5,
      },
      {
        icon: 'fa-solid fa-star',
        title: 'Daniel Brooks',
        description: 'They translated product strategy into engineering with real precision.',
        imageUrl:
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80',
        meta: 'Northstar Labs',
        rating: 5,
      },
    ],
    faqs: [],
    gallery: [],
  },
  {
    id: 'contact',
    sectionId: 'contact',
    title: 'Tell us what you want to build next.',
    subtitle: 'Contact Us',
    description: 'Share a few details and we will help shape the right first step.',
    imageUrl: '',
    buttonText: 'Send Message',
    buttonLink: '',
    backgroundColor: '',
    textColor: '',
    fontFamily: 'Inter',
    fontSize: '16px',
    layoutType: 'contact',
    isDarkSection: false,
    isVisible: true,
    order: 6,
    cards: [
      { icon: 'fa-solid fa-envelope', title: 'Email', description: 'hello@dysi.example' },
      { icon: 'fa-solid fa-phone', title: 'Phone', description: '+91 98765 43210' },
      { icon: 'fa-solid fa-location-dot', title: 'Office', description: 'Bengaluru, India' },
    ],
    faqs: [],
    gallery: [],
    contactConfig: {
      viewStyle: 'split',
      showMap: true,
      mapTitle: 'Our Location',
      mapAddress: 'Bengaluru, India',
      mapEmbedUrl: '',
      fields: [
        { id: 'name', label: 'Name', type: 'text', placeholder: 'Your name', required: true, readonly: false },
        { id: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', required: true, readonly: false },
        { id: 'message', label: 'Message', type: 'textarea', placeholder: 'Tell us about your project', required: true, readonly: false },
      ],
    },
  },
  {
    id: 'faq',
    sectionId: 'faq',
    title: 'Frequently asked questions.',
    subtitle: 'FAQ',
    description: 'Clear answers before we begin.',
    imageUrl: '',
    buttonText: '',
    buttonLink: '',
    backgroundColor: '',
    textColor: '',
    fontFamily: 'Inter',
    fontSize: '16px',
    layoutType: 'faq',
    isDarkSection: false,
    isVisible: true,
    order: 7,
    cards: [],
    faqs: [
      {
        question: 'Can content be managed without code?',
        answer:
          'Yes. Menus, sections, cards, theme, and footer settings are editable from the admin panel.',
      },
      {
        question: 'Does the site update in real time?',
        answer: 'Yes. Firestore streams push content updates to the website automatically.',
      },
    ],
    gallery: [],
  },
  {
    id: 'gallery',
    sectionId: 'gallery',
    title: 'Recent digital moments.',
    subtitle: 'Gallery',
    description: 'A flexible image grid for launches, events, offices, and product highlights.',
    imageUrl: '',
    buttonText: '',
    buttonLink: '',
    backgroundColor: '',
    textColor: '',
    fontFamily: 'Inter',
    fontSize: '16px',
    layoutType: 'gallery',
    isDarkSection: false,
    isVisible: true,
    order: 8,
    cards: [],
    faqs: [],
    gallery: [
      'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=700&q=80',
      'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=700&q=80',
      'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=700&q=80',
    ],
  },
];
