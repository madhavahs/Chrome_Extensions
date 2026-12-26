export const FREE_MONTHLY_EXPORT_LIMIT = 5;
export const DODO_API_BASE = 'https://live.dodopayments.com';
export const REVALIDATE_INTERVAL_MS = 24 * 60 * 60 * 1000;

export const DODO_CHECKOUT_URLS = {
  monthly: 'https://madhavahs.github.io/Chrome_Extensions/website/#extensions',
  yearly: 'https://madhavahs.github.io/Chrome_Extensions/website/#extensions',
};

export interface LicenseState {
  isPro: boolean;
  licenseKey?: string;
  instanceId?: string;
  verifiedAt?: string;
  exportsUsedThisMonth: number;
  monthKey: string; // YYYY-MM
}

export function getMonthKey(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function createDefaultLicenseState(date = new Date()): LicenseState {
  return {
    isPro: false,
    exportsUsedThisMonth: 0,
    monthKey: getMonthKey(date),
  };
}

/**
 * Normalizes monthly export usage when the calendar month rolls over.
 */
export function normalizeLicenseMonth(state: LicenseState, date = new Date()): LicenseState {
  const currentMonth = getMonthKey(date);
  if (state.monthKey === currentMonth) return state;
  return {
    ...state,
    exportsUsedThisMonth: 0,
    monthKey: currentMonth,
  };
}

export function canExportChat(state: LicenseState, date = new Date()): boolean {
  const normalized = normalizeLicenseMonth(state, date);
  if (normalized.isPro) return true;
  return normalized.exportsUsedThisMonth < FREE_MONTHLY_EXPORT_LIMIT;
}

export function getRemainingFreeExports(state: LicenseState, date = new Date()): number {
  const normalized = normalizeLicenseMonth(state, date);
  if (normalized.isPro) return Infinity;
  return Math.max(0, FREE_MONTHLY_EXPORT_LIMIT - normalized.exportsUsedThisMonth);
}

export function recordExport(state: LicenseState, date = new Date()): LicenseState {
  const normalized = normalizeLicenseMonth(state, date);
  if (normalized.isPro) return normalized;
  return {
    ...normalized,
    exportsUsedThisMonth: normalized.exportsUsedThisMonth + 1,
  };
}

export function canUseCustomRules(state: LicenseState): boolean {
  return state.isPro;
}

export function isLocalTestKey(key: string): boolean {
  return /^PV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(key.trim());
}

/**
 * Validates local test keys (PV-XXXX-XXXX-XXXX) or Dodo Payments license keys.
 */
export function validateLicenseFormat(key: string): boolean {
  const trimmed = key.trim();
  return isLocalTestKey(trimmed) || trimmed.length >= 12;
}

export interface ActivationResult {
  ok: boolean;
  instanceId?: string;
  error?: string;
}

/**
 * Activates a customer license key via Dodo Payments' public /licenses/activate endpoint.
 * Local PV-* keys activate offline for testing.
 */
export async function activateLicenseKey(key: string): Promise<ActivationResult> {
  const trimmed = key.trim();
  if (!validateLicenseFormat(trimmed)) {
    return { ok: false, error: 'Invalid license key format.' };
  }

  if (isLocalTestKey(trimmed)) {
    return { ok: true, instanceId: 'local-test' };
  }

  try {
    const res = await fetch(`${DODO_API_BASE}/licenses/activate`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        license_key: trimmed,
        name: 'MaskTab Chrome Extension',
      }),
    });

    const data = (await res.json()) as {
      id?: string;
      message?: string;
      error?: string;
    };

    if (res.ok) {
      return { ok: true, instanceId: data.id };
    }
    return { ok: false, error: data.message || data.error || 'License key could not be activated.' };
  } catch {
    return { ok: false, error: 'Network error verifying license key. Check your connection.' };
  }
}

/**
 * Re-validates active Monthly/Yearly subscriptions every 24h via Dodo's /licenses/validate endpoint.
 * Automatically downgrades if a subscription was canceled or expired; keeps Pro intact if offline.
 */
export async function revalidateLicenseIfNeeded(
  state: LicenseState,
  nowMs = Date.now()
): Promise<LicenseState> {
  if (!state.isPro || !state.licenseKey || isLocalTestKey(state.licenseKey)) {
    return state;
  }

  const lastVerifiedMs = state.verifiedAt ? Date.parse(state.verifiedAt) : 0;
  if (lastVerifiedMs && nowMs - lastVerifiedMs < REVALIDATE_INTERVAL_MS) {
    return state;
  }

  try {
    const res = await fetch(`${DODO_API_BASE}/licenses/validate`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ license_key: state.licenseKey }),
    });

    if (!res.ok) {
      return state;
    }

    const data = (await res.json()) as { valid?: boolean };
    if (data.valid === false) {
      return {
        ...state,
        isPro: false,
        verifiedAt: new Date(nowMs).toISOString(),
      };
    }

    return {
      ...state,
      verifiedAt: new Date(nowMs).toISOString(),
    };
  } catch {
    return state;
  }
}
