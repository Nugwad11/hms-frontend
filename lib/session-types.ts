/**
 * Frontend mirror of the auth module's response shapes.
 *
 * Kept here rather than imported from the backend so the two repositories stay
 * independent. The source of truth is
 * `hms-backend/src/modules/auth/schemas.ts` (`SessionUser`, `SessionProfile`,
 * `IssuedSession`); when that drifts, this file is corrected to match.
 */

/** The signed-in user, as `GET /auth/me` and login return it. */
export interface SessionUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  title: string | null;
  speciality: string | null;
  status: string;
  mustChangePassword: boolean;
  mfaEnabled: boolean;
}

/** One facility the user can work at. */
export interface FacilityMembership {
  facilityId: string;
  facilityName: string;
  facilitySlug: string;
  isDefault: boolean;
}

/** The facility the current session is scoped to. */
export interface SessionFacility {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  currency: string;
}

/** The full profile for the active session — `SessionProfile` on the backend. */
export interface SessionProfile {
  user: SessionUser;
  facility: SessionFacility;
  roles: string[];
  permissions: string[];
  memberships: FacilityMembership[];
  session: {
    id: string;
    issuedAt: string;
    expiresAt: string;
    absoluteExpiresAt: string;
  };
}

/** What `POST /auth/login` and `POST /auth/refresh` return in `data`. */
export interface IssuedSession {
  accessToken: string;
  expiresIn: number;
  tokenType: "Bearer";
  refreshToken: string;
  mustChangePassword: boolean;
  mfaRequired: boolean;
  profile: SessionProfile;
}
