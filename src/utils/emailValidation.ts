export interface EmailValidationResult {
  valid: boolean;
  sanitized: string;
  normalized: string;
  error?: string;
  hint?: string;
}

const INVISIBLE_CHARS_RE = /[\u200B-\u200D\uFEFF\u00AD\u2060\r\n\t]/g;

const DOMAIN_TYPO_MAP: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gimail.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yhoo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'hotmal.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotmil.com': 'hotmail.com',
  'guzog.com': 'guzogo.com',
  'guzogo.con': 'guzogo.com',
};

/**
 * Removes zero-width characters, tabs, newlines, and leading/trailing spaces.
 */
export function sanitizeEmailInput(raw: string): string {
  return String(raw || '')
    .replace(INVISIBLE_CHARS_RE, '')
    .trim();
}

/**
 * Canonical normalized email key (sanitized + lowercase).
 */
export function normalizeEmail(raw: string): string {
  return sanitizeEmailInput(raw).toLowerCase();
}

/**
 * Derives a clean default display name from an email when none is supplied.
 */
export function deriveDisplayNameFromEmail(email: string): string {
  const local = normalizeEmail(email).split('@')[0] || 'Specialist';
  const cleaned = local
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'Specialist';
  return cleaned
    .split(' ')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

/**
 * Validates and normalizes email addresses across login, user creation, edits, and lookups.
 */
export function validateEmail(
  raw: string,
  existingUsers?: Array<{ email: string }>
): EmailValidationResult {
  const sanitized = sanitizeEmailInput(raw);
  const normalized = sanitized.toLowerCase();

  if (!sanitized) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: 'Please enter an email address.',
    };
  }

  if (/\s/.test(sanitized)) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: 'Email addresses cannot contain spaces.',
    };
  }

  const atParts = sanitized.split('@');
  if (atParts.length === 1) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: "Please include an '@' symbol in the email address.",
    };
  }

  if (atParts.length > 2) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: "Email addresses can only contain one '@' symbol.",
    };
  }

  const [localPart, domainPart] = atParts;

  if (!localPart) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: "Please enter the username part before '@'.",
    };
  }

  if (localPart.startsWith('.') || localPart.endsWith('.')) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: "The username before '@' cannot start or end with a dot.",
    };
  }

  if (localPart.includes('..')) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: "Email addresses cannot contain consecutive dots ('..').",
    };
  }

  if (!/^[A-Za-z0-9._+-]+$/.test(localPart)) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: 'Username contains unsupported characters. Use letters, numbers, dots, +, -, or _.',
    };
  }

  if (!domainPart || !domainPart.includes('.')) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: "Please enter a valid domain name after '@' (e.g., gmail.com).",
    };
  }

  if (domainPart.startsWith('.') || domainPart.endsWith('.')) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: 'Domain name cannot start or end with a dot.',
    };
  }

  if (domainPart.includes('..')) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: "Domain name cannot contain consecutive dots ('..').",
    };
  }

  const domainLabels = domainPart.split('.');
  for (const label of domainLabels) {
    if (
      !label ||
      label.startsWith('-') ||
      label.endsWith('-') ||
      !/^[A-Za-z0-9-]+$/.test(label)
    ) {
      return {
        valid: false,
        sanitized,
        normalized,
        error: 'Enter a valid domain name without leading/trailing hyphens or invalid symbols.',
      };
    }
  }

  const tld = domainLabels[domainLabels.length - 1];
  if (!/^[A-Za-z]{2,}$/.test(tld)) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: 'Domain extension must be at least 2 letters (e.g., .com, .org, .et).',
    };
  }

  if (
    existingUsers &&
    existingUsers.some((u) => normalizeEmail(u.email) === normalized)
  ) {
    return {
      valid: false,
      sanitized,
      normalized,
      error: 'This email is already registered.',
    };
  }

  const lowerDomain = domainPart.toLowerCase();
  const suggestedDomain = DOMAIN_TYPO_MAP[lowerDomain];
  const hint = suggestedDomain
    ? `Did you mean @${suggestedDomain}?`
    : undefined;

  return {
    valid: true,
    sanitized,
    normalized,
    hint,
  };
}
