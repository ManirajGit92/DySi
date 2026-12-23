import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject, Observable, firstValueFrom, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthSessionResponse, AuthUser, normalizeAuthUser } from '../models/auth.models';

const STORAGE_ACCESS_TOKEN = 'dysi_access_token';
const STORAGE_REFRESH_TOKEN = 'dysi_refresh_token';
const STORAGE_EXPIRES_AT = 'dysi_token_expires_at';
const STORAGE_PKCE_STATE = 'dysi_google_pkce';

interface PkceSession {
  codeVerifier: string;
  state: string;
  nonce: string;
  returnUrl: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly authEndpoint = `${environment.apiBaseUrl}/auth`;

  private readonly userSubject = new BehaviorSubject<AuthUser | null>(null);
  readonly user$: Observable<AuthUser | null> = this.userSubject.asObservable();

  private readonly authInitializedSubject = new BehaviorSubject<boolean>(false);
  readonly authInitialized$: Observable<boolean> = this.authInitializedSubject.asObservable();

  readonly isAdmin$: Observable<boolean> = this.user$.pipe(
    map((u) => Boolean(u && !u.isRestricted && (u.isAdmin || u.isSuperAdmin))),
  );
  readonly isSuperAdmin$: Observable<boolean> = this.user$.pipe(
    map((u) => Boolean(u && !u.isRestricted && u.isSuperAdmin)),
  );
  readonly isRestricted$: Observable<boolean> = this.user$.pipe(
    map((u) => Boolean(u?.isRestricted)),
  );

  readonly currentUserSignal = signal<AuthUser | null>(null);

  private refreshInFlight: Promise<string | null> | null = null;

  get currentUser(): AuthUser | null {
    return this.userSubject.value;
  }

  getAccessToken(): string | null {
    return localStorage.getItem(STORAGE_ACCESS_TOKEN);
  }

  async refreshCurrentUser(): Promise<AuthUser | null> {
    if (!this.getAccessToken()) return null;
    try {
      const rawUser = await firstValueFrom(
        this.http.get<Omit<AuthUser, 'uid' | 'photoURL' | 'providerData'>>(`${this.authEndpoint}/me`),
      );
      const normalized = normalizeAuthUser(rawUser);
      this.setSessionUser(normalized);
      return normalized;
    } catch {
      return this.currentUser;
    }
  }

  isTokenExpiringSoon(): boolean {
    const raw = localStorage.getItem(STORAGE_EXPIRES_AT);
    if (!raw) return false;
    const expiresMs = new Date(raw).getTime();
    return Number.isFinite(expiresMs) && expiresMs - Date.now() < 60_000;
  }

  async initialize(): Promise<void> {
    const token = this.getAccessToken();
    const refreshToken = localStorage.getItem(STORAGE_REFRESH_TOKEN);

    if (!token && !refreshToken) {
      this.setSessionUser(null);
      this.authInitializedSubject.next(true);
      return;
    }

    try {
      if (!token || this.isTokenExpiringSoon()) {
        const refreshed = await this.refreshSession();
        if (!refreshed) {
          this.clearSession();
          return;
        }
      }

      const rawUser = await firstValueFrom(
        this.http.get<Omit<AuthUser, 'uid' | 'photoURL' | 'providerData'>>(`${this.authEndpoint}/me`),
      );
      this.setSessionUser(normalizeAuthUser(rawUser));
    } catch {
      // Try one refresh if access token expired
      const refreshed = await this.refreshSession();
      if (!refreshed) {
        this.clearSession();
      }
    } finally {
      this.authInitializedSubject.next(true);
    }
  }

  /**
   * Starts Google OAuth 2.0 Authorization Code Flow with PKCE.
   */
  async startGoogleSignIn(returnUrl?: string): Promise<void> {
    const config = await firstValueFrom(
      this.http.get<{ clientId: string }>(`${this.authEndpoint}/google/config`),
    );

    if (!config?.clientId) {
      throw new Error('Google OAuth Client ID is not configured on the server.');
    }

    const codeVerifier = this.generateRandomUrlSafeString(64);
    const codeChallenge = await this.sha256Base64Url(codeVerifier);
    const state = this.generateRandomUrlSafeString(32);
    const nonce = this.generateRandomUrlSafeString(32);
    const redirectUri = `${window.location.origin}/auth/google/callback`;

    const pkce: PkceSession = {
      codeVerifier,
      state,
      nonce,
      returnUrl: returnUrl || '/official/profile',
    };
    sessionStorage.setItem(STORAGE_PKCE_STATE, JSON.stringify(pkce));

    const params = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      prompt: 'select_account',
    });

    window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  /**
   * Completes the Google OAuth callback by exchanging the authorization code with the .NET backend.
   */
  async handleGoogleCallback(code: string, returnedState: string): Promise<string> {
    const rawPkce = sessionStorage.getItem(STORAGE_PKCE_STATE);
    sessionStorage.removeItem(STORAGE_PKCE_STATE);

    if (!rawPkce) {
      throw new Error('Authentication session expired or missing. Please try signing in again.');
    }

    const pkce = JSON.parse(rawPkce) as PkceSession;
    if (!pkce.state || pkce.state !== returnedState) {
      throw new Error('OAuth state validation failed. Please try signing in again.');
    }

    const redirectUri = `${window.location.origin}/auth/google/callback`;

    const session = await firstValueFrom(
      this.http.post<AuthSessionResponse>(`${this.authEndpoint}/google`, {
        code,
        codeVerifier: pkce.codeVerifier,
        redirectUri,
        nonce: pkce.nonce,
      }),
    );

    this.applySession(session);
    this.authInitializedSubject.next(true);

    const safeReturn =
      pkce.returnUrl && pkce.returnUrl.startsWith('/') && !pkce.returnUrl.startsWith('/auth/')
        ? pkce.returnUrl
        : '/official/profile';
    return safeReturn;
  }

  async refreshSession(): Promise<string | null> {
    if (this.refreshInFlight) {
      return this.refreshInFlight;
    }

    const refreshToken = localStorage.getItem(STORAGE_REFRESH_TOKEN);
    if (!refreshToken) {
      return null;
    }

    this.refreshInFlight = (async () => {
      try {
        const session = await firstValueFrom(
          this.http.post<AuthSessionResponse>(`${this.authEndpoint}/refresh`, { refreshToken }),
        );
        this.applySession(session);
        return session.accessToken;
      } catch {
        this.clearSession();
        return null;
      } finally {
        this.refreshInFlight = null;
      }
    })();

    return this.refreshInFlight;
  }

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem(STORAGE_REFRESH_TOKEN);
    this.clearSession();

    if (refreshToken) {
      try {
        await firstValueFrom(this.http.post(`${this.authEndpoint}/logout`, { refreshToken }));
      } catch {
        // Best-effort server revocation
      }
    }
  }

  private applySession(session: AuthSessionResponse): void {
    localStorage.setItem(STORAGE_ACCESS_TOKEN, session.accessToken);
    localStorage.setItem(STORAGE_REFRESH_TOKEN, session.refreshToken);
    localStorage.setItem(STORAGE_EXPIRES_AT, session.expiresAt);
    this.setSessionUser(normalizeAuthUser(session.user));
  }

  private clearSession(): void {
    localStorage.removeItem(STORAGE_ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_EXPIRES_AT);
    this.setSessionUser(null);
  }

  private setSessionUser(user: AuthUser | null): void {
    this.userSubject.next(user);
    this.currentUserSignal.set(user);
  }

  private generateRandomUrlSafeString(byteLength: number): string {
    const bytes = new Uint8Array(byteLength);
    window.crypto.getRandomValues(bytes);
    return this.base64UrlEncode(bytes);
  }

  private async sha256Base64Url(input: string): Promise<string> {
    const data = new TextEncoder().encode(input);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return this.base64UrlEncode(new Uint8Array(digest));
  }

  private base64UrlEncode(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
}
