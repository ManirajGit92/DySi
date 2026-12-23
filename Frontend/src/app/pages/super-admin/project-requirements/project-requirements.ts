import { CommonModule } from '@angular/common';
import {
  Component,
  HostListener,
  Input,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import {
  ProjectRequestStatus,
  WebsiteProjectRequestResponse,
} from '../../../core/models/website-project-request.models';
import { WebsiteProjectRequestService } from '../../../core/services/website-project-request.service';

export interface ActivityLogEntry {
  icon: string;
  color: 'purple' | 'blue' | 'green' | 'amber';
  title: string;
  detail: string;
  timestamp: string;
}

@Component({
  selector: 'app-project-requirements',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './project-requirements.html',
  styleUrls: ['./project-requirements.scss'],
})
export class ProjectRequirementsComponent implements OnInit {
  private readonly projectRequestApi = inject(WebsiteProjectRequestService);

  @Input() currentUserName = 'Super Admin';
  @Input() currentUserEmail = '';
  @Input() adminUsers: Array<{ displayName?: string; email?: string }> = [];

  readonly requirements = signal<WebsiteProjectRequestResponse[]>([]);
  readonly isLoading = signal(false);
  readonly loadError = signal('');
  readonly isUpdating = signal(false);

  readonly toastMessage = signal('');
  readonly toastType = signal<'success' | 'error'>('success');

  // Search & filters
  readonly globalSearch = signal('');
  readonly tableSearch = signal('');
  readonly statusFilter = signal<'All' | ProjectRequestStatus>('All');
  readonly businessTypeFilter = signal<string>('All');
  readonly showFiltersPanel = signal(false);

  // Selection & pagination
  readonly selectedId = signal<number | null>(null);
  readonly selectedRowIds = signal<number[]>([]);
  readonly currentPage = signal(1);
  readonly pageSize = 6;

  // Detail panel tabs & actions
  readonly activeDetailTab = signal<'overview' | 'requirement' | 'planning' | 'comments' | 'activity'>('overview');
  readonly showStatusDropdown = signal(false);
  readonly showAssignModal = signal(false);
  readonly assignInput = signal('');
  readonly showFullModal = signal(false);
  readonly newCommentText = signal('');

  readonly statusOptions: ProjectRequestStatus[] = [
    'New',
    'Under Review',
    'In Progress',
    'Completed',
  ];

  // Dashboard Summary Metrics
  readonly summary = computed(() => {
    const list = this.requirements();
    const uniqueEmails = new Set(
      list.map((r) => (r.emailAddress || '').trim().toLowerCase()).filter(Boolean),
    );
    const totalBudget = list.reduce((sum, r) => sum + (Number(r.projectBudget) || 0), 0);

    return {
      total: list.length,
      newRequests: list.filter((r) => this.normalizeStatus(r.status) === 'New').length,
      underReview: list.filter((r) => this.normalizeStatus(r.status) === 'Under Review').length,
      inProgress: list.filter((r) => {
        const s = this.normalizeStatus(r.status);
        return s === 'In Progress' || s === 'Under Review';
      }).length,
      completed: list.filter((r) => this.normalizeStatus(r.status) === 'Completed').length,
      uniqueUsers: uniqueEmails.size,
      totalBudget,
    };
  });

  readonly businessTypeOptions = computed(() => {
    const types = new Set(
      this.requirements()
        .map((r) => r.businessType)
        .filter(Boolean),
    );
    return ['All', ...Array.from(types).sort()];
  });

  readonly filteredRequirements = computed(() => {
    const gq = this.globalSearch().toLowerCase().trim();
    const tq = this.tableSearch().toLowerCase().trim();
    const status = this.statusFilter();
    const biz = this.businessTypeFilter();

    return this.requirements().filter((req) => {
      const normalizedStatus = this.normalizeStatus(req.status);
      if (status !== 'All') {
        if (status === 'In Progress') {
          if (normalizedStatus !== 'In Progress' && normalizedStatus !== 'Under Review') {
            return false;
          }
        } else if (normalizedStatus !== status) {
          return false;
        }
      }

      if (biz !== 'All' && req.businessType !== biz) {
        return false;
      }

      const combinedHaystack = [
        this.formatRefId(req.id),
        req.title || '',
        req.fullName,
        req.emailAddress,
        req.phoneNumber,
        req.contactAddress || '',
        req.businessType,
        req.primaryDomain || '',
        req.projectDescription,
        req.assignedTo || '',
        ...(req.alternativeDomains || []).map((d) => d.domainName),
      ]
        .join(' ')
        .toLowerCase();

      if (gq && !combinedHaystack.includes(gq)) return false;
      if (tq && !combinedHaystack.includes(tq)) return false;

      return true;
    });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredRequirements().length / this.pageSize)),
  );

  readonly paginatedRequirements = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredRequirements().slice(start, start + this.pageSize);
  });

  readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = Math.min(this.currentPage(), total);
    const pages: Array<number | '...'> = [];

    if (total <= 6) {
      for (let i = 1; i <= total; i++) pages.push(i);
      return pages;
    }

    pages.push(1);
    if (current > 3) pages.push('...');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (current < total - 2) pages.push('...');
    pages.push(total);
    return pages;
  });

  readonly paginationRange = computed(() => {
    const total = this.filteredRequirements().length;
    if (total === 0) return { start: 0, end: 0, total: 0 };
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize + 1;
    const end = Math.min(page * this.pageSize, total);
    return { start, end, total };
  });

  readonly selectedRequirement = computed(() => {
    const id = this.selectedId();
    const list = this.requirements();
    if (!list.length) return null;
    if (id !== null) {
      const found = list.find((r) => r.id === id);
      if (found) return found;
    }
    return this.filteredRequirements()[0] || list[0];
  });

  readonly selectedActivityLog = computed<ActivityLogEntry[]>(() => {
    const req = this.selectedRequirement();
    if (!req) return [];

    const entries: ActivityLogEntry[] = [
      {
        icon: 'fa-paper-plane',
        color: 'green',
        title: 'Requirement Submitted',
        detail: `${req.fullName} submitted this ${req.businessType} requirement via My Profile.`,
        timestamp: req.createdAt,
      },
    ];

    if (req.assignedTo) {
      entries.push({
        icon: 'fa-user-check',
        color: 'purple',
        title: 'Project Assigned',
        detail: `Assigned to ${req.assignedTo}.`,
        timestamp: req.updatedAt || req.createdAt,
      });
    }

    const status = this.normalizeStatus(req.status);
    if (status !== 'New') {
      entries.push({
        icon: 'fa-arrows-rotate',
        color: status === 'Completed' ? 'green' : 'blue',
        title: `Status Updated to ${status}`,
        detail: `Current workflow stage is "${status}".`,
        timestamp: req.updatedAt || req.createdAt,
      });
    }

    for (const c of req.comments || []) {
      entries.push({
        icon: 'fa-comment-dots',
        color: 'amber',
        title: `Comment by ${c.authorName}`,
        detail: c.commentText,
        timestamp: c.createdAt,
      });
    }

    return entries.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  });

  readonly isAllVisibleSelected = computed(() => {
    const visible = this.paginatedRequirements();
    if (!visible.length) return false;
    const chosen = this.selectedRowIds();
    return visible.every((r) => chosen.includes(r.id));
  });

  private toastTimer?: number;

  ngOnInit(): void {
    void this.loadRequirements();
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.showStatusDropdown.set(false);
  }

  async loadRequirements(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set('');
    try {
      const data = await firstValueFrom(this.projectRequestApi.getAll());
      const normalized = (data || []).map((item) => ({
        ...item,
        status: this.normalizeStatus(item.status),
        alternativeDomains: item.alternativeDomains || [],
        comments: item.comments || [],
      }));
      this.requirements.set(normalized);
      if (normalized.length > 0 && this.selectedId() === null) {
        this.selectedId.set(normalized[0].id);
      }
    } catch (err: any) {
      console.error('Failed to load project requirements:', err);
      const status = err?.status;
      if (status === 401 || status === 403) {
        this.loadError.set(
          `Access denied (HTTP ${status}). Please sign in with a Super Admin account.`,
        );
      } else {
        this.loadError.set(
          'Could not load project requirements from the Dotnet API. Ensure Dysi.Api is running and migrations are applied.',
        );
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  selectRequirement(req: WebsiteProjectRequestResponse): void {
    this.selectedId.set(req.id);
    this.showStatusDropdown.set(false);
  }

  setStatusFilter(status: 'All' | ProjectRequestStatus): void {
    this.statusFilter.set(status);
    this.currentPage.set(1);
  }

  onSearchChange(source: 'global' | 'table', value: string): void {
    if (source === 'global') {
      this.globalSearch.set(value);
    } else {
      this.tableSearch.set(value);
    }
    this.currentPage.set(1);
  }

  goToPage(page: number | '...'): void {
    if (typeof page !== 'number') return;
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
  }

  toggleSelectRow(id: number, event: Event): void {
    event.stopPropagation();
    this.selectedRowIds.update((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id],
    );
  }

  toggleSelectAllVisible(): void {
    const visibleIds = this.paginatedRequirements().map((r) => r.id);
    if (this.isAllVisibleSelected()) {
      this.selectedRowIds.update((ids) => ids.filter((id) => !visibleIds.includes(id)));
    } else {
      this.selectedRowIds.update((ids) => Array.from(new Set([...ids, ...visibleIds])));
    }
  }

  toggleStatusMenu(event: Event): void {
    event.stopPropagation();
    this.showStatusDropdown.update((v) => !v);
  }

  async changeStatus(newStatus: ProjectRequestStatus): Promise<void> {
    const req = this.selectedRequirement();
    if (!req) return;
    this.showStatusDropdown.set(false);
    this.isUpdating.set(true);
    try {
      const res = await firstValueFrom(this.projectRequestApi.updateStatus(req.id, newStatus));
      this.requirements.update((list) =>
        list.map((item) =>
          item.id === req.id
            ? { ...item, status: res.status, updatedAt: res.updatedAt }
            : item,
        ),
      );
      this.showToast(`Status updated to "${newStatus}" for ${this.formatRefId(req.id)}.`, 'success');
    } catch (err) {
      console.error('Failed to update status:', err);
      this.showToast('Failed to update status. Please try again.', 'error');
    } finally {
      this.isUpdating.set(false);
    }
  }

  openAssignModal(): void {
    const req = this.selectedRequirement();
    if (!req) return;
    this.assignInput.set(req.assignedTo || '');
    this.showAssignModal.set(true);
  }

  async saveAssignment(): Promise<void> {
    const req = this.selectedRequirement();
    if (!req) return;
    const assignee = this.assignInput().trim() || null;
    this.isUpdating.set(true);
    try {
      const res = await firstValueFrom(this.projectRequestApi.assignProject(req.id, assignee));
      this.requirements.update((list) =>
        list.map((item) =>
          item.id === req.id
            ? { ...item, assignedTo: res.assignedTo, updatedAt: res.updatedAt }
            : item,
        ),
      );
      this.showAssignModal.set(false);
      this.showToast(
        res.assignedTo
          ? `Assigned ${this.formatRefId(req.id)} to ${res.assignedTo}.`
          : `Cleared assignment for ${this.formatRefId(req.id)}.`,
        'success',
      );
    } catch (err) {
      console.error('Failed to assign project:', err);
      this.showToast('Failed to assign project. Please try again.', 'error');
    } finally {
      this.isUpdating.set(false);
    }
  }

  async submitComment(): Promise<void> {
    const req = this.selectedRequirement();
    const text = this.newCommentText().trim();
    if (!req || !text) return;

    this.isUpdating.set(true);
    try {
      const created = await firstValueFrom(
        this.projectRequestApi.addComment(req.id, {
          authorName: this.currentUserName || 'Super Admin',
          authorEmail: this.currentUserEmail || null,
          commentText: text,
        }),
      );
      this.requirements.update((list) =>
        list.map((item) =>
          item.id === req.id
            ? {
                ...item,
                updatedAt: created.createdAt,
                comments: [created, ...(item.comments || [])],
              }
            : item,
        ),
      );
      this.newCommentText.set('');
      this.showToast('Comment added successfully.', 'success');
    } catch (err) {
      console.error('Failed to add comment:', err);
      this.showToast('Failed to add comment. Please try again.', 'error');
    } finally {
      this.isUpdating.set(false);
    }
  }

  async deleteRequirement(req: WebsiteProjectRequestResponse, event?: Event): Promise<void> {
    event?.stopPropagation();
    const title = this.getProjectTitle(req);
    const confirmed = window.confirm(
      `Delete project requirement ${this.formatRefId(req.id)} ("${title}") submitted by ${req.fullName}? This action cannot be undone.`,
    );
    if (!confirmed) return;

    this.isUpdating.set(true);
    try {
      await firstValueFrom(this.projectRequestApi.delete(req.id));
      const remaining = this.requirements().filter((item) => item.id !== req.id);
      this.requirements.set(remaining);
      this.selectedRowIds.update((ids) => ids.filter((id) => id !== req.id));

      if (this.selectedId() === req.id) {
        this.selectedId.set(remaining.length > 0 ? remaining[0].id : null);
        this.showFullModal.set(false);
      }

      if (this.currentPage() > this.totalPages()) {
        this.currentPage.set(this.totalPages());
      }

      this.showToast(`Deleted ${this.formatRefId(req.id)} ("${title}") successfully.`, 'success');
    } catch (err) {
      console.error('Failed to delete project requirement:', err);
      this.showToast('Failed to delete project requirement. Please try again.', 'error');
    } finally {
      this.isUpdating.set(false);
    }
  }

  exportRequirementsCsv(): void {
    const chosenIds = this.selectedRowIds();
    const source =
      chosenIds.length > 0
        ? this.filteredRequirements().filter((r) => chosenIds.includes(r.id))
        : this.filteredRequirements();

    const rows: string[][] = [
      [
        'Ref ID',
        'Full Name',
        'Email',
        'Phone',
        'Contact Address',
        'Business Type',
        'Primary Domain',
        'Alternative Domains',
        'Budget (INR)',
        'Expected Completion',
        'Status',
        'Assigned To',
        'Submitted At',
        'Description',
      ],
      ...source.map((r) => [
        this.formatRefId(r.id),
        r.fullName,
        r.emailAddress,
        r.phoneNumber,
        r.contactAddress || '',
        r.businessType,
        r.primaryDomain || '',
        (r.alternativeDomains || []).map((d) => d.domainName).join('; '),
        r.projectBudget != null ? String(r.projectBudget) : '',
        r.expectedCompletionDate ? this.formatShortDate(r.expectedCompletionDate) : '',
        this.normalizeStatus(r.status),
        r.assignedTo || '',
        r.createdAt ? new Date(r.createdAt).toISOString() : '',
        r.projectDescription,
      ]),
    ];

    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dysi-project-requirements.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  normalizeStatus(status?: string | null): ProjectRequestStatus {
    if (
      status === 'New' ||
      status === 'Under Review' ||
      status === 'In Progress' ||
      status === 'Completed'
    ) {
      return status;
    }
    return 'New';
  }

  formatRefId(id: number): string {
    return `PR-${String(id).padStart(4, '0')}`;
  }

  getProjectTitle(req: WebsiteProjectRequestResponse): string {
    const explicitTitle = (req.title || '').trim();
    if (explicitTitle) {
      return explicitTitle;
    }
    const domain = (req.primaryDomain || '').trim();
    if (domain) {
      const cleaned = domain
        .replace(/^https?:\/\//i, '')
        .replace(/^www\./i, '')
        .split(/[./]/)[0];
      if (cleaned) {
        return `${cleaned.charAt(0).toUpperCase()}${cleaned.slice(1)} Website`;
      }
    }
    return req.businessType ? `${req.businessType.split('/')[0].trim()} Website` : 'Website Project';
  }

  formatCurrency(amount?: number | null): string {
    if (amount == null || Number.isNaN(Number(amount))) return '—';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(Number(amount));
  }

  formatShortDate(value?: string | null): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  formatDateTime(value?: string | null): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  getInitial(name?: string | null, email?: string | null): string {
    return (name || email || 'U').trim().charAt(0).toUpperCase();
  }

  getAvatarColorClass(name?: string | null): string {
    const classes = ['av--purple', 'av--green', 'av--blue', 'av--rose', 'av--amber', 'av--teal'];
    const text = (name || 'A').trim();
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash * 31 + text.charCodeAt(i)) % classes.length;
    }
    return classes[Math.abs(hash) % classes.length];
  }

  getBusinessTagClass(businessType?: string | null): string {
    const t = (businessType || '').toLowerCase();
    if (t.includes('e-commerce') || t.includes('store') || t.includes('shop')) return 'biz--coral';
    if (t.includes('travel') || t.includes('tour') || t.includes('book')) return 'biz--sky';
    if (t.includes('health') || t.includes('gym') || t.includes('fitness')) return 'biz--green';
    if (t.includes('education') || t.includes('institute') || t.includes('school')) return 'biz--indigo';
    if (t.includes('restaurant') || t.includes('food')) return 'biz--amber';
    return 'biz--purple';
  }

  getStatusBadgeClass(status?: string | null): string {
    const s = this.normalizeStatus(status);
    if (s === 'Completed') return 'st--completed';
    if (s === 'In Progress') return 'st--progress';
    if (s === 'Under Review') return 'st--review';
    return 'st--new';
  }

  getTimelineStage(status?: string | null): number {
    const s = this.normalizeStatus(status);
    if (s === 'Completed') return 3;
    if (s === 'In Progress') return 2;
    if (s === 'Under Review') return 1;
    return 0;
  }

  private showToast(message: string, type: 'success' | 'error'): void {
    this.toastMessage.set(message);
    this.toastType.set(type);
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastMessage.set(''), 4000);
  }
}
