export const FREE_MONTHLY_EXPORT_LIMIT = 5;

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

/**
 * Validates local test keys (PV-XXXX-XXXX-XXXX) or standard LemonSqueezy UUID license keys.
 */
export function validateLicenseFormat(key: string): boolean {
  const trimmed = key.trim();
  const isLocalTestKey = /^PV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(trimmed);
  const isUuidKey = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed);
  return isLocalTestKey || isUuidKey || trimmed.length >= 16;
}

export interface ActivationResult {
  ok: boolean;
  instanceId?: string;
  error?: string;
}

/**
 * Activates a customer license key against LemonSqueezy's public License API
 * (no custom backend server required). Local PV-* keys activate offline for testing.
 */
export async function activateLicenseKey(key: string): Promise<ActivationResult> {
  const trimmed = key.trim();
  if (!validateLicenseFormat(trimmed)) {
    return { ok: false, error: 'Invalid license key format.' };
  }

  if (/^PV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(trimmed)) {
    return { ok: true, instanceId: 'local-test' };
  }

  try {
    const res = await fetch('https://api.lemonsqueezy.com/v1/licenses/activate', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        license_key: trimmed,
        instance_name: 'MaskTab Chrome Extension',
      }),
    });

    const data = (await res.json()) as {
      activated?: boolean;
      error?: string;
      instance?: { id?: string };
    };

    if (res.ok && data.activated) {
      return { ok: true, instanceId: data.instance?.id };
    }
    return { ok: false, error: data.error || 'License key could not be activated.' };
  } catch {
    return { ok: false, error: 'Network error verifying license key. Check your connection.' };
  }
}
