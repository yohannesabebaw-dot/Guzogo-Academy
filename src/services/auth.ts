import {
  AuthSession,
  OtpRequestResult,
  OtpVerifyResult,
} from '../types/lms';
import { normalizeEmail, validateEmail } from '../utils/emailValidation';
import { storageService } from './storage';

const SESSION_STORAGE_KEY = 'guzogo_academy:session';

function readExpectedOtpCode(): string {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    const raw = (env?.VITE_OTP_CODE || '').trim();
    return raw || '123456';
  } catch {
    return '123456';
  }
}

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
      if (user && user.status !== 'Active') {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        return null;
      }

      if (!user) {
        return {
          ...parsed,
          email: normalizeEmail(parsed.email),
        };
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

    // Query live Supabase directory so newly added or deleted users sync immediately across devices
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
    const expectedCode = readExpectedOtpCode();
    if (!/^\d{6}$/.test(cleanCode) || cleanCode !== expectedCode) {
      return {
        ok: false,
        message: 'Invalid OTP code. Please check your code and try again.',
      };
    }

    // Re-verify against live Supabase directory before granting a session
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
