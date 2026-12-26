import { BUILTIN_DETECTORS, CustomSecretRule, ReplacementEntry } from './secretScanner';
import { createDefaultLicenseState, LicenseState } from './licenseHooks';

export interface VaultEntry {
  id: string;
  title: string;
  platform: string;
  url: string;
  markdown: string;
  createdAt: string;
}

export interface PromptVaultSettings {
  enabledDetectorIds: string[];
  customRules: CustomSecretRule[];
}

export interface StorageSchema {
  pv_settings: PromptVaultSettings;
  pv_replacements: ReplacementEntry[];
  pv_license: LicenseState;
  pv_vault: VaultEntry[];
}

export const DEFAULT_SETTINGS: PromptVaultSettings = {
  enabledDetectorIds: BUILTIN_DETECTORS.filter((d) => d.defaultEnabled).map((d) => d.id),
  customRules: [],
};

export async function getSettings(): Promise<PromptVaultSettings> {
  const res = await chrome.storage.local.get('pv_settings');
  return (res.pv_settings as PromptVaultSettings | undefined) ?? DEFAULT_SETTINGS;
}

export async function saveSettings(settings: PromptVaultSettings): Promise<void> {
  await chrome.storage.local.set({ pv_settings: settings });
}

export async function getReplacements(): Promise<ReplacementEntry[]> {
  const res = await chrome.storage.local.get('pv_replacements');
  return (res.pv_replacements as ReplacementEntry[] | undefined) ?? [];
}

export async function appendReplacements(entries: ReplacementEntry[]): Promise<void> {
  if (entries.length === 0) return;
  const existing = await getReplacements();
  const merged = [...entries, ...existing].slice(0, 100);
  await chrome.storage.local.set({ pv_replacements: merged });
}

export async function clearReplacements(): Promise<void> {
  await chrome.storage.local.set({ pv_replacements: [] });
}

export async function getLicenseState(): Promise<LicenseState> {
  const res = await chrome.storage.local.get('pv_license');
  return (res.pv_license as LicenseState | undefined) ?? createDefaultLicenseState();
}

export async function saveLicenseState(state: LicenseState): Promise<void> {
  await chrome.storage.local.set({ pv_license: state });
}

export async function getVaultEntries(): Promise<VaultEntry[]> {
  const res = await chrome.storage.local.get('pv_vault');
  return (res.pv_vault as VaultEntry[] | undefined) ?? [];
}

export async function addVaultEntry(entry: VaultEntry): Promise<void> {
  const existing = await getVaultEntries();
  const updated = [entry, ...existing].slice(0, 50);
  await chrome.storage.local.set({ pv_vault: updated });
}

export async function deleteVaultEntry(id: string): Promise<void> {
  const existing = await getVaultEntries();
  await chrome.storage.local.set({ pv_vault: existing.filter((e) => e.id !== id) });
}
