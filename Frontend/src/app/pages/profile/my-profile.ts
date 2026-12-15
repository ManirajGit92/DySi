import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription, firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  CreateWebsiteProjectRequestDto,
  UpdateWebsiteProjectRequestDto,
  WebsiteProjectRequestResponse,
} from '../../core/models/website-project-request.models';
import { WebsiteDataService } from '../../core/services/website-data.service';
import { WebsiteProjectRequestService } from '../../core/services/website-project-request.service';
import {
  PAYMENT_PLAN_OPTIONS,
  PaymentPlanOption,
  REQUIREMENT_SCENARIO_TEMPLATES,
  RequirementScenarioTemplate,
} from './requirement-templates.data';

export interface SupportChatMessage {
  id: string;
  sender: 'user' | 'ai' | 'team';
  senderName: string;
  text: string;
  time: string;
}

export interface SupportConversation {
  id: string;
  uid: string;
  title: string;
  status: 'open' | 'escalated' | 'resolved';
  icon: string;
  messages: SupportChatMessage[];
  updatedAt?: any;
}

export interface TemplateCatalogItem {
  id: string;
  name: string;
  themeId: string;
  category: string;
  style: 'Modern' | 'Minimal' | 'Bold' | 'Professional' | 'Creative';
  layout: 'Landing Page' | 'Multi-Page' | 'Storefront' | 'Booking';
  headline: string;
  subline: string;
  ctaLabel: string;
  ctaColor: string;
  imageUrl: string;
  tags: string[];
  popular?: boolean;
  description: string;
  accent: string;
  icon: string;
}

export interface ProjectReleaseItem {
  version: string;
  date: string;
  title: string;
  changes: string[];
  isCurrent?: boolean;
}

export type ProjectStatusType = 'Not Started' | 'In Progress' | 'Completed' | 'Upgrading';

export interface UserProjectItem {
  id: string;
  uid: string;
  name: string;
  domain: string;
  description: string;
  thumbnailUrl?: string;
  status: ProjectStatusType;
  startedDate: string;
  expectedCompletion: string;
  lastReleaseDate: string;
  latestFeature: string;
  releases: ProjectReleaseItem[];
  features: Array<{ label: string; done: boolean }>;
  notes: string;
  updatedAt?: any;
}

export interface ProjectRequirementItem {
  id: string;
  uid: string;
  title: string;
  businessType: string;
  primaryDomain: string;
  alternativeDomains: string[];
  projectDescription: string;
  expectedCompletionDate?: string;
  projectBudget?: string;
  selectedTemplate?: string;
  status: 'draft' | 'submitted' | 'approved';
  createdAt?: any;
  updatedAt?: any;
}

export interface UserProfileRequirement {
  uid?: string;
  projectName?: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  contactAddress: string;
  photoURL?: string;
  expectedCompletionDate: string;
  projectBudget: string;
  businessType: string;
  primaryDomain: string;
  alternativeDomains: string[];
  projectDescription: string;
  selectedTemplate: string;
  selectedPlan?: string;
  status: 'draft' | 'submitted';
  updatedAt?: unknown;
}

@Component({
  selector: 'app-my-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './my-profile.html',
  styleUrls: ['./my-profile.scss'],
})
export class MyProfileComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly websiteData = inject(WebsiteDataService);
  private readonly websiteProjectRequestApi = inject(WebsiteProjectRequestService);
  private readonly router = inject(Router);
  private readonly profileApiBase = `${environment.apiBaseUrl}/profile`;

  readonly user$ = this.websiteData.user$;
  readonly currentStep = signal<1 | 2 | 3 | 4>(1);
  readonly activeSidebarItem = signal<'profile' | 'requirements' | 'projects' | 'templates' | 'support'>('profile');
  readonly isPreviewMode = signal(false);
  readonly isTopMenuOpen = signal(false);
  readonly isSaving = signal(false);
  readonly statusMessage = signal('');
  readonly statusType = signal<'success' | 'error' | 'info'>('info');
  readonly customPhotoUrl = signal('');
  readonly currentUid = signal<string | null>(null);
  readonly signInProvider = signal<'google' | 'email'>('email');
  readonly submissionStatus = signal<'draft' | 'submitted'>('draft');
  readonly submittedProjectId = signal<number | null>(null);
  readonly submittedWebsiteSlug = signal<string | null>(null);
  readonly siteOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  // Requirement Scenario Templates & Payment Plans
  readonly requirementTemplates = REQUIREMENT_SCENARIO_TEMPLATES;
  readonly paymentPlans = PAYMENT_PLAN_OPTIONS;
  readonly showReqTemplateModal = signal(false);
  readonly reqTemplateTarget = signal<'profile' | 'requirement'>('profile');
  readonly reqTemplateSearch = signal('');
  readonly showColorfulPreviewModal = signal(false);
  readonly previewSource = signal<'profile' | 'requirement'>('profile');

  // Async uniqueness validation states (Project Name & Primary Domain)
  readonly projectNameStatus = signal<'idle' | 'checking' | 'valid' | 'taken' | 'invalid'>('idle');
  readonly projectNameMessage = signal('');
  readonly domainStatus = signal<'idle' | 'checking' | 'valid' | 'taken' | 'reserved' | 'invalid'>('idle');
  readonly domainMessage = signal('');

  private projectNameTimer?: ReturnType<typeof setTimeout>;
  private domainTimer?: ReturnType<typeof setTimeout>;

  readonly filteredReqTemplates = computed(() => {
    const q = this.reqTemplateSearch().toLowerCase().trim();
    if (!q) return this.requirementTemplates;
    return this.requirementTemplates.filter((t) =>
      [t.title, t.businessType, t.tagline, ...t.highlights].join(' ').toLowerCase().includes(q),
    );
  });

  readonly colorfulPreviewData = computed(() => {
    const isReq = this.previewSource() === 'requirement';
    const raw = this.profileForm.getRawValue();
    const text = isReq ? this.reqEditorDescription() : raw.projectDescription;
    const lines = (text || '').split('\n');
    const blocks: Array<{ type: 'heading' | 'bullet' | 'paragraph'; text: string; colorClass: string }> = [];
    const headingColors = ['prev-h--blue', 'prev-h--purple', 'prev-h--emerald', 'prev-h--amber', 'prev-h--rose'];
    let hIdx = 0;

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) continue;
      if (trimmed.startsWith('##')) {
        const clean = trimmed.replace(/^#+\s*/, '');
        blocks.push({ type: 'heading', text: clean, colorClass: headingColors[hIdx % headingColors.length] });
        hIdx++;
      } else if (/^[•\-*]\s+/.test(trimmed)) {
        blocks.push({ type: 'bullet', text: trimmed.replace(/^[•\-*]\s+/, ''), colorClass: 'prev-bullet' });
      } else if (trimmed.endsWith(':') && trimmed.length < 60) {
        blocks.push({ type: 'heading', text: trimmed.replace(/:$/, ''), colorClass: headingColors[hIdx % headingColors.length] });
        hIdx++;
      } else {
        blocks.push({ type: 'paragraph', text: trimmed, colorClass: 'prev-para' });
      }
    }

    return {
      projectName: isReq ? (this.reqEditorTitle() || 'Untitled Project') : (raw.projectName || 'Untitled Project'),
      businessType: isReq ? this.reqEditorBusinessType() : raw.businessType,
      primaryDomain: isReq ? this.reqEditorPrimaryDomain() : raw.primaryDomain,
      alternativeDomains: isReq
        ? this.reqEditorAltDomains().split(',').map((d) => d.trim()).filter(Boolean)
        : (raw.alternativeDomains as string[]).map((d) => d.trim()).filter(Boolean),
      budget: raw.projectBudget,
      targetDate: raw.expectedCompletionDate,
      templateName: this.getSelectedTemplateName(),
      planName: this.getSelectedPlanMeta().name,
      blocks,
      hasContent: blocks.length > 0,
    };
  });

  // My Requirements Timeline state
  readonly requirements = signal<ProjectRequirementItem[]>([]);
  readonly reqSearchQuery = signal('');
  readonly reqStatusFilter = signal<'all' | 'draft' | 'submitted' | 'approved'>('all');
  readonly reqDateFilter = signal('');
  readonly selectedRequirementId = signal<string | null>(null);

  readonly reqEditorTitle = signal('');
  readonly reqEditorBusinessType = signal('E-commerce / Online Store');
  readonly reqEditorPrimaryDomain = signal('');
  readonly reqEditorAltDomains = signal('');
  readonly reqEditorDescription = signal('');

  readonly filteredRequirements = computed(() => {
    const q = this.reqSearchQuery().toLowerCase().trim();
    const status = this.reqStatusFilter();
    const dateFilter = this.reqDateFilter();

    return [...this.requirements()]
      .filter((item) => {
        if (status !== 'all' && item.status !== status) return false;
        if (q) {
          const hay = [
            item.title,
            item.businessType,
            item.primaryDomain,
            item.projectDescription,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (dateFilter) {
          const d = this.toDate(item.updatedAt || item.createdAt);
          const iso = d.toISOString().slice(0, 10);
          if (iso !== dateFilter) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          this.toDate(b.updatedAt || b.createdAt).getTime() -
          this.toDate(a.updatedAt || a.createdAt).getTime(),
      );
  });

  readonly groupedRequirements = computed(() => {
    const groups = new Map<string, ProjectRequirementItem[]>();
    for (const item of this.filteredRequirements()) {
      const d = this.toDate(item.updatedAt || item.createdAt);
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      if (!groups.has(label)) {
        groups.set(label, []);
      }
      groups.get(label)!.push(item);
    }
    return Array.from(groups.entries()).map(([dateLabel, items]) => ({
      dateLabel,
      items,
    }));
  });

  readonly selectedRequirement = computed(() => {
    const id = this.selectedRequirementId();
    const list = this.requirements();
    if (!list.length) return null;
    return list.find((r) => r.id === id) || list[0];
  });

  // ---- MY PROJECTS STATE ----
  readonly projects = signal<UserProjectItem[]>([]);
  readonly projectStatusFilter = signal<'All' | ProjectStatusType>('All');
  readonly projectSearchQuery = signal('');
  readonly projectViewMode = signal<'grid' | 'list'>('grid');
  readonly selectedProjectId = signal<string | null>(null);
  readonly projectDetailTab = signal<'releases' | 'details' | 'features' | 'notes'>('releases');
  readonly showNewProjectForm = signal(false);
  readonly showAddReleaseForm = signal(false);

  readonly newProjectForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    domain: [''],
    description: [''],
    thumbnailUrl: [''],
    status: ['Not Started' as ProjectStatusType],
    expectedCompletion: [''],
  });

  readonly newReleaseForm = this.fb.nonNullable.group({
    version: ['v1.0.0', Validators.required],
    title: ['', Validators.required],
    changesText: [''],
  });

  readonly newFeatureText = signal('');
  readonly projectNotesDraft = signal('');
  readonly editProjStatus = signal<ProjectStatusType>('In Progress');
  readonly editProjDomain = signal('');
  readonly editProjExpectedDate = signal('');
  readonly editProjDescription = signal('');

  readonly projectCounts = computed(() => {
    const list = this.projects();
    return {
      all: list.length,
      notStarted: list.filter((p) => p.status === 'Not Started').length,
      inProgress: list.filter((p) => p.status === 'In Progress').length,
      completed: list.filter((p) => p.status === 'Completed').length,
      upgrading: list.filter((p) => p.status === 'Upgrading').length,
    };
  });

  readonly filteredProjects = computed(() => {
    const status = this.projectStatusFilter();
    const q = this.projectSearchQuery().toLowerCase().trim();
    return this.projects().filter((p) => {
      if (status !== 'All' && p.status !== status) return false;
      if (q) {
        const hay = [p.name, p.domain, p.description, p.latestFeature].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly selectedProject = computed(() => {
    const id = this.selectedProjectId();
    const list = this.projects();
    if (!list.length) return null;
    return list.find((p) => p.id === id) || list[0];
  });

  readonly businessTypes = [
    'E-commerce / Online Store',
    'Travel & Tour Bookings',
    'Corporate / Business Website',
    'Portfolio / Personal Brand',
    'Restaurant / Hospitality',
    'Healthcare / Clinic',
    'Education / Institute',
    'Real Estate / Property',
    'Other',
  ];

  readonly businessThemeCategories = [
    { id: 'all', label: 'All Templates', icon: 'fa-table-cells-large', subtitle: 'Explore ready-made modern website templates across every business category.', bannerImg: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80' },
    { id: 'gym', label: 'Gym & Fitness', icon: 'fa-dumbbell', subtitle: 'Modern and responsive website templates for gyms, fitness centers, trainers and wellness studios.', bannerImg: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80' },
    { id: 'grocery', label: 'Grocery Shop', icon: 'fa-cart-shopping', subtitle: 'Fresh produce storefronts with quick cart, categories and local delivery slots.', bannerImg: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80' },
    { id: 'textile', label: 'Textile Shop', icon: 'fa-shirt', subtitle: 'Boutique fashion and textile catalogs with lookbooks and collections.', bannerImg: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80' },
    { id: 'restaurant', label: 'Restaurant / Food', icon: 'fa-utensils', subtitle: 'Appetizing restaurant templates with digital menus and table booking.', bannerImg: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80' },
    { id: 'ecommerce', label: 'E-commerce Store', icon: 'fa-bag-shopping', subtitle: 'Conversion-focused online store templates with product grids and checkout.', bannerImg: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80' },
    { id: 'salon', label: 'Salon & Spa', icon: 'fa-spa', subtitle: 'Elegant beauty salon and wellness booking experiences.', bannerImg: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80' },
    { id: 'hospital', label: 'Hospital & Clinic', icon: 'fa-kit-medical', subtitle: 'Trustworthy healthcare portals with doctor directories and appointments.', bannerImg: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=900&q=80' },
    { id: 'education', label: 'Education / Coaching', icon: 'fa-graduation-cap', subtitle: 'Course catalogs, faculty profiles and student enrollment portals.', bannerImg: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=900&q=80' },
    { id: 'realestate', label: 'Real Estate', icon: 'fa-house-chimney', subtitle: 'Property showcase sites with interactive listings and site visits.', bannerImg: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=900&q=80' },
    { id: 'travel', label: 'Travel & Tour', icon: 'fa-plane', subtitle: 'Destination showcases, tour packages and bus/ticket booking.', bannerImg: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80' },
    { id: 'others', label: 'Others', icon: 'fa-ellipsis', subtitle: 'Flexible multi-purpose templates for agencies, portfolios and startups.', bannerImg: 'https://images.unsplash.com/photo-1497215842964-222b430dc094?auto=format&fit=crop&w=900&q=80' },
  ];

  readonly templates: TemplateCatalogItem[] = [
    {
      id: 'gym-pro',
      name: 'Gym Pro',
      themeId: 'gym',
      category: 'Gym & Fitness',
      style: 'Modern',
      layout: 'Landing Page',
      headline: 'Transform Your Body & Life',
      subline: 'Professional training, modern equipment & expert trainers.',
      ctaLabel: 'Join Now',
      ctaColor: '#facc15',
      imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=700&q=80',
      tags: ['Modern', 'Fitness', 'Membership'],
      popular: true,
      description: 'High-energy dark gym template with membership plans, trainer cards, and class schedules.',
      accent: 'linear-gradient(135deg, #6d28d9, #9333ea)',
      icon: 'fa-dumbbell',
    },
    {
      id: 'elite-gym',
      name: 'Elite Gym',
      themeId: 'gym',
      category: 'Gym & Fitness',
      style: 'Bold',
      layout: 'Multi-Page',
      headline: 'Be Stronger Every Day',
      subline: 'Gym · Cardio · CrossFit · Yoga programs.',
      ctaLabel: 'Get Started',
      ctaColor: '#ef4444',
      imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=700&q=80',
      tags: ['Bold', 'Training', 'Classes'],
      popular: true,
      description: 'Bold athletic layout featuring transformation stories, class timetables, and trial booking.',
      accent: 'linear-gradient(135deg, #dc2626, #7c3aed)',
      icon: 'fa-dumbbell',
    },
    {
      id: 'flex-fit',
      name: 'FlexFit',
      themeId: 'gym',
      category: 'Gym & Fitness',
      style: 'Minimal',
      layout: 'Landing Page',
      headline: 'Fitness for a Healthier You',
      subline: 'Workout · Nutrition · Lifestyle coaching.',
      ctaLabel: 'Start Trial',
      ctaColor: '#84cc16',
      imageUrl: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=700&q=80',
      tags: ['Minimal', 'Wellness', 'Responsive'],
      description: 'Sleek minimalist coaching template for personal trainers and nutrition studios.',
      accent: 'linear-gradient(135deg, #16a34a, #2563eb)',
      icon: 'fa-heart-pulse',
    },
    {
      id: 'powerhouse-gym',
      name: 'PowerHouse Gym',
      themeId: 'gym',
      category: 'Gym & Fitness',
      style: 'Professional',
      layout: 'Multi-Page',
      headline: 'Build Muscle. Gain Confidence.',
      subline: 'State-of-the-art gym with expert guidance.',
      ctaLabel: 'Join Now',
      ctaColor: '#ef4444',
      imageUrl: 'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?auto=format&fit=crop&w=700&q=80',
      tags: ['Professional', 'Modern', 'Membership'],
      description: 'Strength-training focused layout with equipment gallery and membership tiers.',
      accent: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
      icon: 'fa-dumbbell',
    },
    {
      id: 'zen-fit',
      name: 'ZenFit',
      themeId: 'gym',
      category: 'Gym & Fitness',
      style: 'Minimal',
      layout: 'Booking',
      headline: 'Fitness & Wellness',
      subline: 'Yoga · Meditation · Mindful living.',
      ctaLabel: 'Explore Programs',
      ctaColor: '#22c55e',
      imageUrl: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=700&q=80',
      tags: ['Yoga', 'Wellness', 'Calm'],
      description: 'Serene yoga and meditation studio template with class booking and instructor bios.',
      accent: 'linear-gradient(135deg, #059669, #06b6d4)',
      icon: 'fa-spa',
    },
    {
      id: 'crossfit-x',
      name: 'CrossFit X',
      themeId: 'gym',
      category: 'Gym & Fitness',
      style: 'Bold',
      layout: 'Landing Page',
      headline: 'CROSSFIT TRAINING',
      subline: 'Strength · Endurance · Community.',
      ctaLabel: 'Get Started',
      ctaColor: '#f97316',
      imageUrl: 'https://images.unsplash.com/photo-1517963879433-6ad2b056d712?auto=format&fit=crop&w=700&q=80',
      tags: ['CrossFit', 'Sports', 'Dynamic'],
      description: 'Dynamic athletic template built for CrossFit boxes, bootcamps, and sports clubs.',
      accent: 'linear-gradient(135deg, #ea580c, #7c3aed)',
      icon: 'fa-fire',
    },
    {
      id: 'modern-commerce',
      name: 'Modern E-Commerce Pro',
      themeId: 'ecommerce',
      category: 'E-commerce Store',
      style: 'Modern',
      layout: 'Storefront',
      headline: 'Shop Smarter, Live Better',
      subline: 'Curated electronics, gadgets & fast delivery.',
      ctaLabel: 'Shop Now',
      ctaColor: '#8b5cf6',
      imageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=700&q=80',
      tags: ['Storefront', 'Cart', 'Modern'],
      popular: true,
      description: 'Conversion-focused online store with product showcase, cart, and order tracking.',
      accent: 'linear-gradient(135deg, #6d28d9, #9333ea)',
      icon: 'fa-bag-shopping',
    },
    {
      id: 'travel-explorer',
      name: 'Travel & Tour Explorer',
      themeId: 'travel',
      category: 'Travel & Tour',
      style: 'Creative',
      layout: 'Booking',
      headline: 'Explore Dream Destinations',
      subline: 'Tour packages, bus bookings & family holidays.',
      ctaLabel: 'Book Tours',
      ctaColor: '#3b82f6',
      imageUrl: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=700&q=80',
      tags: ['Travel', 'Booking', 'Packages'],
      popular: true,
      description: 'Hero destination carousel, bus/tour seat booking, and package comparisons.',
      accent: 'linear-gradient(135deg, #2563eb, #7c3aed)',
      icon: 'fa-plane-departure',
    },
    {
      id: 'fresh-mart',
      name: 'FreshMart Grocery',
      themeId: 'grocery',
      category: 'Grocery Shop',
      style: 'Modern',
      layout: 'Storefront',
      headline: 'Fresh Groceries Delivered Daily',
      subline: 'Organic farm produce, dairy & daily essentials.',
      ctaLabel: 'Order Now',
      ctaColor: '#22c55e',
      imageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80',
      tags: ['Grocery', 'Delivery', 'Organic'],
      description: 'Clean neighborhood grocery storefront with quick-add items and delivery slots.',
      accent: 'linear-gradient(135deg, #16a34a, #10b981)',
      icon: 'fa-cart-shopping',
    },
    {
      id: 'silk-loom',
      name: 'Silk & Loom Boutique',
      themeId: 'textile',
      category: 'Textile Shop',
      style: 'Creative',
      layout: 'Storefront',
      headline: 'Timeless Fabrics & Fashion',
      subline: 'Handcrafted silk, ethnic wear & seasonal collections.',
      ctaLabel: 'View Collection',
      ctaColor: '#ec4899',
      imageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=700&q=80',
      tags: ['Fashion', 'Lookbook', 'Boutique'],
      description: 'Editorial textile & fashion catalog showcasing fabrics, sarees, and custom tailoring.',
      accent: 'linear-gradient(135deg, #db2777, #7c3aed)',
      icon: 'fa-shirt',
    },
    {
      id: 'bistro-delight',
      name: 'Bistro Delight',
      themeId: 'restaurant',
      category: 'Restaurant / Food',
      style: 'Modern',
      layout: 'Booking',
      headline: 'Fine Dining & Craft Flavors',
      subline: 'Reserve your table or order signature dishes online.',
      ctaLabel: 'Book a Table',
      ctaColor: '#f59e0b',
      imageUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=700&q=80',
      tags: ['Menu', 'Table Booking', 'Food'],
      popular: true,
      description: 'Warm restaurant template with interactive menu categories and table reservations.',
      accent: 'linear-gradient(135deg, #d97706, #ef4444)',
      icon: 'fa-utensils',
    },
    {
      id: 'glow-salon',
      name: 'Glow Salon & Spa',
      themeId: 'salon',
      category: 'Salon & Spa',
      style: 'Minimal',
      layout: 'Booking',
      headline: 'Relax, Refresh & Radiate',
      subline: 'Hair styling, skin care & luxury spa therapies.',
      ctaLabel: 'Book Appointment',
      ctaColor: '#a855f7',
      imageUrl: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=700&q=80',
      tags: ['Salon', 'Spa', 'Appointments'],
      description: 'Soft luxury salon layout with service menus, stylist gallery, and appointment booking.',
      accent: 'linear-gradient(135deg, #9333ea, #ec4899)',
      icon: 'fa-spa',
    },
    {
      id: 'care-plus',
      name: 'CarePlus Medical',
      themeId: 'hospital',
      category: 'Hospital & Clinic',
      style: 'Professional',
      layout: 'Multi-Page',
      headline: 'Trusted Care For Your Family',
      subline: 'Multi-specialty doctors, diagnostics & 24/7 support.',
      ctaLabel: 'Book Consultation',
      ctaColor: '#0ea5e9',
      imageUrl: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=700&q=80',
      tags: ['Clinic', 'Doctors', 'Appointments'],
      description: 'Clean hospital & clinic portal with specialist directory and patient appointment booking.',
      accent: 'linear-gradient(135deg, #0284c7, #4f46e5)',
      icon: 'fa-kit-medical',
    },
    {
      id: 'edu-spark',
      name: 'EduSpark Academy',
      themeId: 'education',
      category: 'Education / Coaching',
      style: 'Professional',
      layout: 'Multi-Page',
      headline: 'Learn Skills That Matter',
      subline: 'Live classes, coaching batches & certifications.',
      ctaLabel: 'Explore Courses',
      ctaColor: '#6366f1',
      imageUrl: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=700&q=80',
      tags: ['Courses', 'Coaching', 'Admissions'],
      description: 'Education & coaching website with course syllabi, results showcase, and enquiry forms.',
      accent: 'linear-gradient(135deg, #4f46e5, #06b6d4)',
      icon: 'fa-graduation-cap',
    },
    {
      id: 'prime-estates',
      name: 'Prime Estates',
      themeId: 'realestate',
      category: 'Real Estate',
      style: 'Professional',
      layout: 'Multi-Page',
      headline: 'Find Your Dream Property',
      subline: 'Verified villas, apartments & commercial spaces.',
      ctaLabel: 'View Listings',
      ctaColor: '#10b981',
      imageUrl: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=700&q=80',
      tags: ['Properties', 'Listings', 'Real Estate'],
      description: 'Real estate portal with property search filters, floor plans, and site visit scheduling.',
      accent: 'linear-gradient(135deg, #059669, #4f46e5)',
      icon: 'fa-house-chimney',
    },
    {
      id: 'corporate-saas',
      name: 'Corporate SaaS Suite',
      themeId: 'others',
      category: 'Others',
      style: 'Modern',
      layout: 'Landing Page',
      headline: 'Scale Your Business Faster',
      subline: 'Modern agency & SaaS platform showcase.',
      ctaLabel: 'Get Started',
      ctaColor: '#7c3aed',
      imageUrl: 'https://images.unsplash.com/photo-1497215842964-222b430dc094?auto=format&fit=crop&w=700&q=80',
      tags: ['Agency', 'SaaS', 'Portfolio'],
      description: 'Clean executive landing page with services, testimonials, FAQ, and enquiry form.',
      accent: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
      icon: 'fa-building',
    },
  ];

  // ---- TEMPLATES MARKETPLACE STATE ----
  readonly activeThemeCategory = signal<string>('gym');
  readonly tplSearchQuery = signal('');
  readonly tplStyleFilter = signal('All');
  readonly tplLayoutFilter = signal('All');
  readonly tplSortBy = signal<'popular' | 'newest' | 'name'>('popular');
  readonly favoriteTemplateIds = signal<string[]>(['gym-pro']);
  readonly previewingTemplate = signal<TemplateCatalogItem | null>(null);

  readonly activeThemeMeta = computed(() => {
    const id = this.activeThemeCategory();
    return this.businessThemeCategories.find((c) => c.id === id) || this.businessThemeCategories[0];
  });

  readonly filteredTemplates = computed(() => {
    const cat = this.activeThemeCategory();
    const q = this.tplSearchQuery().toLowerCase().trim();
    const style = this.tplStyleFilter();
    const layout = this.tplLayoutFilter();
    const sort = this.tplSortBy();

    const list = this.templates.filter((t) => {
      if (cat !== 'all' && t.themeId !== cat) return false;
      if (style !== 'All' && t.style !== style) return false;
      if (layout !== 'All' && t.layout !== layout) return false;
      if (q) {
        const hay = [t.name, t.category, t.headline, t.description, ...t.tags].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sort === 'newest') {
      return [...list].reverse();
    }
    return [...list].sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0));
  });

  // ---- SUPPORT CENTER STATE ----
  readonly supportTab = signal<'chat' | 'tickets' | 'articles' | 'contact'>('chat');
  readonly supportConversations = signal<SupportConversation[]>([]);
  readonly selectedConversationId = signal<string | null>(null);
  readonly supportSearchQuery = signal('');
  readonly supportMessageInput = signal('');
  readonly contactSubject = signal('');
  readonly contactMessage = signal('');

  readonly helpArticles = [
    {
      title: 'How to Connect a Custom Domain',
      category: 'Domains & DNS',
      summary: 'Point your GoDaddy, Namecheap, or Cloudflare domain to your Dysi website with CNAME and A records.',
      icon: 'fa-globe',
    },
    {
      title: 'Setting Up Bus & Tour Booking Forms',
      category: 'Bookings',
      summary: 'Configure seat layouts (2+2 or 3+2), custom passenger fields, and dropdown options in Booking Settings.',
      icon: 'fa-bus',
    },
    {
      title: 'Managing Sections, Menus & Themes',
      category: 'Website Editor',
      summary: 'Drag-and-drop reorder sections, upload hero carousel slides, and customize your brand colors.',
      icon: 'fa-layer-group',
    },
    {
      title: 'Exporting & Importing Settings via Excel',
      category: 'Data Transfer',
      summary: 'Back up or bulk-edit menus, sections, theme, header, and footer settings with one Excel file.',
      icon: 'fa-file-excel',
    },
  ];

  readonly filteredConversations = computed(() => {
    const q = this.supportSearchQuery().toLowerCase().trim();
    const list = [...this.supportConversations()].sort(
      (a, b) => this.toDate(b.updatedAt).getTime() - this.toDate(a.updatedAt).getTime(),
    );
    if (!q) return list;
    return list.filter((c) => {
      const lastText = c.messages?.[c.messages.length - 1]?.text || '';
      return c.title.toLowerCase().includes(q) || lastText.toLowerCase().includes(q);
    });
  });

  readonly selectedConversation = computed(() => {
    const id = this.selectedConversationId();
    const list = this.supportConversations();
    if (!list.length) return null;
    return list.find((c) => c.id === id) || list[0];
  });

  readonly profileForm = this.fb.nonNullable.group({
    projectName: ['', [Validators.required, Validators.maxLength(200)]],
    fullName: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
    phoneNumber: ['', [Validators.required, Validators.maxLength(20)]],
    contactAddress: [''],
    expectedCompletionDate: [''],
    projectBudget: [''],
    businessType: ['E-commerce / Online Store', [Validators.required, Validators.maxLength(100)]],
    primaryDomain: ['', Validators.maxLength(255)],
    alternativeDomains: this.fb.array<string>([]),
    projectDescription: ['', Validators.required],
    selectedTemplate: ['gym-pro'],
    selectedPlan: ['free', Validators.required],
  });

  private readonly activeProfileDraftId = signal<number | null>(null);
  private readonly subscriptions = new Subscription();

  get alternativeDomains(): FormArray {
    return this.profileForm.get('alternativeDomains') as FormArray;
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.isTopMenuOpen.set(false);
  }

  ngOnInit(): void {
    this.subscriptions.add(
      this.user$.subscribe((user) => {
        if (!user) {
          this.currentUid.set(null);
          return;
        }
        this.currentUid.set(user.uid);
        const isGoogle = user.providerData?.some((p) => p.providerId === 'google.com');
        this.signInProvider.set(isGoogle ? 'google' : 'email');

        // Pre-fill auth details immediately
        this.profileForm.patchValue({
          fullName: this.profileForm.controls.fullName.value || user.displayName || '',
          email: user.email || '',
        });
        if (!this.customPhotoUrl() && user.photoURL) {
          this.customPhotoUrl.set(user.photoURL);
        }

        void this.loadProfileFromApi(user);
        void this.loadRequirementsFromApi();
        void this.loadProjectsFromApi();
        void this.loadSupportChatsFromApi();
      }),
    );
  }

  private async loadProfileFromApi(user: {
    uid: string;
    displayName?: string | null;
    email?: string | null;
    photoURL?: string | null;
  }): Promise<void> {
    try {
      const profile = await firstValueFrom(this.http.get<any>(this.profileApiBase));
      let extra: Partial<UserProfileRequirement> = {};
      if (profile?.profileDataJson) {
        try {
          extra = JSON.parse(profile.profileDataJson);
        } catch {
          extra = {};
        }
      }

      this.profileForm.patchValue({
        projectName: extra.projectName || '',
        fullName: profile?.displayName || extra.fullName || user.displayName || '',
        email: profile?.email || extra.email || user.email || '',
        phoneNumber: profile?.phone || extra.phoneNumber || '',
        contactAddress: profile?.contactAddress || extra.contactAddress || '',
        expectedCompletionDate: extra.expectedCompletionDate || '',
        projectBudget: this.formatBudgetDisplay(extra.projectBudget || ''),
        businessType: extra.businessType || 'E-commerce / Online Store',
        primaryDomain: extra.primaryDomain || '',
        projectDescription: extra.projectDescription || '',
        selectedTemplate: extra.selectedTemplate || 'gym-pro',
        selectedPlan: extra.selectedPlan || 'free',
      });

      if (profile?.photoUrl || extra.photoURL) {
        this.customPhotoUrl.set(profile?.photoUrl || extra.photoURL || '');
      }
      if (extra.status === 'submitted' || extra.status === 'draft') {
        this.submissionStatus.set(extra.status);
      }

      this.alternativeDomains.clear();
      const domains: string[] = Array.isArray(extra.alternativeDomains)
        ? extra.alternativeDomains
        : [];
      if (domains.length > 0) {
        domains.forEach((d) => this.alternativeDomains.push(this.fb.nonNullable.control(d)));
      } else {
        this.addAlternativeDomain('');
      }
    } catch (err) {
      console.error('Failed to load profile from API:', err);
      if (this.alternativeDomains.length === 0) {
        this.addAlternativeDomain('');
      }
    }
  }

  private mapApiRequirement(r: WebsiteProjectRequestResponse): ProjectRequirementItem {
    const rawStatus = (r.status || 'New').toLowerCase();
    let mappedStatus: 'draft' | 'submitted' | 'approved' = 'submitted';
    if (rawStatus === 'draft') {
      mappedStatus = 'draft';
    } else if (rawStatus === 'in progress' || rawStatus === 'completed' || rawStatus === 'approved') {
      mappedStatus = 'approved';
    }

    return {
      id: String(r.id),
      uid: this.currentUid() || '',
      title:
        r.title?.trim() ||
        (r.primaryDomain ? `${r.businessType} (${r.primaryDomain})` : `${r.businessType} Website`),
      businessType: r.businessType || 'E-commerce / Online Store',
      primaryDomain: r.primaryDomain || '',
      alternativeDomains: (r.alternativeDomains || []).map((a) => a.domainName).filter(Boolean),
      projectDescription: r.projectDescription || '',
      expectedCompletionDate: r.expectedCompletionDate ? r.expectedCompletionDate.slice(0, 10) : '',
      projectBudget: r.projectBudget != null ? String(r.projectBudget) : '',
      status: mappedStatus,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt || r.createdAt,
    };
  }

  private async loadRequirementsFromApi(preferredId?: string | null): Promise<void> {
    try {
      const rows = await firstValueFrom(this.websiteProjectRequestApi.getMine());
      const mapped = (rows || []).map((r) => this.mapApiRequirement(r));
      this.requirements.set(mapped);

      const targetId = preferredId ?? this.selectedRequirementId();
      const found = targetId ? mapped.find((m) => m.id === targetId) : mapped[0];
      if (found) {
        this.selectRequirement(found);
      } else if (mapped.length > 0) {
        this.selectRequirement(mapped[0]);
      }
    } catch (err) {
      console.error('Failed to load user requirements from API:', err);
    }
  }

  private mapApiProjectStatus(status?: string): ProjectStatusType {
    const normalized = (status || '').toLowerCase();
    if (normalized === 'in progress') return 'In Progress';
    if (normalized === 'completed') return 'Completed';
    if (normalized === 'upgrading') return 'Upgrading';
    return 'Not Started';
  }

  private mapApiProject(row: any): UserProjectItem {
    let data: any = {};
    if (row?.projectDataJson) {
      try {
        data = JSON.parse(row.projectDataJson);
      } catch {
        data = {};
      }
    }
    const createdStr = this.toDate(row.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const updatedStr = this.toDate(row.updatedAt || row.createdAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return {
      id: String(row.id),
      uid: this.currentUid() || '',
      name: row.name || 'Untitled Project',
      domain: data.domain || data.primaryDomain || 'www.mywebsite.com',
      description: data.description || 'Custom website project managed on Dysi.',
      thumbnailUrl: data.thumbnailUrl || '',
      status: this.mapApiProjectStatus(row.status),
      startedDate: data.startedDate || createdStr,
      expectedCompletion:
        data.expectedCompletion ||
        (data.expectedCompletionDate ? String(data.expectedCompletionDate).slice(0, 10) : 'TBD'),
      lastReleaseDate: data.lastReleaseDate || updatedStr,
      latestFeature: data.latestFeature || 'Initial project requirement submitted',
      releases: Array.isArray(data.releases) && data.releases.length
        ? data.releases
        : [
            {
              version: 'v1.0.0',
              date: createdStr,
              title: 'Initial Project Created',
              changes: ['Project initialized from website requirement'],
              isCurrent: true,
            },
          ],
      features: Array.isArray(data.features) && data.features.length
        ? data.features
        : [
            { label: 'Requirement analysis & architecture', done: true },
            { label: 'Responsive homepage & navigation', done: false },
          ],
      notes: data.notes || '',
      updatedAt: row.updatedAt || row.createdAt,
    };
  }

  private async loadProjectsFromApi(preferredId?: string | null): Promise<void> {
    try {
      const rows = await firstValueFrom(this.http.get<any[]>(`${this.profileApiBase}/projects`));
      const mapped = (rows || []).map((row) => this.mapApiProject(row));
      this.projects.set(mapped);

      const targetId = preferredId ?? this.selectedProjectId();
      const found = targetId ? mapped.find((p) => p.id === targetId) : mapped[0];
      if (found) {
        this.selectProject(found);
      } else if (mapped.length > 0) {
        this.selectProject(mapped[0]);
      }
    } catch (err) {
      console.error('Failed to load user projects from API:', err);
    }
  }

  private mapApiSupportChat(row: any): SupportConversation {
    let messages: SupportChatMessage[] = [];
    if (row?.messagesJson) {
      try {
        const parsed = JSON.parse(row.messagesJson);
        if (Array.isArray(parsed)) messages = parsed;
      } catch {
        messages = [];
      }
    }
    const st = (row.status || 'open').toLowerCase();
    const status: 'open' | 'escalated' | 'resolved' =
      st === 'escalated' ? 'escalated' : st === 'resolved' ? 'resolved' : 'open';
    return {
      id: String(row.id),
      uid: this.currentUid() || '',
      title: row.subject || 'Support Chat',
      status,
      icon: status === 'escalated' ? 'fa-envelope' : 'fa-headset',
      messages,
      updatedAt: row.updatedAt || row.createdAt,
    };
  }

  private async loadSupportChatsFromApi(preferredId?: string | null): Promise<void> {
    try {
      const rows = await firstValueFrom(
        this.http.get<any[]>(`${this.profileApiBase}/support-chats`),
      );
      const mapped = (rows || []).map((r) => this.mapApiSupportChat(r));
      this.supportConversations.set(mapped);
      const targetId = preferredId ?? this.selectedConversationId();
      if (targetId && mapped.some((c) => c.id === targetId)) {
        this.selectedConversationId.set(targetId);
      } else if (mapped.length > 0) {
        this.selectedConversationId.set(mapped[0].id);
      }
    } catch (err) {
      console.error('Failed to load support conversations from API:', err);
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  toggleTopMenu(event: Event): void {
    event.stopPropagation();
    this.isTopMenuOpen.update((v) => !v);
  }

  getInitial(name?: string | null, email?: string | null): string {
    return (name || email || 'U').trim().charAt(0).toUpperCase();
  }

  addAlternativeDomain(initialValue = ''): void {
    this.alternativeDomains.push(this.fb.nonNullable.control(initialValue));
  }

  removeAlternativeDomain(index: number): void {
    this.alternativeDomains.removeAt(index);
  }

  async uploadAvatar(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.showStatus('Uploading profile photo...', 'info');
    try {
      const url = await this.websiteData.uploadImage(file);
      this.customPhotoUrl.set(url);
      this.showStatus('Profile photo uploaded. Save to persist.', 'success');
    } catch (err) {
      console.error(err);
      this.showStatus('Photo upload failed. Check Firebase Storage rules.', 'error');
    } finally {
      input.value = '';
    }
  }

  onDescriptionPaste(event: ClipboardEvent, target: 'profile' | 'requirement'): void {
    const html = event.clipboardData?.getData('text/html')?.trim();
    if (!html) return;

    const formatted = this.convertHtmlToAlignedText(html);
    if (!formatted) return;

    event.preventDefault();
    const textarea = event.target as HTMLTextAreaElement | null;
    const currentValue =
      target === 'profile'
        ? this.profileForm.controls.projectDescription.value || ''
        : this.reqEditorDescription() || '';

    const start = textarea?.selectionStart ?? currentValue.length;
    const end = textarea?.selectionEnd ?? currentValue.length;
    const nextValue = currentValue.slice(0, start) + formatted + currentValue.slice(end);

    if (target === 'profile') {
      this.profileForm.controls.projectDescription.setValue(nextValue);
      this.profileForm.controls.projectDescription.markAsDirty();
    } else {
      this.reqEditorDescription.set(nextValue);
    }

    if (textarea) {
      const nextCursor = start + formatted.length;
      window.requestAnimationFrame(() => {
        textarea.selectionStart = nextCursor;
        textarea.selectionEnd = nextCursor;
      });
    }
  }

  private convertHtmlToAlignedText(html: string): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const body = doc.body;
    if (!body) return '';

    const walk = (node: Node, listDepth: number): string => {
      if (node.nodeType === Node.TEXT_NODE) {
        return (node.textContent || '').replace(/\u00a0/g, ' ').replace(/[ \t\r\n]+/g, ' ');
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return '';

      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();

      if (tag === 'script' || tag === 'style' || tag === 'meta' || tag === 'link') {
        return '';
      }
      if (tag === 'br') {
        return '\n';
      }

      if (tag === 'ul' || tag === 'ol') {
        const isOrdered = tag === 'ol';
        const items: string[] = [];
        let index = 1;
        for (const child of Array.from(el.children)) {
          if (child.tagName.toLowerCase() === 'li') {
            const indent = '  '.repeat(listDepth);
            const marker = isOrdered ? `${index}. ` : '• ';
            index++;
            const itemText = this.collectChildText(child, listDepth + 1, walk).trim();
            if (itemText) {
              items.push(`${indent}${marker}${itemText}`);
            }
          }
        }
        return items.length ? `\n${items.join('\n')}\n` : '';
      }

      if (tag === 'li') {
        const indent = '  '.repeat(Math.max(0, listDepth - 1));
        const itemText = this.collectChildText(el, listDepth, walk).trim();
        return itemText ? `\n${indent}• ${itemText}` : '';
      }

      const content = this.collectChildText(el, listDepth, walk);

      if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
        const trimmed = content.trim();
        return trimmed ? `\n\n${trimmed}\n` : '';
      }

      if (tag === 'p' || tag === 'blockquote' || tag === 'pre') {
        const trimmed = content.trim();
        return trimmed ? `\n${trimmed}\n` : '';
      }

      if (tag === 'div' || tag === 'section' || tag === 'article' || tag === 'tr') {
        const trimmed = content.trim();
        return trimmed ? `\n${trimmed}` : '';
      }

      return content;
    };

    const raw = walk(body, 0);
    return raw
      .split('\n')
      .map((line) => line.replace(/[ \t]+$/g, '').replace(/^[ \t]+(?=[^•\d\s])/g, ''))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  private collectChildText(
    parent: Node,
    listDepth: number,
    walk: (node: Node, depth: number) => string,
  ): string {
    let out = '';
    for (const child of Array.from(parent.childNodes)) {
      out += walk(child, listDepth);
    }
    return out;
  }

  applyDescriptionFormat(action: 'bold' | 'italic' | 'underline' | 'bullet' | 'quote' | 'clear'): void {
    const ctrl = this.profileForm.controls.projectDescription;
    const current = ctrl.value || '';
    if (action === 'clear') {
      ctrl.setValue('');
      return;
    }
    const snippets: Record<string, string> = {
      bold: '**Important requirement**',
      italic: '_Preferred design note_',
      underline: '__Highlighted feature__',
      bullet: '\n• ',
      quote: '\n> Design preference: Clean, modern, and aligned with my brand.',
    };
    ctrl.setValue(`${current}${current && action !== 'bullet' && action !== 'quote' ? ' ' : ''}${snippets[action]}`);
  }

  generateAiDraft(): void {
    const business = this.profileForm.controls.businessType.value || 'Business Website';
    const domain = this.profileForm.controls.primaryDomain.value || 'mybusiness.com';
    const draft = [
      `Website Requirement (${business})`,
      `I need a modern, mobile-responsive website for ${domain}.`,
      '',
      'Key Requirements:',
      '• Homepage with hero banner and company introduction.',
      '• Products/Services showcase with clear pricing and visuals.',
      '• Online enquiry / contact form with instant notifications.',
      '• Admin panel to manage sections, menus, and content easily.',
      '• SEO-friendly structure and fast loading performance.',
      '',
      'Design Preference: Clean, professional, and matching my brand logo & colors.',
    ].join('\n');
    this.profileForm.controls.projectDescription.setValue(draft);
    this.showStatus('AI requirement draft generated!', 'success');
  }

  // ---- CURRENCY FORMATTING (Display with commas, store as decimal) ----
  formatBudgetDisplay(value: string): string {
    const cleaned = String(value || '').replace(/[^0-9.]/g, '');
    if (!cleaned) return '';
    const dotIndex = cleaned.indexOf('.');
    const intPartRaw = dotIndex >= 0 ? cleaned.slice(0, dotIndex) : cleaned;
    const decPart = dotIndex >= 0 ? cleaned.slice(dotIndex + 1).replace(/\./g, '').slice(0, 2) : '';
    const intNum = intPartRaw ? Number(intPartRaw) : 0;
    const formattedInt = intPartRaw ? new Intl.NumberFormat('en-IN').format(intNum) : '0';
    return dotIndex >= 0 ? `${formattedInt}.${decPart}` : formattedInt;
  }

  onBudgetInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const formatted = this.formatBudgetDisplay(input.value);
    if (formatted !== input.value) {
      input.value = formatted;
    }
    this.profileForm.controls.projectBudget.setValue(formatted, { emitEvent: false });
  }

  onBudgetBlur(): void {
    const current = this.profileForm.controls.projectBudget.value;
    this.profileForm.controls.projectBudget.setValue(this.formatBudgetDisplay(current), { emitEvent: false });
  }

  // ---- PROJECT NAME UNIQUENESS VALIDATION ----
  onProjectNameInput(): void {
    const value = this.profileForm.controls.projectName.value.trim();
    if (this.projectNameTimer) clearTimeout(this.projectNameTimer);
    if (!value) {
      this.projectNameStatus.set('invalid');
      this.projectNameMessage.set('Project Name is required.');
      return;
    }
    this.projectNameStatus.set('checking');
    this.projectNameMessage.set('Checking availability...');
    this.projectNameTimer = setTimeout(() => {
      void this.validateProjectNameNow();
    }, 350);
  }

  async validateProjectNameNow(): Promise<boolean> {
    const value = this.profileForm.controls.projectName.value.trim();
    if (!value) {
      this.projectNameStatus.set('invalid');
      this.projectNameMessage.set('Project Name is required.');
      return false;
    }
    this.projectNameStatus.set('checking');
    try {
      const res = await firstValueFrom(
        this.websiteProjectRequestApi.checkProjectName(value, this.activeProfileDraftId()),
      );
      if (res.available) {
        this.projectNameStatus.set('valid');
        this.projectNameMessage.set(res.message || 'Project name is available.');
        return true;
      }
      this.projectNameStatus.set('taken');
      this.projectNameMessage.set(res.message || 'A project with this name already exists.');
      return false;
    } catch {
      this.projectNameStatus.set('idle');
      this.projectNameMessage.set('');
      return true;
    }
  }

  // ---- PRIMARY DOMAIN VALIDATION & UNIQUENESS ----
  private normalizeDomainHost(raw: string): string {
    return raw
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .split(/[/?#]/)[0]
      .replace(/^www\./, '')
      .replace(/^\.+|\.+$/g, '');
  }

  private validateDomainFormatLocally(raw: string): { valid: boolean; reserved: boolean; message: string } {
    const trimmed = raw.trim();
    if (!trimmed) return { valid: true, reserved: false, message: '' };
    const host = this.normalizeDomainHost(trimmed);
    const domainRegex = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i;
    if (!domainRegex.test(host)) {
      return {
        valid: false,
        reserved: false,
        message: 'Please enter a valid domain name (e.g. www.mybusiness.com or mybusiness.in).',
      };
    }
    const stem = host.split('.')[0].toLowerCase();
    const reservedStems = ['official', 'admin', 'super-admin', 'superadmin', 'api', 'auth', 'assets', '404'];
    if (reservedStems.includes(stem)) {
      return {
        valid: false,
        reserved: true,
        message: `The domain name "${stem}" is reserved for DySi and cannot be used.`,
      };
    }
    return { valid: true, reserved: false, message: '' };
  }

  onPrimaryDomainInput(): void {
    const value = this.profileForm.controls.primaryDomain.value.trim();
    if (this.domainTimer) clearTimeout(this.domainTimer);
    if (!value) {
      this.domainStatus.set('idle');
      this.domainMessage.set('');
      return;
    }
    const local = this.validateDomainFormatLocally(value);
    if (!local.valid) {
      this.domainStatus.set(local.reserved ? 'reserved' : 'invalid');
      this.domainMessage.set(local.message);
      return;
    }
    this.domainStatus.set('checking');
    this.domainMessage.set('Checking domain availability...');
    this.domainTimer = setTimeout(() => {
      void this.validatePrimaryDomainNow();
    }, 350);
  }

  async validatePrimaryDomainNow(): Promise<boolean> {
    const value = this.profileForm.controls.primaryDomain.value.trim();
    if (!value) {
      this.domainStatus.set('idle');
      this.domainMessage.set('');
      return true;
    }
    const local = this.validateDomainFormatLocally(value);
    if (!local.valid) {
      this.domainStatus.set(local.reserved ? 'reserved' : 'invalid');
      this.domainMessage.set(local.message);
      return false;
    }
    this.domainStatus.set('checking');
    try {
      const res = await firstValueFrom(
        this.websiteProjectRequestApi.checkDomain(value, this.activeProfileDraftId()),
      );
      if (res.available) {
        this.domainStatus.set('valid');
        this.domainMessage.set(res.message || 'Domain name is available.');
        return true;
      }
      this.domainStatus.set(res.reserved ? 'reserved' : res.valid ? 'taken' : 'invalid');
      this.domainMessage.set(res.message || 'This domain name is already in use.');
      return false;
    } catch {
      this.domainStatus.set('idle');
      this.domainMessage.set('');
      return true;
    }
  }

  // ---- REQ TEMPLATE MODAL & COLORFUL PREVIEW ----
  openReqTemplateModal(target: 'profile' | 'requirement' = 'profile'): void {
    this.reqTemplateTarget.set(target);
    this.reqTemplateSearch.set('');
    this.showReqTemplateModal.set(true);
  }

  applyRequirementTemplate(tpl: RequirementScenarioTemplate): void {
    if (this.reqTemplateTarget() === 'requirement') {
      this.reqEditorDescription.set(tpl.content);
      if (!this.reqEditorTitle().trim()) {
        this.reqEditorTitle.set(tpl.title);
      }
    } else {
      this.profileForm.controls.projectDescription.setValue(tpl.content);
      this.profileForm.controls.projectDescription.markAsTouched();
    }
    this.showReqTemplateModal.set(false);
    this.showStatus(`Applied "${tpl.title}" requirement structure. Feel free to customize it!`, 'success');
  }

  openColorfulPreview(source: 'profile' | 'requirement' = 'profile'): void {
    this.previewSource.set(source);
    this.showColorfulPreviewModal.set(true);
  }

  useStarterTemplate(): void {
    this.openReqTemplateModal('profile');
  }

  // ---- STRICT STEPPER NAVIGATION (Next / Previous buttons only) ----
  async goToNextStep(): Promise<void> {
    const step = this.currentStep();
    if (step === 1) {
      this.profileForm.markAllAsTouched();
      const missingFields: string[] = [];
      if (this.profileForm.controls.fullName.invalid) missingFields.push('Full Name');
      if (this.profileForm.controls.email.invalid) missingFields.push('Email Address');
      if (this.profileForm.controls.phoneNumber.invalid) missingFields.push('Phone Number');
      if (this.profileForm.controls.projectName.invalid) missingFields.push('Project Name');
      if (this.profileForm.controls.businessType.invalid) missingFields.push('Business Type');
      if (this.profileForm.controls.projectDescription.invalid) missingFields.push('Project Requirement / Description');

      if (missingFields.length > 0) {
        this.showStatus(`Please fill in all mandatory fields before continuing: ${missingFields.join(', ')}.`, 'error');
        return;
      }

      const [nameOk, domainOk] = await Promise.all([
        this.validateProjectNameNow(),
        this.validatePrimaryDomainNow(),
      ]);

      if (!nameOk) {
        this.showStatus(this.projectNameMessage() || 'Please choose a unique Project Name.', 'error');
        return;
      }
      if (!domainOk) {
        this.showStatus(this.domainMessage() || 'Please enter a valid, unique Primary Domain.', 'error');
        return;
      }

      this.statusMessage.set('');
      this.currentStep.set(2);
    } else if (step === 2) {
      if (!this.profileForm.controls.selectedTemplate.value) {
        this.showStatus('Please select a website template before continuing.', 'error');
        return;
      }
      this.statusMessage.set('');
      this.currentStep.set(3);
    } else if (step === 3) {
      if (!this.profileForm.controls.selectedPlan.value) {
        this.showStatus('Please select a plan option before submitting.', 'error');
        return;
      }
      void this.saveProfile('submitted');
    }
  }

  goToPrevStep(): void {
    const step = this.currentStep();
    if (step === 2) this.currentStep.set(1);
    else if (step === 3) this.currentStep.set(2);
  }

  selectPlan(planId: PaymentPlanOption['id']): void {
    this.profileForm.controls.selectedPlan.setValue(planId);
  }

  getSelectedPlanMeta(): PaymentPlanOption {
    const id = this.profileForm.controls.selectedPlan.value;
    return this.paymentPlans.find((p) => p.id === id) || this.paymentPlans[0];
  }

  selectTemplate(templateId: string): void {
    this.profileForm.controls.selectedTemplate.setValue(templateId);
  }

  getThemeCount(themeId: string): number {
    if (themeId === 'all') return this.templates.length;
    return this.templates.filter((t) => t.themeId === themeId).length;
  }

  toggleFavoriteTemplate(templateId: string, event: Event): void {
    event.stopPropagation();
    this.favoriteTemplateIds.update((list) =>
      list.includes(templateId) ? list.filter((id) => id !== templateId) : [...list, templateId],
    );
  }

  isFavoriteTemplate(templateId: string): boolean {
    return this.favoriteTemplateIds().includes(templateId);
  }

  useTemplateFromGallery(tpl: TemplateCatalogItem): void {
    this.profileForm.controls.selectedTemplate.setValue(tpl.id);
    this.previewingTemplate.set(null);
    this.showStatus(`Selected "${tpl.name}" template for your website!`, 'success');
  }

  // ---- SUPPORT CENTER METHODS ----
  async startNewSupportChat(initialTitle = 'New Support Chat'): Promise<void> {
    const uid = this.currentUid();
    if (!uid) return;
    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const messages: SupportChatMessage[] = [
      {
        id: `msg_${Date.now().toString(36)}`,
        sender: 'ai',
        senderName: 'Dysi AI Assistant',
        text: 'Hello! How can I help you with your Dysi website, templates, or bookings today?',
        time: nowTime,
      },
    ];
    try {
      const created = await firstValueFrom(
        this.http.post<any>(`${this.profileApiBase}/support-chats`, {
          subject: initialTitle,
          status: 'open',
          messagesJson: JSON.stringify(messages),
        }),
      );
      await this.loadSupportChatsFromApi(String(created.id));
      this.supportTab.set('chat');
    } catch (err) {
      console.error('Failed to start support chat:', err);
      this.showStatus('Could not start chat. Please try again.', 'error');
    }
  }

  async sendSupportMessage(): Promise<void> {
    const uid = this.currentUid();
    const text = this.supportMessageInput().trim();
    if (!uid || !text) return;

    const conv = this.selectedConversation();
    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const userMsg: SupportChatMessage = {
      id: `msg_${Date.now().toString(36)}_u`,
      sender: 'user',
      senderName: this.profileForm.controls.fullName.value || 'You',
      text,
      time: nowTime,
    };

    const aiReply: SupportChatMessage = {
      id: `msg_${Date.now().toString(36)}_a`,
      sender: 'ai',
      senderName: 'Dysi AI Assistant',
      text: this.buildSupportAiReply(text),
      time: nowTime,
    };

    const title =
      conv && conv.title !== 'New Support Chat'
        ? conv.title
        : text.length > 32
          ? text.slice(0, 32) + '...'
          : text;

    const nextMessages = [...(conv?.messages || []), userMsg, aiReply];
    const body = {
      subject: title,
      status: conv?.status || 'open',
      messagesJson: JSON.stringify(nextMessages),
    };

    this.supportMessageInput.set('');
    try {
      let savedId: string;
      const numericId = conv ? Number(conv.id) : NaN;
      if (conv && Number.isFinite(numericId) && numericId > 0) {
        const updated = await firstValueFrom(
          this.http.put<any>(`${this.profileApiBase}/support-chats/${numericId}`, body),
        );
        savedId = String(updated.id);
      } else {
        const created = await firstValueFrom(
          this.http.post<any>(`${this.profileApiBase}/support-chats`, body),
        );
        savedId = String(created.id);
      }
      await this.loadSupportChatsFromApi(savedId);
    } catch (err) {
      console.error('Failed to send message:', err);
      this.showStatus('Could not send message.', 'error');
    }
  }

  async escalateToTeam(): Promise<void> {
    const conv = this.selectedConversation();
    if (!conv) return;
    const numericId = Number(conv.id);
    if (!Number.isFinite(numericId) || numericId <= 0) return;

    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const teamMsg: SupportChatMessage = {
      id: `msg_${Date.now().toString(36)}_t`,
      sender: 'team',
      senderName: 'Support Team',
      text: `Hello ${this.profileForm.controls.fullName.value || 'there'}! A Dysi support specialist has joined this conversation. Could you share your project name or domain so we can assist right away?`,
      time: nowTime,
    };

    try {
      await firstValueFrom(
        this.http.put<any>(`${this.profileApiBase}/support-chats/${numericId}`, {
          subject: conv.title,
          status: 'escalated',
          messagesJson: JSON.stringify([...(conv.messages || []), teamMsg]),
        }),
      );
      await this.loadSupportChatsFromApi(conv.id);
      this.showStatus('Escalated to Dysi Support Team.', 'success');
    } catch (err) {
      console.error('Escalation failed:', err);
    }
  }

  async clearAllSupportHistory(): Promise<void> {
    const list = this.supportConversations();
    if (!list.length) return;
    if (!window.confirm('Clear all support chat history? This cannot be undone.')) return;
    try {
      await firstValueFrom(this.http.delete(`${this.profileApiBase}/support-chats`));
      this.supportConversations.set([]);
      this.selectedConversationId.set(null);
      this.showStatus('Support history cleared.', 'info');
    } catch (err) {
      console.error('Failed to clear history:', err);
    }
  }

  async submitContactSupport(): Promise<void> {
    const uid = this.currentUid();
    const subject = this.contactSubject().trim();
    const msg = this.contactMessage().trim();
    if (!uid || !subject || !msg) return;
    const nowTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const messages: SupportChatMessage[] = [
      {
        id: `msg_${Date.now().toString(36)}_u`,
        sender: 'user',
        senderName: this.profileForm.controls.fullName.value || 'You',
        text: msg,
        time: nowTime,
      },
      {
        id: `msg_${Date.now().toString(36)}_t`,
        sender: 'team',
        senderName: 'Support Team',
        text: 'Thanks for reaching out! Your support ticket has been logged and our team will respond shortly.',
        time: nowTime,
      },
    ];
    try {
      const created = await firstValueFrom(
        this.http.post<any>(`${this.profileApiBase}/support-chats`, {
          subject,
          status: 'escalated',
          messagesJson: JSON.stringify(messages),
        }),
      );
      this.contactSubject.set('');
      this.contactMessage.set('');
      await this.loadSupportChatsFromApi(String(created.id));
      this.supportTab.set('chat');
      this.showStatus('Support ticket submitted!', 'success');
    } catch (err) {
      console.error(err);
    }
  }

  getLastMessagePreview(conv: SupportConversation): string {
    const last = conv.messages?.[conv.messages.length - 1];
    if (!last) return 'No messages yet';
    const prefix = last.sender === 'user' ? 'You: ' : last.sender === 'ai' ? 'AI: ' : 'Support: ';
    return prefix + last.text;
  }

  private buildSupportAiReply(prompt: string): string {
    const lower = prompt.toLowerCase();
    if (lower.includes('booking') || lower.includes('seat')) {
      return 'You can configure booking forms and bus seat layouts (2+2 or 3+2) in Admin → Booking Settings. Would you like me to escalate this to our support team for custom setup?';
    }
    if (lower.includes('domain') || lower.includes('dns')) {
      return 'To connect a custom domain, go to Admin → Settings and add your domain CNAME pointing to dysi.web.app. Click "Escalate to Team" if you need live DNS help.';
    }
    if (lower.includes('template') || lower.includes('theme')) {
      return 'You can browse ready-made business themes in the Templates tab and click "Use Template" to apply one to your project requirement.';
    }
    return 'Thanks for your question! I have noted your request. You can click "Escalate to Team" at the top right anytime to connect directly with a Dysi support specialist.';
  }

  getSelectedTemplateName(): string {
    const id = this.profileForm.controls.selectedTemplate.value;
    return this.templates.find((t) => t.id === id)?.name || id || 'Not Selected';
  }

  resetForm(): void {
    const email = this.profileForm.controls.email.value;
    this.profileForm.reset({
      projectName: '',
      fullName: '',
      email,
      phoneNumber: '',
      contactAddress: '',
      expectedCompletionDate: '',
      projectBudget: '',
      businessType: 'E-commerce / Online Store',
      primaryDomain: '',
      projectDescription: '',
      selectedTemplate: 'gym-pro',
      selectedPlan: 'free',
    });
    this.activeProfileDraftId.set(null);
    this.projectNameStatus.set('idle');
    this.projectNameMessage.set('');
    this.domainStatus.set('idle');
    this.domainMessage.set('');
    this.currentStep.set(1);
    this.alternativeDomains.clear();
    this.addAlternativeDomain('');
    this.showStatus('Form fields cleared.', 'info');
  }

  async saveProfile(status: 'draft' | 'submitted'): Promise<void> {
    const uid = this.currentUid();
    if (!uid) {
      this.showStatus('Please sign in first to save your profile.', 'error');
      return;
    }
    if (status === 'submitted' && this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.showStatus(
        'Please complete all required fields (Full Name, Email, Phone Number, Project Name, Business Type, and Project Description) before submitting.',
        'error',
      );
      return;
    }

    const [nameOk, domainOk] = await Promise.all([
      this.validateProjectNameNow(),
      this.validatePrimaryDomainNow(),
    ]);
    if (!nameOk) {
      this.showStatus(this.projectNameMessage() || 'Project Name must be filled and unique.', 'error');
      return;
    }
    if (!domainOk) {
      this.showStatus(this.domainMessage() || 'Please enter a valid, unique Primary Domain.', 'error');
      return;
    }

    this.isSaving.set(true);
    try {
      const raw = this.profileForm.getRawValue();
      const cleanAlternativeDomains = (raw.alternativeDomains as string[])
        .map((d) => d.trim())
        .filter(Boolean);

      const resolvedProjectName = raw.projectName.trim();

      const profileExtra: UserProfileRequirement = {
        uid,
        projectName: resolvedProjectName,
        fullName: raw.fullName.trim(),
        email: raw.email.trim(),
        phoneNumber: raw.phoneNumber.trim(),
        contactAddress: raw.contactAddress.trim(),
        photoURL: this.customPhotoUrl(),
        expectedCompletionDate: raw.expectedCompletionDate,
        projectBudget: this.formatBudgetDisplay(raw.projectBudget),
        businessType: raw.businessType,
        primaryDomain: raw.primaryDomain.trim(),
        alternativeDomains: cleanAlternativeDomains,
        projectDescription: raw.projectDescription,
        selectedTemplate: raw.selectedTemplate,
        selectedPlan: raw.selectedPlan || 'free',
        status,
      };

      // 1. Save user profile to SQL Server
      await firstValueFrom(
        this.http.put(this.profileApiBase, {
          displayName: raw.fullName.trim() || null,
          phone: raw.phoneNumber.trim() || null,
          photoUrl: this.customPhotoUrl() || null,
          contactAddress: raw.contactAddress.trim() || null,
          profileDataJson: JSON.stringify(profileExtra),
        }),
      );

      // 2. Create or update the WebsiteProjectRequest in SQL Server (also auto-creates UserProject on create)
      let apiMessage =
        status === 'submitted'
          ? 'Project requirement submitted successfully!'
          : 'Profile & requirement saved as draft.';
      let savedProjectId: number | null = this.activeProfileDraftId();

      const hasRequirementData =
        status === 'submitted' ||
        Boolean(resolvedProjectName || raw.primaryDomain.trim() || raw.projectDescription.trim());

      if (hasRequirementData) {
        const apiStatus = status === 'draft' ? 'Draft' : 'New';
        const templateName = this.getSelectedTemplateName();
        const selectedTemplateId = raw.selectedTemplate || null;
        const selectedPlan = raw.selectedPlan || 'free';

        if (savedProjectId && savedProjectId > 0) {
          const updateDto: UpdateWebsiteProjectRequestDto = {
            projectName: resolvedProjectName,
            fullName: raw.fullName.trim() || undefined,
            emailAddress: raw.email.trim() || undefined,
            phoneNumber: raw.phoneNumber.trim() || undefined,
            contactAddress: raw.contactAddress.trim() || null,
            businessType: raw.businessType.trim() || 'Other',
            primaryDomain: raw.primaryDomain.trim() || null,
            expectedCompletionDate: raw.expectedCompletionDate.trim() || null,
            projectBudget: this.parseBudget(raw.projectBudget),
            projectDescription: raw.projectDescription.trim() || 'Draft project requirement',
            alternativeDomains: cleanAlternativeDomains,
            status: apiStatus,
            selectedTemplateId,
            templateName,
            selectedPlan,
          };
          const updated = await firstValueFrom(
            this.websiteProjectRequestApi.update(savedProjectId, updateDto),
          );
          savedProjectId = updated.id;
          if (updated.websiteSlug) {
            this.submittedWebsiteSlug.set(updated.websiteSlug);
          }
        } else {
          const apiDto: CreateWebsiteProjectRequestDto = {
            projectName: resolvedProjectName,
            fullName: raw.fullName.trim() || 'Dysi Customer',
            emailAddress: raw.email.trim(),
            phoneNumber: raw.phoneNumber.trim() || '0000000000',
            contactAddress: raw.contactAddress.trim() || null,
            businessType: raw.businessType.trim() || 'Other',
            primaryDomain: raw.primaryDomain.trim() || null,
            expectedCompletionDate: raw.expectedCompletionDate.trim() || null,
            projectBudget: this.parseBudget(raw.projectBudget),
            projectDescription: raw.projectDescription.trim() || 'Draft project requirement',
            alternativeDomains: cleanAlternativeDomains,
            status: apiStatus,
            selectedTemplateId,
            templateName,
            selectedPlan,
          };

          const apiResponse = await firstValueFrom(this.websiteProjectRequestApi.create(apiDto));
          savedProjectId = apiResponse.projectId;
          if (apiResponse.websiteSlug) {
            this.submittedWebsiteSlug.set(apiResponse.websiteSlug);
          }
          if (status === 'submitted') {
            apiMessage = apiResponse.message || apiMessage;
          }
        }

        if (savedProjectId) {
          this.submittedProjectId.set(savedProjectId);
          this.selectedRequirementId.set(String(savedProjectId));
          this.activeProfileDraftId.set(status === 'draft' ? savedProjectId : null);
        }
      }

      // 3. Reload My Requirements and My Projects immediately from SQL Server
      await Promise.all([
        this.loadRequirementsFromApi(savedProjectId ? String(savedProjectId) : null),
        this.loadProjectsFromApi(),
      ]);

      this.submissionStatus.set(status);
      if (status === 'submitted') {
        this.currentStep.set(4);
        const refSuffix = savedProjectId ? ` (Reference ID: #${savedProjectId})` : '';
        this.showStatus(`${apiMessage}${refSuffix}`, 'success');
      } else {
        this.showStatus('Profile & requirement saved as draft.', 'success');
      }
    } catch (err) {
      console.error('Error saving profile:', err);
      this.showStatus(this.extractSaveErrorMessage(err, status), 'error');
    } finally {
      this.isSaving.set(false);
    }
  }

  async signInWithGoogle(): Promise<void> {
    try {
      await this.websiteData.signInWithGoogle();
    } catch (err) {
      console.error(err);
      this.showStatus('Google sign-in failed.', 'error');
    }
  }

  async signOut(): Promise<void> {
    this.isTopMenuOpen.set(false);
    await this.websiteData.signOut();
    void this.router.navigate(['/']);
  }

  // ---- MY REQUIREMENTS TIMELINE METHODS ----
  selectRequirement(item: ProjectRequirementItem): void {
    this.selectedRequirementId.set(item.id);
    this.reqEditorTitle.set(item.title || '');
    this.reqEditorBusinessType.set(item.businessType || 'E-commerce / Online Store');
    this.reqEditorPrimaryDomain.set(item.primaryDomain || '');
    this.reqEditorAltDomains.set((item.alternativeDomains || []).join(', '));
    this.reqEditorDescription.set(item.projectDescription || '');
  }

  startNewRequirement(): void {
    this.selectedRequirementId.set(null);
    this.reqEditorTitle.set('');
    this.reqEditorBusinessType.set('E-commerce / Online Store');
    this.reqEditorPrimaryDomain.set('');
    this.reqEditorAltDomains.set('');
    this.reqEditorDescription.set('');
    this.activeSidebarItem.set('requirements');
    this.showStatus('Started a new requirement. Enter a Project Name and details, then save.', 'info');
  }

  applyReqFormat(action: 'bold' | 'italic' | 'underline' | 'bullet' | 'clear'): void {
    const current = this.reqEditorDescription();
    if (action === 'clear') {
      this.reqEditorDescription.set('');
      return;
    }
    const map: Record<string, string> = {
      bold: '**Key Feature**',
      italic: '_Design note_',
      underline: '__Highlight__',
      bullet: '\n• ',
    };
    this.reqEditorDescription.set(`${current}${current && action !== 'bullet' ? ' ' : ''}${map[action]}`);
  }

  generateReqAiDraft(): void {
    const title = this.reqEditorTitle() || this.reqEditorBusinessType();
    const domain = this.reqEditorPrimaryDomain() || 'mybusiness.com';
    const draft = [
      `Website Requirement`,
      `I need a modern and responsive website for ${title} (${domain}).`,
      '',
      'Key Features:',
      '• Home page with hero banner, offers, and highlights.',
      '• Products / Services catalog with categories and search.',
      '• Online enquiry / booking form with instant notifications.',
      '• Admin panel to manage content, images, and inquiries.',
      '• Mobile-friendly and SEO-optimized performance.',
    ].join('\n');
    this.reqEditorDescription.set(draft);
    this.showStatus('AI requirement draft generated.', 'success');
  }

  async saveSelectedRequirement(status: 'draft' | 'submitted'): Promise<void> {
    const uid = this.currentUid();
    if (!uid) return;

    const description = this.reqEditorDescription().trim();
    if (status === 'submitted' && !description) {
      this.showStatus('Please enter a Project Requirement / Description before submitting.', 'error');
      return;
    }

    this.isSaving.set(true);
    try {
      const altDomains = this.reqEditorAltDomains()
        .split(',')
        .map((d) => d.trim())
        .filter(Boolean);

      const raw = this.profileForm.getRawValue();
      const projectName =
        this.reqEditorTitle().trim() ||
        (this.reqEditorPrimaryDomain().trim()
          ? `${this.reqEditorBusinessType()} (${this.reqEditorPrimaryDomain().trim()})`
          : `${this.reqEditorBusinessType()} Website`);
      const apiStatus = status === 'draft' ? 'Draft' : 'New';
      const existingIdStr = this.selectedRequirementId();
      const numericId = existingIdStr ? Number(existingIdStr) : NaN;
      const isExisting = Number.isFinite(numericId) && numericId > 0 && this.requirements().some((r) => r.id === existingIdStr);

      let savedId: string;
      if (isExisting) {
        const updateDto: UpdateWebsiteProjectRequestDto = {
          projectName,
          fullName: raw.fullName.trim() || undefined,
          emailAddress: raw.email.trim() || undefined,
          phoneNumber: raw.phoneNumber.trim() || undefined,
          contactAddress: raw.contactAddress.trim() || null,
          businessType: this.reqEditorBusinessType(),
          primaryDomain: this.reqEditorPrimaryDomain().trim() || null,
          projectDescription: description || 'Draft project requirement',
          alternativeDomains: altDomains,
          status: apiStatus,
          templateName: this.getSelectedTemplateName(),
        };
        const updated = await firstValueFrom(
          this.websiteProjectRequestApi.update(numericId, updateDto),
        );
        savedId = String(updated.id);
      } else {
        const createDto: CreateWebsiteProjectRequestDto = {
          projectName,
          fullName: raw.fullName.trim() || 'Dysi Customer',
          emailAddress: raw.email.trim(),
          phoneNumber: raw.phoneNumber.trim() || '0000000000',
          contactAddress: raw.contactAddress.trim() || null,
          businessType: this.reqEditorBusinessType(),
          primaryDomain: this.reqEditorPrimaryDomain().trim() || null,
          expectedCompletionDate: raw.expectedCompletionDate.trim() || null,
          projectBudget: this.parseBudget(raw.projectBudget),
          projectDescription: description || 'Draft project requirement',
          alternativeDomains: altDomains,
          status: apiStatus,
          templateName: this.getSelectedTemplateName(),
        };
        const created = await firstValueFrom(this.websiteProjectRequestApi.create(createDto));
        savedId = String(created.projectId);
      }

      await Promise.all([
        this.loadRequirementsFromApi(savedId),
        this.loadProjectsFromApi(),
      ]);

      this.showStatus(
        status === 'submitted'
          ? 'Requirement saved and added to My Projects!'
          : 'Requirement saved as draft.',
        'success',
      );
    } catch (err) {
      console.error('Failed to save requirement:', err);
      this.showStatus(this.extractSaveErrorMessage(err, status), 'error');
    } finally {
      this.isSaving.set(false);
    }
  }

  async deleteRequirement(item: ProjectRequirementItem, event: Event): Promise<void> {
    event.stopPropagation();
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    const numericId = Number(item.id);
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    try {
      await firstValueFrom(this.websiteProjectRequestApi.delete(numericId));
      if (this.selectedRequirementId() === item.id) {
        this.selectedRequirementId.set(null);
      }
      await this.loadRequirementsFromApi();
      this.showStatus('Requirement deleted.', 'info');
    } catch (err) {
      console.error('Failed to delete requirement:', err);
      this.showStatus('Could not delete requirement.', 'error');
    }
  }

  formatReqTime(value: any): string {
    const d = this.toDate(value);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  formatReqFullDate(value: any): string {
    const d = this.toDate(value);
    return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at ${this.formatReqTime(value)}`;
  }

  getReqStatusLabel(status?: string): string {
    if (status === 'approved') return 'Approved';
    if (status === 'submitted') return 'Submitted';
    return 'Draft (Saved)';
  }

  // ---- MY PROJECTS METHODS ----
  selectProject(proj: UserProjectItem): void {
    this.selectedProjectId.set(proj.id);
    this.projectNotesDraft.set(proj.notes || '');
    this.editProjStatus.set(proj.status);
    this.editProjDomain.set(proj.domain || '');
    this.editProjExpectedDate.set(proj.expectedCompletion || '');
    this.editProjDescription.set(proj.description || '');
    this.showAddReleaseForm.set(false);
  }

  private buildProjectApiPayload(proj: UserProjectItem): {
    name: string;
    businessType: string;
    templateName: string;
    status: string;
    projectDataJson: string;
  } {
    return {
      name: proj.name,
      businessType: 'Custom Website',
      templateName: this.getSelectedTemplateName(),
      status: proj.status,
      projectDataJson: JSON.stringify({
        domain: proj.domain,
        description: proj.description,
        thumbnailUrl: proj.thumbnailUrl || '',
        startedDate: proj.startedDate,
        expectedCompletion: proj.expectedCompletion,
        lastReleaseDate: proj.lastReleaseDate,
        latestFeature: proj.latestFeature,
        releases: proj.releases,
        features: proj.features,
        notes: proj.notes,
      }),
    };
  }

  async createProject(): Promise<void> {
    const uid = this.currentUid();
    if (!uid || this.newProjectForm.invalid) return;
    const val = this.newProjectForm.getRawValue();
    const todayStr = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const draftProj: UserProjectItem = {
      id: '',
      uid,
      name: val.name.trim(),
      domain: val.domain.trim() || 'www.mywebsite.com',
      description: val.description.trim() || 'Custom website project managed on Dysi.',
      thumbnailUrl: val.thumbnailUrl.trim(),
      status: val.status,
      startedDate: todayStr,
      expectedCompletion: val.expectedCompletion || 'TBD',
      lastReleaseDate: todayStr,
      latestFeature: 'Initial project setup',
      releases: [
        {
          version: 'v1.0.0',
          date: todayStr,
          title: 'Initial Release',
          changes: ['Project setup & initial configuration'],
          isCurrent: true,
        },
      ],
      features: [
        { label: 'Responsive homepage & navigation', done: true },
        { label: 'Admin CMS & content management', done: false },
      ],
      notes: '',
    };

    try {
      const created = await firstValueFrom(
        this.http.post<any>(`${this.profileApiBase}/projects`, this.buildProjectApiPayload(draftProj)),
      );
      this.newProjectForm.reset({
        name: '',
        domain: '',
        description: '',
        thumbnailUrl: '',
        status: 'Not Started',
        expectedCompletion: '',
      });
      this.showNewProjectForm.set(false);
      await this.loadProjectsFromApi(String(created.id));
      this.showStatus('New project created successfully!', 'success');
    } catch (err) {
      console.error('Failed to create project:', err);
      this.showStatus('Could not create project. Please try again.', 'error');
    }
  }

  async addProjectRelease(): Promise<void> {
    const proj = this.selectedProject();
    if (!proj || this.newReleaseForm.invalid) return;
    const numericId = Number(proj.id);
    if (!Number.isFinite(numericId) || numericId <= 0) return;

    const val = this.newReleaseForm.getRawValue();
    const todayStr = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const changes = val.changesText
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);
    const updatedReleases: ProjectReleaseItem[] = [
      {
        version: val.version.trim(),
        date: todayStr,
        title: val.title.trim(),
        changes: changes.length ? changes : ['Feature update & improvements'],
        isCurrent: true,
      },
      ...(proj.releases || []).map((r) => ({ ...r, isCurrent: false })),
    ];

    const updatedProj: UserProjectItem = {
      ...proj,
      releases: updatedReleases,
      lastReleaseDate: todayStr,
      latestFeature: val.title.trim(),
    };

    try {
      await firstValueFrom(
        this.http.put<any>(
          `${this.profileApiBase}/projects/${numericId}`,
          this.buildProjectApiPayload(updatedProj),
        ),
      );
      this.newReleaseForm.reset({ version: '', title: '', changesText: '' });
      this.showAddReleaseForm.set(false);
      await this.loadProjectsFromApi(proj.id);
      this.showStatus('Release added to project history.', 'success');
    } catch (err) {
      console.error(err);
      this.showStatus('Failed to add release.', 'error');
    }
  }

  async saveProjectDetails(): Promise<void> {
    const proj = this.selectedProject();
    if (!proj) return;
    const numericId = Number(proj.id);
    if (!Number.isFinite(numericId) || numericId <= 0) return;

    const updatedProj: UserProjectItem = {
      ...proj,
      status: this.editProjStatus(),
      domain: this.editProjDomain().trim(),
      expectedCompletion: this.editProjExpectedDate().trim(),
      description: this.editProjDescription().trim(),
    };

    try {
      await firstValueFrom(
        this.http.put<any>(
          `${this.profileApiBase}/projects/${numericId}`,
          this.buildProjectApiPayload(updatedProj),
        ),
      );
      await this.loadProjectsFromApi(proj.id);
      this.showStatus('Project details updated.', 'success');
    } catch (err) {
      console.error(err);
      this.showStatus('Failed to update project details.', 'error');
    }
  }

  async addProjectFeature(): Promise<void> {
    const proj = this.selectedProject();
    const label = this.newFeatureText().trim();
    if (!proj || !label) return;
    const numericId = Number(proj.id);
    if (!Number.isFinite(numericId) || numericId <= 0) return;

    const updatedProj: UserProjectItem = {
      ...proj,
      features: [...(proj.features || []), { label, done: false }],
    };
    try {
      await firstValueFrom(
        this.http.put<any>(
          `${this.profileApiBase}/projects/${numericId}`,
          this.buildProjectApiPayload(updatedProj),
        ),
      );
      this.newFeatureText.set('');
      await this.loadProjectsFromApi(proj.id);
    } catch (err) {
      console.error(err);
    }
  }

  async toggleProjectFeature(index: number): Promise<void> {
    const proj = this.selectedProject();
    if (!proj) return;
    const numericId = Number(proj.id);
    if (!Number.isFinite(numericId) || numericId <= 0) return;

    const updatedProj: UserProjectItem = {
      ...proj,
      features: (proj.features || []).map((f, i) => (i === index ? { ...f, done: !f.done } : f)),
    };
    try {
      await firstValueFrom(
        this.http.put<any>(
          `${this.profileApiBase}/projects/${numericId}`,
          this.buildProjectApiPayload(updatedProj),
        ),
      );
      await this.loadProjectsFromApi(proj.id);
    } catch (err) {
      console.error(err);
    }
  }

  async saveProjectNotes(): Promise<void> {
    const proj = this.selectedProject();
    if (!proj) return;
    const numericId = Number(proj.id);
    if (!Number.isFinite(numericId) || numericId <= 0) return;

    const updatedProj: UserProjectItem = {
      ...proj,
      notes: this.projectNotesDraft(),
    };
    try {
      await firstValueFrom(
        this.http.put<any>(
          `${this.profileApiBase}/projects/${numericId}`,
          this.buildProjectApiPayload(updatedProj),
        ),
      );
      await this.loadProjectsFromApi(proj.id);
      this.showStatus('Project notes saved.', 'success');
    } catch (err) {
      console.error(err);
      this.showStatus('Failed to save project notes.', 'error');
    }
  }

  getProjectStatusClass(status?: ProjectStatusType): string {
    switch (status) {
      case 'In Progress':
        return 'proj-status--progress';
      case 'Completed':
        return 'proj-status--completed';
      case 'Upgrading':
        return 'proj-status--upgrading';
      default:
        return 'proj-status--not-started';
    }
  }

  private toDate(value: any): Date {
    if (!value) return new Date();
    if (value instanceof Date) return value;
    if (typeof value?.toDate === 'function') return value.toDate();
    if (typeof value?.seconds === 'number') return new Date(value.seconds * 1000);
    return new Date(value);
  }

  private parseBudget(value: string): number | null {
    const cleaned = value.replace(/[^0-9.]/g, '').trim();
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private extractSaveErrorMessage(err: unknown, status: 'draft' | 'submitted'): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return 'Could not connect to the backend API. Make sure the Dotnet API is running.';
      }
      const validationErrors = err.error?.errors as Record<string, string[]> | undefined;
      if (validationErrors && typeof validationErrors === 'object') {
        const messages = Object.values(validationErrors).flat().filter(Boolean);
        if (messages.length > 0) {
          return messages.join(' ');
        }
      }
      if (typeof err.error?.message === 'string' && err.error.message.trim()) {
        return err.error.message;
      }
      return `API request failed with status ${err.status}.`;
    }
    return status === 'submitted'
      ? 'Could not submit project requirement. Please try again.'
      : 'Could not save draft. Check Firestore permissions.';
  }

  private showStatus(message: string, type: 'success' | 'error' | 'info'): void {
    this.statusMessage.set(message);
    this.statusType.set(type);
  }
}
