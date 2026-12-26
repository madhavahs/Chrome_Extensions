import { useEffect, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  buildContinuationPrompt,
  ChatTurn,
  exportChatToMarkdown,
} from '../core/chatExporter';
import {
  activateLicenseKey,
  canExportChat,
  canUseCustomRules,
  DODO_CHECKOUT_URLS,
  FREE_MONTHLY_EXPORT_LIMIT,
  getRemainingFreeExports,
  LicenseState,
  recordExport,
  revalidateLicenseIfNeeded,
} from '../core/licenseHooks';
import {
  BUILTIN_DETECTORS,
  CustomSecretRule,
  ReplacementEntry,
} from '../core/secretScanner';
import {
  addVaultEntry,
  clearReplacements,
  DEFAULT_SETTINGS,
  deleteVaultEntry,
  getLicenseState,
  getReplacements,
  getSettings,
  getVaultEntries,
  PromptVaultSettings,
  saveLicenseState,
  saveSettings,
  VaultEntry,
} from '../core/storage';

type TabId = 'shield' | 'reset' | 'vault';

interface ExtractResponse {
  ok: boolean;
  platform: string;
  freshChatUrl: string;
  title: string;
  url: string;
  turns: ChatTurn[];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('shield');
  const [settings, setSettings] = useState<PromptVaultSettings>(DEFAULT_SETTINGS);
  const [replacements, setReplacements] = useState<ReplacementEntry[]>([]);
  const [license, setLicense] = useState<LicenseState | null>(null);
  const [vault, setVault] = useState<VaultEntry[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Custom rule & license inputs
  const [newRuleLabel, setNewRuleLabel] = useState('');
  const [newRulePattern, setNewRulePattern] = useState('');
  const [licenseInput, setLicenseInput] = useState('');

  async function loadAll(): Promise<void> {
    const [s, r, l, v] = await Promise.all([
      getSettings(),
      getReplacements(),
      getLicenseState(),
      getVaultEntries(),
    ]);
    setSettings(s);
    setReplacements(r);
    const validatedLicense = await revalidateLicenseIfNeeded(l);
    if (validatedLicense !== l) {
      await saveLicenseState(validatedLicense);
    }
    setLicense(validatedLicense);
    setVault(v);
  }

  useEffect(() => {
    void loadAll();
    const listener = () => {
      void loadAll();
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  async function toggleDetector(id: string): Promise<void> {
    const exists = settings.enabledDetectorIds.includes(id);
    const updated: PromptVaultSettings = {
      ...settings,
      enabledDetectorIds: exists
        ? settings.enabledDetectorIds.filter((d) => d !== id)
        : [...settings.enabledDetectorIds, id],
    };
    setSettings(updated);
    await saveSettings(updated);
  }

  async function handleAddCustomRule(): Promise<void> {
    if (!license || !canUseCustomRules(license)) return;
    if (!newRuleLabel.trim() || !newRulePattern.trim()) return;

    const rule: CustomSecretRule = {
      id: `custom_${Date.now()}`,
      label: newRuleLabel.trim(),
      pattern: newRulePattern.trim(),
      enabled: true,
    };
    const updated: PromptVaultSettings = {
      ...settings,
      customRules: [...settings.customRules, rule],
    };
    setSettings(updated);
    await saveSettings(updated);
    setNewRuleLabel('');
    setNewRulePattern('');
  }

  async function handleRemoveCustomRule(id: string): Promise<void> {
    const updated: PromptVaultSettings = {
      ...settings,
      customRules: settings.customRules.filter((r) => r.id !== id),
    };
    setSettings(updated);
    await saveSettings(updated);
  }

  async function handleActivateLicense(): Promise<void> {
    if (!license) return;
    setStatusMsg('Verifying license key...');
    const result = await activateLicenseKey(licenseInput);
    if (!result.ok) {
      setStatusMsg(result.error || 'Invalid license key.');
      return;
    }
    const updated: LicenseState = {
      ...license,
      isPro: true,
      licenseKey: licenseInput.trim(),
      instanceId: result.instanceId,
      verifiedAt: new Date().toISOString(),
    };
    setLicense(updated);
    await saveLicenseState(updated);
    setLicenseInput('');
    setStatusMsg('Pro unlocked! Unlimited exports & custom rules enabled.');
  }

  function downloadMarkdownFile(filename: string, content: string): void {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSaveAndReset(openFreshTab: boolean): Promise<void> {
    if (!license) return;
    if (!canExportChat(license)) {
      setStatusMsg(`Free limit reached (${FREE_MONTHLY_EXPORT_LIMIT}/mo). Upgrade to Pro for unlimited exports.`);
      return;
    }

    setStatusMsg('Extracting conversation...');
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      setStatusMsg('No active tab found.');
      return;
    }

    try {
      const response = (await chrome.tabs.sendMessage(tab.id, {
        type: 'PV_EXTRACT_CHAT',
      })) as ExtractResponse | undefined;

      if (!response?.ok || response.turns.length === 0) {
        setStatusMsg('No chat messages detected on this page. Open a ChatGPT, Claude, Gemini, Perplexity, or DeepSeek thread.');
        return;
      }

      const md = exportChatToMarkdown(response.turns, {
        title: response.title,
        platform: response.platform,
        url: response.url,
      });

      const entry: VaultEntry = {
        id: `vault_${Date.now()}`,
        title: response.title,
        platform: response.platform,
        url: response.url,
        markdown: md,
        createdAt: new Date().toISOString(),
      };
      await addVaultEntry(entry);

      const nextLicense = recordExport(license);
      setLicense(nextLicense);
      await saveLicenseState(nextLicense);

      const safeTitle = response.title.replace(/[^a-z0-9-_]+/gi, '_').slice(0, 40) || 'chat';
      downloadMarkdownFile(`${safeTitle}.md`, md);

      const continuation = buildContinuationPrompt(response.turns);
      await navigator.clipboard.writeText(continuation);

      if (openFreshTab) {
        await chrome.tabs.create({ url: response.freshChatUrl });
        setStatusMsg('Saved Markdown, copied continuation prompt, and opened a fresh tab!');
      } else {
        setStatusMsg('Saved Markdown to Vault & copied continuation prompt.');
      }
      await loadAll();
    } catch {
      setStatusMsg('Could not reach page script. Refresh the AI chat tab and try again.');
    }
  }

  async function handleCopy(text: string, id: string): Promise<void> {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  const remaining = license ? getRemainingFreeExports(license) : FREE_MONTHLY_EXPORT_LIMIT;
  const filteredVault = vault.filter(
    (v) =>
      v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.platform.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-emerald-400" />
          <span className="font-semibold tracking-tight">MaskTab</span>
          <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            Local
          </span>
        </div>
        <span className="text-xs text-slate-400">
          {license?.isPro ? 'Pro' : 'Free'}
        </span>
      </header>

      {/* Nav Tabs */}
      <nav className="grid grid-cols-3 border-b border-slate-800 text-xs font-medium">
        <button
          onClick={() => setActiveTab('shield')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'shield'
              ? 'border-emerald-400 text-emerald-300 bg-slate-900/60'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Shield className="w-3.5 h-3.5" /> Shield
        </button>
        <button
          onClick={() => setActiveTab('reset')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'reset'
              ? 'border-emerald-400 text-emerald-300 bg-slate-900/60'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" /> Save &amp; Reset
        </button>
        <button
          onClick={() => setActiveTab('vault')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'vault'
              ? 'border-emerald-400 text-emerald-300 bg-slate-900/60'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Archive className="w-3.5 h-3.5" /> Vault ({vault.length})
        </button>
      </nav>

      {/* Status Toast */}
      {statusMsg && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200">
          {statusMsg}
        </div>
      )}

      {/* Body */}
      <main className="flex-1 p-4 space-y-5 overflow-y-auto">
        {activeTab === 'shield' && (
          <>
            {/* Masked Session Map */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Masked Secrets ({replacements.length})
                </h2>
                {replacements.length > 0 && (
                  <button
                    onClick={() => void clearReplacements()}
                    className="text-xs text-slate-400 hover:text-rose-400"
                  >
                    Clear
                  </button>
                )}
              </div>
              {replacements.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-900/50 border border-slate-800 rounded-lg p-3">
                  No secrets masked yet. Paste an API key or .env snippet in ChatGPT, Claude, Gemini, Perplexity, or DeepSeek to test.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {replacements.map((r, idx) => (
                    <div
                      key={`${r.placeholder}_${idx}`}
                      className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-2 text-xs"
                    >
                      <div className="truncate pr-2">
                        <div className="font-mono text-emerald-300">{r.placeholder}</div>
                        <div className="text-[11px] text-slate-400">{r.label}</div>
                      </div>
                      <button
                        onClick={() => void handleCopy(r.original, `${r.placeholder}_${idx}`)}
                        className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                        title="Copy original secret"
                      >
                        {copiedId === `${r.placeholder}_${idx}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Built-in Detectors */}
            <section className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Built-In Detectors
              </h2>
              <div className="space-y-1.5">
                {BUILTIN_DETECTORS.map((d) => {
                  const enabled = settings.enabledDetectorIds.includes(d.id);
                  return (
                    <label
                      key={d.id}
                      className="flex items-center justify-between bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-2 text-xs cursor-pointer hover:border-slate-700"
                    >
                      <span>{d.label}</span>
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() => void toggleDetector(d.id)}
                        className="accent-emerald-500 w-4 h-4"
                      />
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Custom Regex Rules (Pro) */}
            <section className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  Custom Regex Rules
                  {!license?.isPro && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      PRO
                    </span>
                  )}
                </h2>
              </div>

              {license && canUseCustomRules(license) ? (
                <div className="space-y-2">
                  <div className="flex gap-1.5">
                    <input
                      value={newRuleLabel}
                      onChange={(e) => setNewRuleLabel(e.target.value)}
                      placeholder="Label"
                      className="w-1/3 bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs"
                    />
                    <input
                      value={newRulePattern}
                      onChange={(e) => setNewRulePattern(e.target.value)}
                      placeholder="Regex (e.g. ACME-\d+)"
                      className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-xs font-mono"
                    />
                    <button
                      onClick={() => void handleAddCustomRule()}
                      className="px-2.5 py-1.5 rounded bg-emerald-500 text-slate-950 font-semibold text-xs flex items-center"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {settings.customRules.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs"
                    >
                      <span className="truncate">
                        <strong>{r.label}:</strong> <code>{r.pattern}</code>
                      </span>
                      <button
                        onClick={() => void handleRemoveCustomRule(r.id)}
                        className="text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 space-y-2.5">
                  <p className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    Unlock Pro for custom regex rules &amp; unlimited exports.
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <a
                      href={DODO_CHECKOUT_URLS.monthly}
                      target="_blank"
                      rel="noreferrer"
                      className="text-center py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium"
                    >
                      Monthly • $1.99/mo
                    </a>
                    <a
                      href={DODO_CHECKOUT_URLS.yearly}
                      target="_blank"
                      rel="noreferrer"
                      className="text-center py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[11px] font-semibold"
                    >
                      Yearly • $9.99/yr
                    </a>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      value={licenseInput}
                      onChange={(e) => setLicenseInput(e.target.value)}
                      placeholder="Paste Dodo license key..."
                      className="flex-1 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs font-mono"
                    />
                    <button
                      onClick={() => void handleActivateLicense()}
                      className="px-2.5 py-1.5 rounded bg-amber-500 text-slate-950 font-semibold text-xs flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3" /> Unlock
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'reset' && (
          <section className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
              <h2 className="text-sm font-semibold">Escape 3GB+ AI Tab Bloat</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Extracts the current AI thread into clean Markdown, saves it to your local Vault, copies a compact continuation prompt to your clipboard, and opens a fresh tab.
              </p>
              <div className="text-xs text-slate-300 pt-1">
                Monthly Quota:{' '}
                <strong className="text-emerald-400">
                  {remaining === Infinity
                    ? 'Unlimited (Pro)'
                    : `${remaining} of ${FREE_MONTHLY_EXPORT_LIMIT} free left`}
                </strong>
              </div>
            </div>

            <button
              onClick={() => void handleSaveAndReset(true)}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 transition"
            >
              <RefreshCw className="w-4 h-4" />
              Save Markdown &amp; Open Fresh Chat
            </button>

            <button
              onClick={() => void handleSaveAndReset(false)}
              className="w-full py-2 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" />
              Export Markdown Only
            </button>
          </section>
        )}

        {activeTab === 'vault' && (
          <section className="space-y-3">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search saved chats..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs"
            />
            {filteredVault.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                No saved chats in your local Vault yet.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredVault.map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{entry.title}</div>
                        <div className="text-[11px] text-slate-400">
                          {entry.platform} • {new Date(entry.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            downloadMarkdownFile(
                              `${entry.title.replace(/[^a-z0-9-_]+/gi, '_').slice(0, 40) || 'chat'}.md`,
                              entry.markdown
                            )
                          }
                          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                          title="Download Markdown"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => void deleteVaultEntry(entry.id)}
                          className="p-1.5 rounded bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
