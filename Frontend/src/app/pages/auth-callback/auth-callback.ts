import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-auth-callback',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="auth-callback-page">
      <div class="auth-callback-card">
        @if (errorMessage()) {
          <div class="auth-callback-icon auth-callback-icon--error">
            <i class="fa-solid fa-circle-exclamation"></i>
          </div>
          <h1>Sign-In Failed</h1>
          <p>{{ errorMessage() }}</p>
          <div class="auth-callback-actions">
            <button type="button" class="btn btn--primary" (click)="retrySignIn()">
              Try Again with Google
            </button>
            <a routerLink="/official" class="btn btn--secondary">Return Home</a>
          </div>
        } @else {
          <div class="auth-callback-spinner" aria-label="Signing in"></div>
          <h1>Completing Google Sign-In</h1>
          <p>Verifying your account with DySi...</p>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .auth-callback-page {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
        background: var(--bg, #f7f9ff);
        color: var(--text, #172033);
      }
      .auth-callback-card {
        width: 100%;
        max-width: 440px;
        padding: 2.5rem 2rem;
        border-radius: var(--radius, 18px);
        background: var(--surface-solid, #ffffff);
        border: 1px solid var(--border, rgba(52, 76, 140, 0.12));
        box-shadow: var(--shadow-md, 0 1rem 2.4rem rgba(30, 41, 59, 0.12));
        text-align: center;
      }
      .auth-callback-spinner {
        width: 44px;
        height: 44px;
        margin: 0 auto 1.25rem;
        border-radius: 50%;
        border: 3px solid rgba(37, 99, 235, 0.18);
        border-top-color: var(--primary, #2563eb);
        animation: dysi-spin 0.8s linear infinite;
      }
      @keyframes dysi-spin {
        to {
          transform: rotate(360deg);
        }
      }
      .auth-callback-icon--error {
        font-size: 2.5rem;
        color: #dc2626;
        margin-bottom: 1rem;
      }
      h1 {
        margin: 0 0 0.5rem;
        font-size: 1.4rem;
      }
      p {
        margin: 0 0 1.5rem;
        color: var(--muted, #62708a);
      }
      .auth-callback-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        justify-content: center;
      }
    `,
  ],
})
export class AuthCallbackComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly errorMessage = signal('');

  async ngOnInit(): Promise<void> {
    const query = this.route.snapshot.queryParamMap;
    const oauthError = query.get('error');
    if (oauthError) {
      this.errorMessage.set(
        oauthError === 'access_denied'
          ? 'Google Sign-In was cancelled.'
          : `Google Sign-In error: ${oauthError}`,
      );
      return;
    }

    const code = query.get('code');
    const state = query.get('state');
    if (!code || !state) {
      this.errorMessage.set('Missing Google authorization response. Please try signing in again.');
      return;
    }

    try {
      const returnUrl = await this.authService.handleGoogleCallback(code, state);
      await this.router.navigateByUrl(returnUrl, { replaceUrl: true });
    } catch (err: any) {
      console.error('Google OAuth callback failed:', err);
      this.errorMessage.set(
        err?.error?.message || err?.message || 'Unable to complete Google Sign-In. Please try again.',
      );
    }
  }

  async retrySignIn(): Promise<void> {
    this.errorMessage.set('');
    try {
      await this.authService.startGoogleSignIn('/official/profile');
    } catch (err: any) {
      this.errorMessage.set(err?.message || 'Could not start Google Sign-In.');
    }
  }
}
