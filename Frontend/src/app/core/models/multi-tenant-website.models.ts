export interface PublicWebsiteSummary {
  websiteId: number;
  projectRequestId: number | null;
  businessName: string;
  businessType: string;
  websiteSlug: string;
  primaryDomain: string;
  templateName: string;
  primaryColor: string;
  status: string;
  isPublished: boolean;
}

export interface ApiWebsiteMenu {
  id: number;
  title: string;
  routeKey: string;
  sectionKey: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface ApiWebsiteSection {
  id: number;
  sectionKey: string;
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
  layoutType: string;
  isDarkSection: boolean;
  isVisible: boolean;
  sortOrder: number;
  bgTransparency?: number | null;
  cardsJson?: string | null;
  faqsJson?: string | null;
  galleryJson?: string | null;
  slidesJson?: string | null;
}

export interface ApiWebsiteCustomPage {
  id: number;
  name: string;
  routeSlug: string;
  html: string;
  css: string;
  js: string;
  isPublished: boolean;
  ownerUserId?: number | null;
  websiteId?: number | null;
  updatedAt?: string | null;
}

export interface PublicWebsitePagesPayload {
  website: PublicWebsiteSummary;
  menus: ApiWebsiteMenu[];
  sections: ApiWebsiteSection[];
  customPages?: ApiWebsiteCustomPage[];
  settings: {
    themeSettingsJson?: string | null;
    headerSettingsJson?: string | null;
    footerSettingsJson?: string | null;
  } | null;
}

export interface CustomerAdminDetails {
  websiteId: number;
  projectRequestId: number | null;
  businessName: string;
  businessType: string;
  websiteSlug: string;
  primaryDomain: string;
  templateName: string;
  primaryColor: string;
  status: string;
  isPublished: boolean;
  isPubliclyAccessible: boolean;
  domainStatus: string;
  menuCount: number;
  sectionCount: number;
  createdAt: string;
  updatedAt: string | null;
}

export type WebsiteResolutionState =
  | { status: 'available'; data: PublicWebsitePagesPayload }
  | { status: 'unavailable'; message: string }
  | { status: 'not-found'; message: string }
  | { status: 'error'; message: string };

export type CustomerAdminResolutionState =
  | { status: 'authorized'; data: CustomerAdminDetails }
  | { status: 'unauthorized'; message: string }
  | { status: 'forbidden'; message: string }
  | { status: 'not-found'; message: string }
  | { status: 'error'; message: string };
