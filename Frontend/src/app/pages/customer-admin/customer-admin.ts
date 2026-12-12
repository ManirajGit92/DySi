import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, combineLatest, filter } from 'rxjs';

import { CustomerAdminDetails } from '../../core/models/multi-tenant-website.models';
import { AuthService } from '../../core/services/auth.service';
import { MultiTenantWebsiteService } from '../../core/services/multi-tenant-website.service';

@Component({
  selector: 'app-customer-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    @if (isLoading()) {
      <section class="cadmin-state">
        <div class="cadmin-card">
          <div class="cadmin-spinner"></div>
          <p>Verifying access to {{ slug() }} admin...</p>
        </div>
      </section>
    } @else if (viewState() === 'unauthorized') {
      <section class="cadmin-state">
        <div class="cadmin-card">
          <div class="cadmin-icon cadmin-icon--lock"><i class="fa-solid fa-lock"></i></div>
          <h1>Admin Sign-In Required</h1>
          <p>Sign in with your authorized Google account to manage <strong>/{{ slug() }}</strong>.</p>
          <button type="button" class="btn btn--primary" (click)="signIn()">
            <i class="fa-brands fa-google"></i> Continue with Google
          </button>
          <div class="cadmin-sublink">
            <a [routerLink]="['/', slug()]">Return to website</a>
          </div>
        </div>
      </section>
    } @else if (viewState() === 'forbidden') {
      <section class="cadmin-state">
        <div class="cadmin-card">
          <div class="cadmin-icon cadmin-icon--deny"><i class="fa-solid fa-shield-halved"></i></div>
          <h1>Access Denied</h1>
          <p>{{ statusMessage() }}</p>
          <div class="cadmin-actions">
            <a [routerLink]="['/', slug()]" class="btn btn--secondary">View Public Site</a>
            <button type="button" class="btn btn--primary" (click)="signOut()">Sign Out</button>
          </div>
        </div>
      </section>
    } @else if (viewState() === 'not-found') {
      <section class="cadmin-state">
        <div class="cadmin-card">
          <div class="cadmin-code">404</div>
          <h1>Website Not Found</h1>
          <p>{{ statusMessage() }}</p>
          <a routerLink="/official" class="btn btn--primary">Visit DySi Official</a>
        </div>
      </section>
    } @else if (viewState() === 'error') {
      <section class="cadmin-state">
        <div class="cadmin-card">
          <h1>Unable to Load Admin Dashboard</h1>
          <p>{{ statusMessage() }}</p>
          <button type="button" class="btn btn--primary" (click)="reload()">Retry</button>
        </div>
      </section>
    } @else if (details(); as site) {
      <div class="cadmin-shell">
        <header class="cadmin-topbar">
          <div>
            <span class="cadmin-eyebrow">Customer Website Admin</span>
            <h1>{{ site.businessName }}</h1>
          </div>
          <div class="cadmin-topbar__actions">
            <a class="btn btn--secondary" [routerLink]="['/', site.websiteSlug]" target="_blank">
              <i class="fa-solid fa-arrow-up-right-from-square"></i> View Live Site
            </a>
            <a class="btn btn--secondary" routerLink="/official/admin">Content Editor</a>
            <button type="button" class="btn btn--primary" (click)="signOut()">Sign Out</button>
          </div>
        </header>

        @if (feedbackMessage()) {
          <div class="cadmin-banner" [class.cadmin-banner--error]="feedbackType() === 'error'">
            {{ feedbackMessage() }}
          </div>
        }

        <section class="cadmin-grid">
          <article class="cadmin-panel">
            <h2>Website Status & Visibility</h2>
            <dl class="cadmin-meta">
              <div><dt>Project Status</dt><dd><span class="cadmin-pill">{{ site.status }}</span></dd></div>
              <div>
                <dt>Publication State</dt>
                <dd>{{ site.isPublished ? 'Published' : 'Unpublished' }}</dd>
              </div>
              <div>
                <dt>Publicly Accessible</dt>
                <dd>{{ site.isPubliclyAccessible ? 'Yes (Live)' : 'No (Hidden)' }}</dd>
              </div>
              <div><dt>Original Domain</dt><dd>{{ site.primaryDomain || 'Not set' }}</dd></div>
              <div><dt>Shared DySi URL</dt><dd>/{{ site.websiteSlug }}</dd></div>
            </dl>

            <div class="cadmin-panel__footer">
              <button
                type="button"
                class="btn btn--primary"
                [disabled]="isSaving()"
                (click)="togglePublish()"
              >
                {{ site.isPublished ? 'Unpublish Website' : 'Publish Website' }}
              </button>
            </div>
          </article>

          <article class="cadmin-panel">
            <h2>Website Slug Configuration</h2>
            <p class="cadmin-muted">
              Update your shared DySi URL slug without modifying your original customer domain.
            </p>
            <label class="cadmin-label" for="websiteSlugInput">Website Slug</label>
            <div class="cadmin-slug-row">
              <span class="cadmin-slug-prefix">/</span>
              <input
                id="websiteSlugInput"
                type="text"
                [(ngModel)]="slugInput"
                placeholder="e.g. mani"
                [disabled]="isSaving()"
              />
            </div>
            <div class="cadmin-panel__footer">
              <button
                type="button"
                class="btn btn--primary"
                [disabled]="isSaving() || !slugInput.trim()"
                (click)="saveSlug()"
              >
                Save Website Slug
              </button>
            </div>
          </article>

          <article class="cadmin-panel">
            <h2>Pages & Content Summary</h2>
            <dl class="cadmin-meta">
              <div><dt>Navigation Menus</dt><dd>{{ site.menuCount }}</dd></div>
              <div><dt>Configured Sections</dt><dd>{{ site.sectionCount }}</dd></div>
              <div><dt>Business Type</dt><dd>{{ site.businessType || 'General' }}</dd></div>
              <div><dt>Template</dt><dd>{{ site.templateName || 'Default' }}</dd></div>
            </dl>
            <div class="cadmin-quicklinks">
              <a [routerLink]="['/', site.websiteSlug]">Home</a>
              <a [routerLink]="['/', site.websiteSlug, 'about']">About</a>
              <a [routerLink]="['/', site.websiteSlug, 'services']">Services</a>
              <a [routerLink]="['/', site.websiteSlug, 'contact']">Contact</a>
            </div>
          </article>
        </section>
      </div>
    }
  `,
  styles: [
    `
      .cadmin-state {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
        background: var(--bg, #f7f9ff);
        color: var(--text, #172033);
      }
      .cadmin-card {
        width: 100%;
        max-width: 460px;
        padding: 2.5rem 2rem;
        border-radius: 18px;
        background: #ffffff;
        border: 1px solid rgba(15, 23, 42, 0.08);
        box-shadow: 0 1rem 2.4rem rgba(15, 23, 42, 0.08);
        text-align: center;
      }
      .cadmin-icon {
        font-size: 2.4rem;
        margin-bottom: 0.75rem;
      }
      .cadmin-icon--lock { color: #2563eb; }
      .cadmin-icon--deny { color: #dc2626; }
      .cadmin-code { font-size: 3.5rem; font-weight: 800; color: #2563eb; }
      .cadmin-spinner {
        width: 40px;
        height: 40px;
        margin: 0 auto 1rem;
        border-radius: 50%;
        border: 3px solid rgba(37, 99, 235, 0.2);
        border-top-color: #2563eb;
        animation: cadmin-spin 0.8s linear infinite;
      }
      @keyframes cadmin-spin { to { transform: rotate(360deg); } }
      .cadmin-actions { display: flex; gap: 0.75rem; justify-content: center; margin-top: 1.25rem; }
      .cadmin-sublink { margin-top: 1.25rem; font-size: 0.9rem; }
      .cadmin-shell {
        min-height: 100vh;
        max-width: 1120px;
        margin: 0 auto;
        padding: 2rem 1.5rem 4rem;
        color: #0f172a;
      }
      .cadmin-topbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding-bottom: 1.5rem;
        border-bottom: 1px solid rgba(15, 23, 42, 0.1);
        margin-bottom: 1.75rem;
      }
      .cadmin-eyebrow {
        font-size: 0.8rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #2563eb;
        font-weight: 700;
      }
      .cadmin-topbar h1 { margin: 0.2rem 0 0; font-size: 1.75rem; }
      .cadmin-topbar__actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
      .cadmin-banner {
        padding: 0.85rem 1.1rem;
        border-radius: 12px;
        margin-bottom: 1.5rem;
        background: #ecfdf5;
        color: #065f46;
        border: 1px solid #a7f3d0;
      }
      .cadmin-banner--error {
        background: #fef2f2;
        color: #991b1b;
        border-color: #fecaca;
      }
      .cadmin-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 1.5rem;
      }
      .cadmin-panel {
        background: #ffffff;
        border: 1px solid rgba(15, 23, 42, 0.08);
        border-radius: 16px;
        padding: 1.5rem;
        box-shadow: 0 0.5rem 1.5rem rgba(15, 23, 42, 0.05);
      }
      .cadmin-panel h2 { margin: 0 0 1rem; font-size: 1.15rem; }
      .cadmin-muted { color: #64748b; font-size: 0.92rem; margin: 0 0 1rem; }
      .cadmin-meta { margin: 0; display: grid; gap: 0.65rem; }
      .cadmin-meta > div { display: flex; justify-content: space-between; gap: 1rem; font-size: 0.94rem; }
      .cadmin-meta dt { color: #64748b; }
      .cadmin-meta dd { margin: 0; font-weight: 600; text-align: right; }
      .cadmin-pill {
        padding: 0.2rem 0.65rem;
        border-radius: 999px;
        background: rgba(37, 99, 235, 0.12);
        color: #2563eb;
        font-size: 0.82rem;
      }
      .cadmin-label { display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.4rem; }
      .cadmin-slug-row {
        display: flex;
        align-items: center;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        overflow: hidden;
      }
      .cadmin-slug-prefix { padding: 0.6rem 0.8rem; background: #f1f5f9; color: #475569; font-weight: 600; }
      .cadmin-slug-row input {
        flex: 1;
        border: 0;
        padding: 0.6rem 0.75rem;
        outline: none;
      }
      .cadmin-panel__footer { margin-top: 1.25rem; }
      .cadmin-quicklinks { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.25rem; }
      .cadmin-quicklinks a { color: #2563eb; font-weight: 500; text-decoration: none; }
    `,
  ],
})
export class CustomerAdminComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly tenantService = inject(MultiTenantWebsiteService);

  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly slug = signal('');
  readonly viewState = signal<'authorized' | 'unauthorized' | 'forbidden' | 'not-found' | 'error'>('unauthorized');
  readonly statusMessage = signal('');
  readonly details = signal<CustomerAdminDetails | null>(null);
  readonly feedbackMessage = signal('');
  readonly feedbackType = signal<'success' | 'error'>('success');

  slugInput = '';
  private readonly sub = new Subscription();

  ngOnInit(): void {
    this.sub.add(
      combineLatest([
        this.route.paramMap,
        this.authService.authInitialized$.pipe(filter((ready) => ready)),
        this.authService.user$,
      ]).subscribe(async ([params, , user]) => {
        const nextSlug = this.tenantService.normalizeSlug(params.get('slug'));
        this.slug.set(nextSlug);

        if (!user) {
          this.details.set(null);
          this.viewState.set('unauthorized');
          this.isLoading.set(false);
          return;
        }

        await this.loadAdmin(nextSlug);
      }),
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  async reload(): Promise<void> {
    await this.loadAdmin(this.slug());
  }

  async signIn(): Promise<void> {
    await this.authService.startGoogleSignIn(`/${this.slug()}/admin`);
  }

  async signOut(): Promise<void> {
    await this.authService.logout();
    this.details.set(null);
    this.viewState.set('unauthorized');
  }

  async togglePublish(): Promise<void> {
    const site = this.details();
    if (!site) return;

    this.isSaving.set(true);
    this.feedbackMessage.set('');
    try {
      await this.tenantService.updatePublishState(site.websiteId, !site.isPublished, site.websiteSlug);
      await this.loadAdmin(site.websiteSlug);
      this.feedbackType.set('success');
      this.feedbackMessage.set(
        !site.isPublished ? 'Website published successfully.' : 'Website unpublished.',
      );
    } catch (err: any) {
      this.feedbackType.set('error');
      this.feedbackMessage.set(err?.error?.message || 'Failed to update publish state.');
    } finally {
      this.isSaving.set(false);
    }
  }

  async saveSlug(): Promise<void> {
    const site = this.details();
    if (!site || !this.slugInput.trim()) return;

    this.isSaving.set(true);
    this.feedbackMessage.set('');
    try {
      const updated = await this.tenantService.updateWebsiteSlug(
        site.websiteId,
        this.slugInput.trim(),
        site.websiteSlug,
      );
      this.feedbackType.set('success');
      this.feedbackMessage.set(`Website slug updated to /${updated.websiteSlug}.`);
      if (updated.websiteSlug !== site.websiteSlug) {
        await this.router.navigate(['/', updated.websiteSlug, 'admin'], { replaceUrl: true });
      } else {
        await this.loadAdmin(updated.websiteSlug);
      }
    } catch (err: any) {
      this.feedbackType.set('error');
      this.feedbackMessage.set(err?.error?.message || 'Failed to update website slug.');
    } finally {
      this.isSaving.set(false);
    }
  }

  private async loadAdmin(slug: string): Promise<void> {
    this.isLoading.set(true);
    const result = await this.tenantService.resolveCustomerAdmin(slug);
    if (result.status === 'authorized') {
      this.details.set(result.data);
      this.slugInput = result.data.websiteSlug;
      this.viewState.set('authorized');
      this.statusMessage.set('');
    } else {
      this.details.set(null);
      this.viewState.set(result.status);
      this.statusMessage.set(result.message);
    }
    this.isLoading.set(false);
  }
}
