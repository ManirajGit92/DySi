import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import { WebsiteDataService } from '../../core/services/website-data.service';
import { ProjectRequirementsComponent } from './project-requirements/project-requirements';

@Component({
  selector: 'app-super-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ProjectRequirementsComponent],
  templateUrl: './super-admin.html',
  styleUrls: ['./super-admin.scss']
})
export class SuperAdminComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly websiteData = inject(WebsiteDataService);
  private readonly router = inject(Router);
  private readonly adminUsersApi = `${environment.apiBaseUrl}/admin/users`;

  readonly activePortalTab = signal<'users' | 'requirements'>('users');
  readonly user$ = this.websiteData.user$;
  readonly users = signal<any[]>([]);
  readonly logs = signal<any[]>([]);
  readonly adminsWithPermissions = computed(() =>
    this.users()
      .filter((u) => u.email !== 'manirajmca.ac@gmail.com')
      .map((u) => ({
        ...u,
        sections: u.sections || {},
      })),
  );

  readonly searchQuery = signal('');

  readonly sectionsMeta = [
    { id: 'dashboard', label: 'Dashboard', icon: 'fa-table-cells-large' },
    { id: 'products', label: 'Products', icon: 'fa-cube' },
    { id: 'settings', label: 'Settings', icon: 'fa-gear' },
    { id: 'users', label: 'Users', icon: 'fa-users' },
    { id: 'analytics', label: 'Analytics', icon: 'fa-chart-line' },
    { id: 'bookings', label: 'Bookings', icon: 'fa-calendar-check' },
    { id: 'booking-settings', label: 'Booking Settings', icon: 'fa-sliders' }
  ];
  readonly filterRole = signal<'all' | 'admin' | 'super_admin' | 'restricted' | 'allowed'>('all');
  readonly logActionFilter = signal<string>('all');

  ngOnInit(): void {
    void this.loadSuperAdminData();
  }

  async loadSuperAdminData(): Promise<void> {
    await Promise.all([this.loadUsers(), this.loadAccessLogs()]);
  }

  private async loadUsers(): Promise<void> {
    try {
      const rows = await firstValueFrom(this.http.get<any[]>(this.adminUsersApi));
      const mapped = (rows || []).map((u) => {
        let sections: Record<string, boolean> = {};
        if (u.sectionPermissionsJson) {
          try {
            sections = JSON.parse(u.sectionPermissionsJson) || {};
          } catch {
            sections = {};
          }
        }
        return {
          ...u,
          uid: String(u.id),
          photoURL: u.photoUrl || null,
          providerId: (u.authProvider || '').toLowerCase() === 'google' ? 'google.com' : 'email',
          lastLogin: u.lastLoginAt || null,
          sections,
        };
      });
      this.users.set(mapped);
    } catch (error) {
      console.error('Failed to load users from API:', error);
    }
  }

  private async loadAccessLogs(): Promise<void> {
    try {
      const rows = await firstValueFrom(this.http.get<any[]>(`${this.adminUsersApi}/access-logs`));
      const mapped = (rows || []).map((l) => ({
        ...l,
        email: l.targetEmail || l.email || '',
        timestamp: l.createdAt || l.timestamp || null,
      }));
      this.logs.set(mapped);
    } catch (error) {
      console.error('Failed to load access logs from API:', error);
    }
  }

  readonly logActionOptions = computed(() => {
    const actions = new Set(
      this.logs()
        .map((l: any) => l.action)
        .filter(Boolean),
    );
    return ['all', ...Array.from(actions)];
  });

  readonly filteredLogs = computed(() => {
    const action = this.logActionFilter();
    if (action === 'all') return this.logs();
    return this.logs().filter((l: any) => l.action === action);
  });

  readonly stats = computed(() => {
    const list = this.users();
    return {
      total: list.length,
      admins: list.filter(u => u.isAdmin).length,
      superAdmins: list.filter(u => u.isSuperAdmin).length,
      restricted: list.filter(u => u.isRestricted).length,
    };
  });

  readonly filteredUsers = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const roleFilter = this.filterRole();

    return this.users().filter(u => {
      const matchesSearch =
        u.email?.toLowerCase().includes(query) ||
        u.displayName?.toLowerCase().includes(query);

      if (!matchesSearch) return false;

      switch (roleFilter) {
        case 'admin':
          return u.isAdmin;
        case 'super_admin':
          return u.isSuperAdmin;
        case 'restricted':
          return u.isRestricted;
        case 'allowed':
          return !u.isRestricted;
        default:
          return true;
      }
    });
  });

  isDarkTheme = false;

  toggleTheme() {
    this.isDarkTheme = !this.isDarkTheme;
  }

  async toggleAdmin(user: any) {
    try {
      const endpoint = user.isAdmin ? 'remove-admin' : 'grant-admin';
      await firstValueFrom(this.http.post(`${this.adminUsersApi}/${endpoint}`, { email: user.email }));
      await this.loadSuperAdminData();
    } catch (error) {
      console.error('Failed to toggle admin access', error);
      alert('Action failed. Please verify your Super Admin permissions.');
    }
  }

  async toggleSuperAdmin(user: any) {
    if (user.email === 'manirajmca.ac@gmail.com') {
      alert('Cannot modify default super admin role.');
      return;
    }
    try {
      const endpoint = user.isSuperAdmin ? 'remove-super-admin' : 'grant-super-admin';
      await firstValueFrom(this.http.post(`${this.adminUsersApi}/${endpoint}`, { email: user.email }));
      await this.loadSuperAdminData();
    } catch (error) {
      console.error('Failed to toggle super admin access', error);
      alert('Action failed. Please verify your Super Admin permissions.');
    }
  }

  async toggleAccess(user: any) {
    try {
      const endpoint = user.isRestricted ? 'allow' : 'restrict';
      await firstValueFrom(this.http.post(`${this.adminUsersApi}/${endpoint}`, { email: user.email }));
      await this.loadSuperAdminData();
    } catch (error) {
      console.error('Failed to toggle user restriction', error);
      alert('Action failed. Please verify your Super Admin permissions.');
    }
  }

  async toggleSectionPermission(admin: any, sectionId: string) {
    const updatedSections = {
      ...admin.sections,
      [sectionId]: admin.sections[sectionId] === false ? true : false
    };
    try {
      await firstValueFrom(
        this.http.put(`${this.adminUsersApi}/section-permissions`, {
          email: admin.email,
          sections: updatedSections,
        }),
      );
      await this.loadSuperAdminData();
    } catch (error) {
      console.error('Failed to update admin section permission', error);
      alert('Action failed. Please verify your Super Admin permissions.');
    }
  }

  async deleteUser(user: any): Promise<void> {
    if (user.email === 'manirajmca.ac@gmail.com') {
      alert('Cannot delete the default Super Admin account.');
      return;
    }
    const confirmed = window.confirm(
      `Delete user "${user.displayName || user.email}" (${user.email})? This action cannot be undone.`,
    );
    if (!confirmed) return;

    try {
      await firstValueFrom(this.http.delete(`${this.adminUsersApi}/${user.id}`));
      await this.loadSuperAdminData();
    } catch (error: any) {
      console.error('Failed to delete user:', error);
      alert(error?.error?.message || 'Failed to delete user. Please try again.');
    }
  }

  async deleteAuditLog(log: any): Promise<void> {
    const confirmed = window.confirm(
      `Delete security audit log entry (${log.action} for ${log.email})?`,
    );
    if (!confirmed) return;

    try {
      await firstValueFrom(this.http.delete(`${this.adminUsersApi}/access-logs/${log.id}`));
      this.logs.update((list) => list.filter((item) => item.id !== log.id));
    } catch (error) {
      console.error('Failed to delete audit log:', error);
      alert('Failed to delete audit log entry.');
    }
  }

  async clearAllAuditLogs(): Promise<void> {
    if (this.logs().length === 0) return;
    const confirmed = window.confirm('Clear all Security Audit Trail entries? This cannot be undone.');
    if (!confirmed) return;

    try {
      await firstValueFrom(this.http.delete(`${this.adminUsersApi}/access-logs`));
      this.logs.set([]);
    } catch (error) {
      console.error('Failed to clear audit logs:', error);
      alert('Failed to clear audit logs.');
    }
  }

  getInitial(name?: string | null, email?: string | null): string {
    const text = (name || email || 'U').trim();
    return text.charAt(0).toUpperCase();
  }

  exportUsersCsv(): void {
    const rows = [
      ['Name', 'Email', 'Provider', 'Admin', 'Super Admin', 'Restricted'],
      ...this.filteredUsers().map((u: any) => [
        u.displayName || 'No Name',
        u.email || '',
        u.providerId === 'google.com' ? 'Google' : 'Email',
        u.isAdmin ? 'Yes' : 'No',
        u.isSuperAdmin ? 'Yes' : 'No',
        u.isRestricted ? 'Restricted' : 'Active',
      ]),
    ];
    this.downloadCsv(rows, 'dysi-users-access.csv');
  }

  exportAuditLogCsv(): void {
    const rows = [
      ['Timestamp', 'Performed By', 'Action', 'Target Account'],
      ...this.filteredLogs().map((l: any) => [
        l.timestamp ? new Date(l.timestamp).toISOString() : '',
        l.performedBy || '',
        l.action || '',
        l.email || '',
      ]),
    ];
    this.downloadCsv(rows, 'dysi-security-audit-log.csv');
  }

  private downloadCsv(rows: string[][], filename: string): void {
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async signOut() {
    await this.websiteData.signOut();
    void this.router.navigate(['/']);
  }
}
