import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  CustomerAdminDetails,
  CustomerAdminResolutionState,
  PublicWebsitePagesPayload,
  PublicWebsiteSummary,
  WebsiteResolutionState,
} from '../models/multi-tenant-website.models';

@Injectable({ providedIn: 'root' })
export class MultiTenantWebsiteService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/websites`;

  // Per-slug in-memory cache to avoid duplicate API calls when navigating between pages of the same website
  private readonly pagesCache = new Map<string, WebsiteResolutionState>();

  normalizeSlug(raw: string | null | undefined): string {
    return (raw || '').trim().toLowerCase();
  }

  invalidateCache(slug?: string): void {
    if (slug) {
      this.pagesCache.delete(this.normalizeSlug(slug));
    } else {
      this.pagesCache.clear();
    }
  }

  async resolveSummary(slug: string): Promise<PublicWebsiteSummary | null> {
    const normalized = this.normalizeSlug(slug);
    if (!normalized) return null;
    try {
      const res = await firstValueFrom(
        this.http.get<{ success: boolean; data: PublicWebsiteSummary }>(
          `${this.baseUrl}/slug/${encodeURIComponent(normalized)}`,
        ),
      );
      return res?.success ? res.data : null;
    } catch {
      return null;
    }
  }

  async resolveWebsitePages(slug: string, forceRefresh = false): Promise<WebsiteResolutionState> {
    const normalized = this.normalizeSlug(slug);
    if (!normalized) {
      return { status: 'not-found', message: 'Website not found.' };
    }

    if (!forceRefresh && this.pagesCache.has(normalized)) {
      return this.pagesCache.get(normalized)!;
    }

    try {
      const res = await firstValueFrom(
        this.http.get<{ success: boolean; data: PublicWebsitePagesPayload }>(
          `${this.baseUrl}/slug/${encodeURIComponent(normalized)}/pages`,
        ),
      );

      if (res?.success && res.data) {
        const result: WebsiteResolutionState = { status: 'available', data: res.data };
        this.pagesCache.set(normalized, result);
        return result;
      }

      return { status: 'not-found', message: 'Website not found.' };
    } catch (err) {
      if (err instanceof HttpErrorResponse) {
        const code = err.error?.code as string | undefined;
        const msg = err.error?.message as string | undefined;
        if (err.status === 404 && code === 'UNAVAILABLE') {
          return {
            status: 'unavailable',
            message: msg || 'This website is not currently available.',
          };
        }
        if (err.status === 404) {
          return { status: 'not-found', message: msg || 'Website not found.' };
        }
      }
      return {
        status: 'error',
        message: 'Unable to load website right now. Please try again shortly.',
      };
    }
  }

  async resolveCustomerAdmin(slug: string): Promise<CustomerAdminResolutionState> {
    const normalized = this.normalizeSlug(slug);
    if (!normalized) {
      return { status: 'not-found', message: 'Website not found.' };
    }

    try {
      const res = await firstValueFrom(
        this.http.get<{ success: boolean; data: CustomerAdminDetails }>(
          `${this.baseUrl}/slug/${encodeURIComponent(normalized)}/admin`,
        ),
      );
      if (res?.success && res.data) {
        return { status: 'authorized', data: res.data };
      }
      return { status: 'not-found', message: 'Website not found.' };
    } catch (err) {
      if (err instanceof HttpErrorResponse) {
        const msg = err.error?.message as string | undefined;
        if (err.status === 401) {
          return { status: 'unauthorized', message: msg || 'Please sign in to access this admin dashboard.' };
        }
        if (err.status === 403) {
          return {
            status: 'forbidden',
            message: msg || 'Access denied. You are not authorized to manage this website.',
          };
        }
        if (err.status === 404) {
          return { status: 'not-found', message: msg || 'Website not found.' };
        }
      }
      return {
        status: 'error',
        message: 'Unable to reach the server. Please try again.',
      };
    }
  }

  async updatePublishState(websiteId: number, isPublished: boolean, slug: string): Promise<boolean> {
    const res = await firstValueFrom(
      this.http.patch<{ success: boolean; isPublished: boolean }>(
        `${this.baseUrl}/${websiteId}/publish`,
        { isPublished },
      ),
    );
    this.invalidateCache(slug);
    return res.isPublished;
  }

  async updateWebsiteSlug(
    websiteId: number,
    newSlug: string,
    oldSlug: string,
  ): Promise<{ websiteSlug: string; primaryDomain: string }> {
    const res = await firstValueFrom(
      this.http.patch<{ success: boolean; websiteSlug: string; primaryDomain: string }>(
        `${this.baseUrl}/${websiteId}/slug`,
        { websiteSlug: newSlug },
      ),
    );
    this.invalidateCache(oldSlug);
    this.invalidateCache(res.websiteSlug);
    return { websiteSlug: res.websiteSlug, primaryDomain: res.primaryDomain };
  }
}
