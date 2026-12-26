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
}

export function createDefaultLicenseState(): LicenseState {
  return { isPro: false };
}

export function isLocalTestKey(key: string): boolean {
  return /^PM-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(key.trim());
}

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
 * Verifies a customer license key via Dodo Payments' public /licenses/activate endpoint.
 * PM-XXXX-XXXX-XXXX keys activate offline for local testing.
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
        name: 'PinMux Chrome Extension',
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
    return { ok: false, error: 'Network error verifying license key.' };
  }
}

/**
 * Re-validates active Monthly/Yearly subscriptions every 24h via Dodo's /licenses/validate endpoint.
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

    if (!res.ok) return state;

    const data = (await res.json()) as { valid?: boolean };
    if (data.valid === false) {
      return { ...state, isPro: false, verifiedAt: new Date(nowMs).toISOString() };
    }
    return { ...state, verifiedAt: new Date(nowMs).toISOString() };
  } catch {
    return state;
  }
}
