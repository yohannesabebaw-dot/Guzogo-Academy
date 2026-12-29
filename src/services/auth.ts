import {
  AuthSession,
  OtpRequestResult,
  OtpVerifyResult,
} from '../types/lms';
import { validateEmail } from '../utils/emailValidation';
import { normalizeEmail, storageService } from './storage';

const SESSION_STORAGE_KEY = 'guzogo_academy:session';

const readEnvFlag = (): boolean => {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    return env?.VITE_DEMO_OTP_BYPASS !== 'false';
  } catch {
    return true;
  }
};

/**
 * Single configurable OTP bypass toggle:
 * - True (MVP default): accepts any 6-digit numeric code (/^\d{6}$/).
 * - False (VITE_DEMO_OTP_BYPASS='false'): routes verification through real backend OTP adapter.
 */
export const DEMO_ACCEPT_ANY_6_DIGIT_OTP: boolean = readEnvFlag();

export interface OtpAuthAdapter {
  getSession(): AuthSession | null;
  verifySessionRemote(): Promise<AuthSession | null>;
  requestOtp(emailInput: string): Promise<OtpRequestResult>;
  verifyOtp(emailInput: string, codeInput: string): Promise<OtpVerifyResult>;
  signOut(): void;
}

export const authService: OtpAuthAdapter = {
  getSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthSession;
      if (!parsed?.email) return null;

      const user = storageService.findUserByEmail(parsed.email);
      if (!user || user.status !== 'Active') {
        // When Supabase remote mode is active, verifySessionRemote() resolves against DB cleanly;
        // if offline/local-only or explicitly marked Inactive, enforce local check immediately.
        if (user && user.status !== 'Active') {
          localStorage.removeItem(SESSION_STORAGE_KEY);
          return null;
        }
        return parsed;
      }

      return {
        email: normalizeEmail(user.email),
        role: user.role,
        displayName: user.fullName,
        cohort: user.cohortNote || 'Solget Travel PLC',
        signedInAt: parsed.signedInAt,
      };
    } catch {
      return null;
    }
  },

  async verifySessionRemote(): Promise<AuthSession | null> {
    const current = this.getSession();
    if (!current) return null;

    const lookup = await storageService.findUserByEmailRemote(current.email);
    if (!lookup.ok) {
      // Transient network failure: preserve current session without silently logging user out
      return current;
    }

    if (!lookup.user || lookup.user.status !== 'Active') {
      this.signOut();
      return null;
    }

    const updated: AuthSession = {
      email: normalizeEmail(lookup.user.email),
      role: lookup.user.role,
      displayName: lookup.user.fullName,
      cohort: lookup.user.cohortNote || 'Solget Travel PLC',
      signedInAt: current.signedInAt,
    };

    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage error
    }
    return updated;
  },

  async requestOtp(emailInput: string): Promise<OtpRequestResult> {
    const check = validateEmail(emailInput);
    if (!check.valid) {
      return {
        ok: false,
        message: check.error || 'Please enter a valid email address.',
      };
    }

    // Always query the live shared directory (Supabase when active) so trainer additions on
    // any device work immediately across all browsers/devices.
    const lookup = await storageService.findUserByEmailRemote(check.normalized);
    if (!lookup.ok) {
      return {
        ok: false,
        message: `Unable to reach the GuzoGo user directory (${lookup.message}). Please try again.`,
      };
    }

    const user = lookup.user;
    if (!user || user.status !== 'Active') {
      return {
        ok: false,
        message:
          'This email is not registered or has been deactivated. Contact your GuzoGo Academy trainer to grant access.',
      };
    }

    if (!DEMO_ACCEPT_ANY_6_DIGIT_OTP) {
      // Production hook: replace this branch with Supabase Auth signInWithOtp / POST /api/auth/request-otp
      return {
        ok: false,
        message:
          'Production email OTP server is not yet connected. Configure backend OTP verification or set VITE_DEMO_OTP_BYPASS=true for MVP testing.',
      };
    }

    return {
      ok: true,
      email: normalizeEmail(user.email),
      detectedRole: user.role,
      fullName: user.fullName,
    };
  },

  async verifyOtp(emailInput: string, codeInput: string): Promise<OtpVerifyResult> {
    const check = validateEmail(emailInput);
    if (!check.valid) {
      return {
        ok: false,
        message: check.error || 'Please enter a valid email address.',
      };
    }

    const cleanCode = codeInput.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return {
        ok: false,
        message: 'Please enter a valid 6-digit numeric code.',
      };
    }

    // Always re-verify against the live shared directory on OTP verify
    const lookup = await storageService.findUserByEmailRemote(check.normalized);
    if (!lookup.ok) {
      return {
        ok: false,
        message: `Unable to verify account right now (${lookup.message}). Please try again.`,
      };
    }

    const user = lookup.user;
    if (!user || user.status !== 'Active') {
      return {
        ok: false,
        message:
          'This email is not registered or has been deactivated. Contact your GuzoGo Academy trainer to grant access.',
      };
    }

    if (!DEMO_ACCEPT_ANY_6_DIGIT_OTP) {
      // Production hook: call supabase.auth.verifyOtp / POST /api/auth/verify-otp here
      return {
        ok: false,
        message: 'Real OTP backend verification is disabled in offline MVP bundle.',
      };
    }

    const nowIso = new Date().toISOString();
    storageService.updateUser(user.email, { lastActiveAt: nowIso });

    const session: AuthSession = {
      email: normalizeEmail(user.email),
      role: user.role,
      displayName: user.fullName,
      cohort: user.cohortNote || 'Solget Travel PLC',
      signedInAt: nowIso,
    };

    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage error
    }

    return { ok: true, session };
  },

  signOut(): void {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore
    }
  },
};
