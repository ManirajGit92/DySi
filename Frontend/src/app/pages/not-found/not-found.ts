import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="not-found-page">
      <div class="not-found-card">
        <div class="not-found-code">404</div>
        <h1>Website Not Found</h1>
        <p>
          The website or page you requested could not be found. Please check the URL spelling and try again.
        </p>
        <div class="not-found-actions">
          <a routerLink="/official" class="btn btn--primary">Visit DySi Official</a>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .not-found-page {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
        background: var(--bg, #f7f9ff);
        color: var(--text, #172033);
      }
      .not-found-card {
        width: 100%;
        max-width: 480px;
        padding: 3rem 2rem;
        border-radius: var(--radius, 18px);
        background: var(--surface-solid, #ffffff);
        border: 1px solid var(--border, rgba(52, 76, 140, 0.12));
        box-shadow: var(--shadow-md, 0 1rem 2.4rem rgba(30, 41, 59, 0.12));
        text-align: center;
      }
      .not-found-code {
        font-size: 4rem;
        font-weight: 800;
        line-height: 1;
        margin-bottom: 0.75rem;
        background: var(--gradient-primary, linear-gradient(135deg, #2563eb, #7c3aed));
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
      }
      h1 {
        margin: 0 0 0.75rem;
        font-size: 1.6rem;
      }
      p {
        margin: 0 0 1.75rem;
        color: var(--muted, #62708a);
      }
      .not-found-actions {
        display: flex;
        justify-content: center;
      }
    `,
  ],
})
export class NotFoundComponent {}
