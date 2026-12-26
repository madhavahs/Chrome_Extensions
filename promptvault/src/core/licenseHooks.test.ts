import { describe, expect, it } from 'vitest';
import {
  canExportChat,
  createDefaultLicenseState,
  FREE_MONTHLY_EXPORT_LIMIT,
  getRemainingFreeExports,
  recordExport,
  validateLicenseFormat,
} from './licenseHooks';

describe('licenseHooks', () => {
  it('enforces monthly free export limit and resets on new month', () => {
    const jan = new Date('2026-01-15T00:00:00Z');
    const feb = new Date('2026-02-01T00:00:00Z');

    let state = createDefaultLicenseState(jan);
    for (let i = 0; i < FREE_MONTHLY_EXPORT_LIMIT; i++) {
      expect(canExportChat(state, jan)).toBe(true);
      state = recordExport(state, jan);
    }

    expect(canExportChat(state, jan)).toBe(false);
    expect(getRemainingFreeExports(state, jan)).toBe(0);

    // Month rollover resets quota
    expect(canExportChat(state, feb)).toBe(true);
    expect(getRemainingFreeExports(state, feb)).toBe(FREE_MONTHLY_EXPORT_LIMIT);
  });

  it('validates v1.1 license key format', () => {
    expect(validateLicenseFormat('PV-AB12-CD34-EF56')).toBe(true);
    expect(validateLicenseFormat('invalid-key')).toBe(false);
  });
});
