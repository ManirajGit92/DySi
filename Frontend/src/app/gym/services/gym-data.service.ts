import { Injectable, computed, inject, signal } from '@angular/core';
import { Firestore, doc, getDoc, serverTimestamp, setDoc } from '@angular/fire/firestore';

import { AuthService } from '../../core/services/auth.service';
import { WebsiteDataService } from '../../core/services/website-data.service';
import { GymMemberProfile, HealthLifestyleSnapshot } from '../models/gym-member.model';
import { GymMembershipPlan } from '../models/gym-plan.model';
import { GymWorkspaceData, createInitialGymSeedData } from './gym-mock-data';

@Injectable({ providedIn: 'root' })
export class GymDataService {
  private readonly firestore = inject(Firestore);
  private readonly authService = inject(AuthService);
  private readonly websiteData = inject(WebsiteDataService);

  private readonly state = signal<GymWorkspaceData>(createInitialGymSeedData());

  readonly isLoading = signal<boolean>(true);
  readonly isSyncing = signal<boolean>(false);
  readonly isAuthenticated = signal<boolean>(false);
  readonly currentUid = signal<string | null>(null);
  readonly dataSourceMode = signal<'firestore' | 'local-preview'>('local-preview');
  readonly selectedDate = signal<string>(new Date().toISOString().split('T')[0]);
  readonly globalSearch = signal<string>('');

  // Public computed selectors
  readonly workspace = this.state.asReadonly();
  readonly profile = computed(() => this.state().profile);
  readonly plan = computed(() => this.state().plan);
  readonly lifestyle = computed(() => this.state().lifestyle);
  readonly workoutStreakDays = computed(() => this.state().workoutStreakDays);
  readonly bestStreakDays = computed(() => this.state().bestStreakDays);

  constructor() {
    this.websiteData.user$.subscribe((user) => {
      if (user) {
        this.isAuthenticated.set(true);
        this.currentUid.set(user.uid);
        void this.loadForUser(
          user.uid,
          user.displayName || user.email?.split('@')[0] || 'Dysi Member',
          user.email || '',
          user.photoURL || null,
        );
      } else {
        this.isAuthenticated.set(false);
        this.currentUid.set(null);
        this.dataSourceMode.set('local-preview');
        this.state.set(createInitialGymSeedData());
        this.isLoading.set(false);
      }
    });
  }

  private async loadForUser(
    uid: string,
    displayName: string,
    email: string,
    photoURL: string | null,
  ): Promise<void> {
    this.isLoading.set(true);
    try {
      const ref = doc(this.firestore, 'gym_members', uid);
      const snap = await getDoc(ref);
      const seed = createInitialGymSeedData({
        uid,
        fullName: displayName,
        email,
        avatarUrl: photoURL,
      });

      if (snap.exists()) {
        const remote = snap.data() as Partial<GymWorkspaceData>;
        this.state.set({
          ...seed,
          ...remote,
          profile: {
            ...seed.profile,
            ...(remote.profile || {}),
            uid,
            fullName: remote.profile?.fullName || displayName,
            email: remote.profile?.email || email,
            avatarUrl: remote.profile?.avatarUrl ?? photoURL,
            preferences: {
              ...seed.profile.preferences,
              ...(remote.profile?.preferences || {}),
            },
          },
        });
        this.dataSourceMode.set('firestore');
      } else {
        this.state.set(seed);
        await setDoc(ref, { ...seed, updatedAt: serverTimestamp() }, { merge: true });
        this.dataSourceMode.set('firestore');
      }
    } catch (err) {
      console.warn('GymDataService: falling back to local preview state:', err);
      this.state.set(
        createInitialGymSeedData({
          uid,
          fullName: displayName,
          email,
          avatarUrl: photoURL,
        }),
      );
      this.dataSourceMode.set('local-preview');
    } finally {
      this.isLoading.set(false);
    }
  }

  async mutate(updater: (current: GymWorkspaceData) => GymWorkspaceData): Promise<void> {
    const next = updater(this.state());
    this.state.set(next);
    await this.persist(next);
  }

  private async persist(data: GymWorkspaceData): Promise<void> {
    const uid = this.currentUid();
    if (!uid) {
      return;
    }
    this.isSyncing.set(true);
    try {
      const ref = doc(this.firestore, 'gym_members', uid);
      await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
      this.dataSourceMode.set('firestore');
    } catch (err) {
      console.error('GymDataService: failed to save to Firestore:', err);
    } finally {
      this.isSyncing.set(false);
    }
  }

  async updateProfile(patch: Partial<GymMemberProfile>): Promise<void> {
    await this.mutate((curr) => ({
      ...curr,
      profile: {
        ...curr.profile,
        ...patch,
        preferences: {
          ...curr.profile.preferences,
          ...(patch.preferences || {}),
        },
      },
    }));
  }

  async updateLifestyle(patch: Partial<HealthLifestyleSnapshot>): Promise<void> {
    await this.mutate((curr) => ({
      ...curr,
      lifestyle: { ...curr.lifestyle, ...patch },
    }));
  }

  async updatePlan(patch: Partial<GymMembershipPlan>): Promise<void> {
    await this.mutate((curr) => ({
      ...curr,
      plan: { ...curr.plan, ...patch },
    }));
  }

  async uploadProgressImage(file: File): Promise<string> {
    return this.websiteData.uploadImage(file);
  }

  async logout(): Promise<void> {
    await this.authService.logout();
  }
}
