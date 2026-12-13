---
name: dysi-ui-ux-design
description: >-
  Guides UI/UX design and implementation in the DySi Angular frontend using PrimeNG
  (Aura), PrimeFlex, and existing SCSS design tokens. Covers responsive layouts,
  reusable components, accessibility, and loading/empty/success/error states while
  preserving existing design conventions. Use when designing or updating DySi UI.
---

# DySi UI/UX Design

## Purpose

Maintain a cohesive, professional, accessible, and responsive website-builder experience across the DySi official site, customer-hosted websites (`/{slug}/*`), and admin/super-admin dashboards while preserving existing design conventions unless a redesign is explicitly approved.

## When to Use This Skill

- Designing or updating page layouts, dashboards, forms, modals, tables, or navigation bars.
- Creating or extending reusable UI components in `Frontend/src/app/shared/` or `Frontend/src/app/components/`.
- Implementing customer website templates, dynamic sections, or 404/restricted site views.
- Improving responsiveness, accessibility (a11y), or loading/empty/success/error UX states.

## Required Project Context

- **Design System & Libraries:**
  - PrimeNG `^21.1.8` with `@primeng/themes` Aura preset (`Frontend/src/app/app.config.ts`, `darkModeSelector: false`).
  - PrimeFlex `^4.0.0` utility classes and PrimeIcons `^7.0.0` (imported in `Frontend/src/styles.scss`).
  - Global CSS custom properties in `Frontend/src/styles.scss` (`--bg`, `--surface`, `--surface-solid`, `--text`, `--muted`, `--border`, `--primary`, `--secondary`, `--accent`, `--gradient-primary`, `--button-color`, `--app-font-family`, `--radius`, `--container-width`, `--shadow-sm/md/lg`), with `:root[data-theme='dark']` support via `ThemeService`.
- **Reusable UI Components Already in Repo:**
  - `Frontend/src/app/shared/dynamic-section/` — renders CMS `WebsiteSection` layouts (`hero`, `about`, `services`, `team`, `testimonials`, `contact`, `faq`, `gallery`, `default`).
  - `Frontend/src/app/shared/confirm-dialog/` — confirmation dialog component.
  - `Frontend/src/app/shared/u2-assistant/` — assistant widget.
  - `Frontend/src/app/components/` — `header/`, `footer/`, `home/`, `about/`, `services/`, `team/`, `contact/`, `feedback/`.
  - `Frontend/src/app/gym/components/` — reusable dashboard widgets (`gym-stat-card`, `gym-data-table`, `gym-empty-state`, `gym-modal`, `gym-layout`, `gym-sidebar`, `gym-header`).
  - `Frontend/src/app/pages/super-admin/project-requirements/` — reference pattern for admin KPI cards, filterable tables, detail tabs, modals, and toast feedback.

## Step-by-Step Implementation Guidelines

1. **Preserve Existing Visual Language:**
   - Inspect neighboring pages and `Frontend/src/styles.scss` before designing a new view.
   - Reuse CSS custom properties (`var(--primary)`, `var(--surface)`, `var(--text)`, `var(--border)`, `var(--radius)`) so light/dark and tenant themes apply seamlessly.
   - Do not redesign existing official DySi pages or admin dashboards unless explicitly requested and approved.
2. **Reuse PrimeNG & Shared Components:**
   - Prefer existing shared components (`ConfirmDialog`, `DynamicSectionComponent`, PrimeNG components) over reinventing dialogs, tables, dropdowns, or carousels.
   - Extract genuinely shared UI patterns into `Frontend/src/app/shared/` with clean `@Input()` / `@Output()` (or signal `input()` / `output()`) contracts.
3. **Design All Five UI States Explicitly:**
   - **Loading state:** Show skeleton loaders, subtle spinners, or disabled button states (`isLoading()` / `isSubmitting()`). Avoid layout shift.
   - **Empty state:** Provide clear explanation and a primary next action (e.g., "No project requests match your filter" or "Create your first section").
   - **Success state:** Provide clear, non-blocking toast or inline confirmation feedback (matching `ProjectRequirementsComponent` toast patterns or PrimeNG `Toast`).
   - **Error state:** Display actionable, user-friendly messages with a retry option where applicable (never show raw HTTP stack traces).
   - **Not Found (404) / Restricted state:** For unknown or unpublished `/{slug}` URLs, render a clean, branded 404 page with no broken header/footer and no unintended redirect to `/official`.
4. **Build Mobile-First Responsive Layouts:**
   - Ensure layouts adapt cleanly across mobile (`< 640px`), tablet (`640px–1024px`), and desktop (`> 1024px`).
   - Wrap wide admin tables in horizontal scroll containers or switch to card layouts on narrow screens; prevent horizontal page overflow (`overflow-x: hidden`).
5. **Enforce Accessibility (a11y):**
   - Use semantic HTML (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`, `<button>` for actions, `<a>` for navigation).
   - Associate every form input with a `<label for="...">` and clear validation feedback (`aria-invalid`, `aria-describedby`).
   - Add `aria-label` to icon-only buttons, ensure visible keyboard focus rings, and maintain readable color contrast in both light and dark themes.
   - Provide meaningful `alt` attributes for images (and handle invalid/missing image URLs gracefully via `ImageValidatorService` or fallbacks).

## Coding Standards

- Keep component styles scoped in component `.scss` files; only add truly global tokens/utilities to `Frontend/src/styles.scss`.
- Avoid `!important` overrides unless strictly required to override third-party PrimeNG styles cleanly.
- Use consistent spacing scale and typography tokens (`--app-font-family`, `--app-font-size`, `--app-line-height`, `--radius`).
- Keep templates readable with Angular control flow (`@if`, `@for ... track`, `@switch`).

## Validation and Testing Steps

1. **Build & Style Check:**
   - Run `npm run build` in `Frontend/` to confirm SCSS compiles cleanly with no budget or syntax errors.
2. **Visual & Responsive Check:**
   - Verify desktop, tablet, and mobile viewports (no clipped text, overlapping headers, or horizontal scrollbars).
   - Verify light and dark theme readability if the view uses global theme tokens.
3. **Interaction & State Check:**
   - Test loading, empty, validation error, API failure, and success states.
   - Test keyboard navigation (`Tab`, `Enter`, `Escape` on modals/dropdowns).

## Common Mistakes to Avoid

- Hardcoding hex colors in component SCSS instead of using theme CSS variables, breaking dark mode or tenant branding.
- Forgetting loading/error/empty states, leaving blank white screens when APIs fail or return `[]`.
- Using clickable `<div>` elements instead of `<button>` or `<a>`, breaking keyboard accessibility.
- Redesigning untouched parts of the official site or admin dashboard without approval.
- Ignoring mobile responsiveness on admin tables, modals, and customer website headers.
