export interface AuthUser {
  id: number;
  /** Compatibility alias: legacy Firebase UID if present, otherwise stringified SQL user ID. */
  uid: string;
  googleSubjectId?: string | null;
  firebaseUid?: string | null;
  email: string;
  emailVerified: boolean;
  displayName: string;
  phone?: string | null;
  photoUrl?: string | null;
  /** Compatibility alias matching existing templates reading user.photoURL */
  photoURL?: string | null;
  contactAddress?: string | null;
  authProvider: string;
  status: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isRestricted: boolean;
  sectionPermissionsJson?: string | null;
  profileDataJson?: string | null;
  lastLoginAt?: string | null;
  /** Compatibility alias for components checking providerData */
  providerData?: Array<{ providerId: string }>;
}

export interface AuthSessionResponse {
  accessToken: string;
  expiresAt: string;
  refreshToken: string;
  user: Omit<AuthUser, 'uid' | 'photoURL' | 'providerData'>;
}

export function normalizeAuthUser(
  raw: Omit<AuthUser, 'uid' | 'photoURL' | 'providerData'>,
): AuthUser {
  return {
    ...raw,
    uid: raw.firebaseUid || String(raw.id),
    photoURL: raw.photoUrl ?? null,
    providerData: [{ providerId: raw.authProvider === 'google' ? 'google.com' : raw.authProvider }],
  };
}
