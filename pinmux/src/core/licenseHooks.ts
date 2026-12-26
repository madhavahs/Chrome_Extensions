export interface LicenseState {
  isPro: boolean;
  licenseKey?: string;
  instanceId?: string;
  verifiedAt?: string;
}

export function createDefaultLicenseState(): LicenseState {
  return { isPro: false };
}

export function validateLicenseFormat(key: string): boolean {
  const trimmed = key.trim();
  const isLocalTestKey = /^PM-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(trimmed);
  const isUuidKey = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed);
  return isLocalTestKey || isUuidKey || trimmed.length >= 16;
}

export interface ActivationResult {
  ok: boolean;
  instanceId?: string;
  error?: string;
}

/**
 * Verifies a customer license key via LemonSqueezy's public License API.
 * PM-XXXX-XXXX-XXXX keys activate offline for local testing.
 */
export async function activateLicenseKey(key: string): Promise<ActivationResult> {
  const trimmed = key.trim();
  if (!validateLicenseFormat(trimmed)) {
    return { ok: false, error: 'Invalid license key format.' };
  }

  if (/^PM-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(trimmed)) {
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
        instance_name: 'PinMux Chrome Extension',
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
    return { ok: false, error: 'Network error verifying license key.' };
  }
}
