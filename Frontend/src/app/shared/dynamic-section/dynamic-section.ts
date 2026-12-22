import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CarouselModule } from 'primeng/carousel';

import {
  ContactFormField,
  ContactSectionConfig,
  WebsiteSection,
  HeroSlide,
} from '../../core/models/website.models';
import { ImageValidatorService } from '../../core/services/image-validator.service';

@Component({
  selector: 'app-dynamic-section',
  imports: [CommonModule, FormsModule, RouterLink, CarouselModule],
  templateUrl: './dynamic-section.html',
  styleUrl: './dynamic-section.scss',
})
export class DynamicSectionComponent {
  private _section!: WebsiteSection;

  @Input({ required: true })
  set section(section: WebsiteSection) {
    this._section = section;
    if (section?.imageUrl) {
      this.validateSectionImage();
    } else {
      this.isImageValid.set(false);
    }
    this.updateContactMapUrls();
  }

  get section(): WebsiteSection {
    return this._section;
  }

  @Output() sectionAction = new EventEmitter<string>();

  readonly formStatus = signal('');
  readonly openFaq = signal(0);
  readonly isImageValid = signal(false);
  readonly contactMapSafeUrl = signal<SafeResourceUrl | null>(null);
  readonly contactExternalMapUrl = signal<string | null>(null);

  readonly cardsResponsiveOptions = [
    { breakpoint: '1024px', numVisible: 2, numScroll: 1 },
    { breakpoint: '640px', numVisible: 1, numScroll: 1 },
  ];

  constructor(
    private readonly imageValidator: ImageValidatorService,
    private readonly sanitizer: DomSanitizer,
  ) {}

  getContactConfig(): ContactSectionConfig {
    const cfg = this.section?.contactConfig;
    const defaultFields: ContactFormField[] = [
      { id: 'name', label: 'Name', type: 'text', placeholder: 'Your name', required: true, readonly: false },
      { id: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com', required: true, readonly: false },
      { id: 'message', label: 'Message', type: 'textarea', placeholder: 'Tell us about your project', required: true, readonly: false },
    ];
    return {
      viewStyle: cfg?.viewStyle || 'split',
      showMap: cfg?.showMap !== false,
      mapTitle: cfg?.mapTitle || 'Our Location',
      mapAddress: cfg?.mapAddress || '',
      mapEmbedUrl: cfg?.mapEmbedUrl || '',
      fields: cfg?.fields && cfg.fields.length > 0 ? cfg.fields : defaultFields,
    };
  }

  private updateContactMapUrls(): void {
    const cfg = this.getContactConfig();
    if (!cfg.showMap) {
      this.contactMapSafeUrl.set(null);
      this.contactExternalMapUrl.set(null);
      return;
    }

    let customUrl = (cfg.mapEmbedUrl || '').trim();
    const iframeSrcMatch = customUrl.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i);
    if (iframeSrcMatch?.[1]) {
      customUrl = iframeSrcMatch[1].trim();
    }
    const address = (cfg.mapAddress || '').trim();
    const isShortShareLink =
      /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\b/i.test(customUrl);

    if (customUrl && (customUrl.startsWith('https://') || customUrl.startsWith('http://'))) {
      this.contactExternalMapUrl.set(customUrl);
      if (!isShortShareLink) {
        const embeddable = this.toEmbeddableMapUrl(customUrl);
        if (embeddable) {
          this.contactMapSafeUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(embeddable));
          return;
        }
      }
    } else if (address) {
      this.contactExternalMapUrl.set(
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
      );
    } else {
      this.contactExternalMapUrl.set(null);
    }

    if (address) {
      const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
      this.contactMapSafeUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl));
      return;
    }

    this.contactMapSafeUrl.set(null);
  }

  private toEmbeddableMapUrl(url: string): string | null {
    if (/\/maps\/embed/i.test(url) || /[?&]output=embed\b/i.test(url)) {
      return url;
    }
    try {
      const parsed = new URL(url);
      const q = parsed.searchParams.get('q') || parsed.searchParams.get('query');
      if (q) {
        return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
      }
      const coordsMatch = parsed.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (coordsMatch) {
        return `https://maps.google.com/maps?q=${coordsMatch[1]},${coordsMatch[2]}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
      }
      const placeMatch = parsed.pathname.match(/\/maps\/place\/([^/]+)/i);
      if (placeMatch) {
        const placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
        return `https://maps.google.com/maps?q=${encodeURIComponent(placeName)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
      }
    } catch {
      return null;
    }
    return null;
  }

  getContactMapUrl(): SafeResourceUrl | null {
    return this.contactMapSafeUrl();
  }

  parseSelectOptions(options?: string): string[] {
    return (options || '')
      .split(',')
      .map((opt) => opt.trim())
      .filter((opt) => opt.length > 0);
  }

  private validateSectionImage(): void {
    if (!this.section?.imageUrl) {
      this.isImageValid.set(false);
      return;
    }

    this.imageValidator
      .validateImageUrl(this.section.imageUrl)
      .then((isValid: boolean) => {
        this.isImageValid.set(isValid);
      })
      .catch(() => {
        this.isImageValid.set(false);
      });
  }

  submitContact(): void {
    this.formStatus.set('Thanks. Your message has been captured for the DySi team.');
  }

  ratingArray(rating = 5): number[] {
    return Array.from({ length: Math.max(0, rating) });
  }

  getOverlayOpacity(): number {
    const transparency = this.section?.bgTransparency !== undefined ? this.section.bgTransparency : 22;
    return (100 - transparency) / 100;
  }

  slideStyles(slide: HeroSlide): Record<string, string> {
    return {
      'background-image': `url('${slide.imageUrl}')`,
      'background-size': 'cover',
      'background-position': 'center',
      'background-repeat': 'no-repeat'
    };
  }

  sectionStyles(section: WebsiteSection): Record<string, string> {
    const styles: Record<string, string> = {
      'background-color': section.backgroundColor || '',
      color: section.textColor || '',
      'font-family': section.fontFamily || '',
      'font-size': section.fontSize || '',
    };

    // Calculate transparency for overlay
    const transparency = section.bgTransparency !== undefined ? section.bgTransparency : 22;
    const opacity = (100 - transparency) / 100;
    styles['--overlay-opacity'] = String(opacity);

    // Apply background image if valid
    if (this.isImageValid() && section.imageUrl) {
      styles['background-image'] = `url('${section.imageUrl}')`;
      styles['background-size'] = 'cover';
      styles['background-position'] = 'center';
      styles['background-repeat'] = 'no-repeat';
      styles['transition'] = 'background-image 0.3s ease-in-out, background-color 0.3s ease-in-out';
    } else {
      styles['transition'] = 'background-image 0.3s ease-in-out, background-color 0.3s ease-in-out';
    }

    return styles;
  }
}
