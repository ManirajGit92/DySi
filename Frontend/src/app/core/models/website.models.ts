import { Timestamp } from '@angular/fire/firestore';

export type LayoutType =
  | 'hero'
  | 'about'
  | 'services'
  | 'team'
  | 'testimonials'
  | 'contact'
  | 'faq'
  | 'gallery'
  | 'default';

export interface MenuDropdownItem {
  title: string;
  routeKey: string;
}

export interface MenuItem {
  id?: string;
  ownerUid?: string;
  title: string;
  routeKey: string;
  order: number;
  isVisible: boolean;
  sectionId: string;
  children?: MenuDropdownItem[];
}

export interface HeroSlide {
  id: string;
  imageUrl: string;
  title: string;
  subtitle?: string;
  description?: string;
  buttonText?: string;
  buttonLink?: string;
  textPosition?: 'left' | 'center' | 'right';
}

export type ContactViewStyle = 'split' | 'stacked' | 'centered' | 'cards-top';

export type ContactFieldType = 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'readonly';

export interface ContactFormField {
  id: string;
  label: string;
  type: ContactFieldType;
  placeholder?: string;
  defaultValue?: string;
  required?: boolean;
  readonly?: boolean;
  options?: string;
}

export interface ContactSectionConfig {
  viewStyle: ContactViewStyle;
  showMap: boolean;
  mapTitle?: string;
  mapAddress?: string;
  mapEmbedUrl?: string;
  fields: ContactFormField[];
}

export interface WebsiteSection {
  id?: string;
  ownerUid?: string;
  sectionId: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  buttonText: string;
  buttonLink: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  fontSize: string;
  layoutType: LayoutType;
  isDarkSection: boolean;
  isVisible: boolean;
  order: number;
  cards: ContentCard[];
  faqs: FaqItem[];
  gallery: string[];
  bgTransparency?: number;
  slides?: HeroSlide[];
  contactConfig?: ContactSectionConfig;
  createdDate?: Date | Timestamp;
  updatedDate?: Date | Timestamp;
}

export interface ContentCard {
  icon: string;
  title: string;
  subtitle?: string;
  description: string;
  imageUrl?: string;
  link?: string;
  meta?: string;
  rating?: number;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ThemeSettings {
  id?: string;
  ownerUid?: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  buttonColor: string;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  letterSpacing: string;
  lineHeight: string;
  sectionSpacing: string;
  borderRadius: string;
  cardShadow: string;
  containerWidth: string;
  showHeader: boolean;
  showTopNavMenu: boolean;
  themeMode: 'light' | 'dark' | 'auto';
}

export interface FooterSettings {
  id?: string;
  ownerUid?: string;
  description: string;
  importantLinks: FooterLink[];
  socialLinks: FooterLink[];
  copyright: string;
}

export interface FooterLink {
  label: string;
  url: string;
  icon?: string;
}

export type HeaderMenuOption = 'full-width' | 'no-full-width' | 'no-header';

export interface CustomPageItem {
  id: string;
  name: string;
  routeSlug: string;
  html: string;
  css: string;
  js: string;
  isPublished?: boolean;
  updatedAt?: string;
}

export interface HeaderSettings {
  id?: string;
  ownerUid?: string;
  logoUrl: string;
  websiteName: string;
  logoAlt?: string;
  logoWidth?: string;
  logoHeight?: string;
  headerWidth?: string;
  headerMenuOption?: HeaderMenuOption;
  menuDropdowns?: Record<string, MenuDropdownItem[]>;
  menuRoutes?: Record<string, string>;
  customPages?: CustomPageItem[];
}
