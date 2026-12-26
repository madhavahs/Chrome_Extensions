import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Binary,
  Check,
  Code2,
  Copy,
  Cpu,
  FileCode,
  KeyRound,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import {
  extractField,
  formatBin,
  formatHex,
  generateCMacro,
  parseRegisterInput,
  parseSvdSnippet,
  REGISTER_PRESETS,
  RegisterPreset,
  toggleBit,
} from '../core/bitfieldEngine';
import {
  activateLicenseKey,
  createDefaultLicenseState,
  DODO_CHECKOUT_URLS,
  LicenseState,
  revalidateLicenseIfNeeded,
} from '../core/licenseHooks';
import {
  filterPins,
  generatePinDefine,
  MCU_DATABASE,
  PinSafety,
} from '../core/mcuDatabase';

type TabId = 'pinout' | 'bitfield' | 'pro';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('pinout');
  const [license, setLicense] = useState<LicenseState>(createDefaultLicenseState());
  const [licenseInput, setLicenseInput] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Pinout state
  const [selectedMcuId, setSelectedMcuId] = useState(MCU_DATABASE[0].id);
  const [pinQuery, setPinQuery] = useState('');
  const [safetyFilter, setSafetyFilter] = useState<PinSafety | 'all'>('all');

  // Bitfield state
  const [presets, setPresets] = useState<RegisterPreset[]>(REGISTER_PRESETS);
  const [selectedPresetId, setSelectedPresetId] = useState(REGISTER_PRESETS[0].id);
  const [regVal, setRegVal] = useState<number>(REGISTER_PRESETS[0].defaultValue);
  const [hexInput, setHexInput] = useState<string>(
    formatHex(REGISTER_PRESETS[0].defaultValue, REGISTER_PRESETS[0].bits)
  );

  // SVD import state
  const [svdText, setSvdText] = useState('');

  useEffect(() => {
    void chrome.storage.local.get('pm_license').then(async (res) => {
      if (res.pm_license) {
        const stored = res.pm_license as LicenseState;
        const validated = await revalidateLicenseIfNeeded(stored);
        if (validated !== stored) {
          await chrome.storage.local.set({ pm_license: validated });
        }
        setLicense(validated);
      }
    });
  }, []);

  const currentMcu = MCU_DATABASE.find((m) => m.id === selectedMcuId) ?? MCU_DATABASE[0];
  const mcuLocked = currentMcu.isPro && !license.isPro;
  const visiblePins = filterPins(currentMcu, pinQuery, safetyFilter);

  const currentPreset = presets.find((p) => p.id === selectedPresetId) ?? presets[0];

  function selectPreset(id: string): void {
    const found = presets.find((p) => p.id === id);
    if (!found) return;
    setSelectedPresetId(id);
    setRegVal(found.defaultValue);
    setHexInput(formatHex(found.defaultValue, found.bits));
  }

  function handleRegInputChange(raw: string): void {
    setHexInput(raw);
    const parsed = parseRegisterInput(raw, currentPreset.bits);
    if (parsed !== null) {
      setRegVal(parsed);
    }
  }

  function handleToggleBit(bit: number): void {
    const next = toggleBit(regVal, bit);
    setRegVal(next);
    setHexInput(formatHex(next, currentPreset.bits));
  }

  async function handleCopy(text: string, id: string): Promise<void> {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  async function handleActivate(): Promise<void> {
    setStatusMsg('Verifying license key...');
    const res = await activateLicenseKey(licenseInput);
    if (!res.ok) {
      setStatusMsg(res.error || 'Invalid key.');
      return;
    }
    const next: LicenseState = {
      isPro: true,
      licenseKey: licenseInput.trim(),
      instanceId: res.instanceId,
      verifiedAt: new Date().toISOString(),
    };
    setLicense(next);
    await chrome.storage.local.set({ pm_license: next });
    setLicenseInput('');
    setStatusMsg('PinMux Pro unlocked! All MCUs & CMSIS-SVD parser enabled.');
  }

  function handleParseSvd(): void {
    if (!license.isPro) return;
    const parsed = parseSvdSnippet(svdText);
    if (!parsed) {
      setStatusMsg('Could not parse <register> XML. Check <name>, <bitOffset>, and <bitWidth> tags.');
      return;
    }
    setPresets((prev) => [parsed, ...prev]);
    setSelectedPresetId(parsed.id);
    setRegVal(parsed.defaultValue);
    setHexInput(formatHex(parsed.defaultValue, parsed.bits));
    setActiveTab('bitfield');
    setStatusMsg(`Loaded register "${parsed.name}" (${parsed.fields.length} fields).`);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-cyan-400" />
          <span className="font-semibold tracking-tight">PinMux</span>
          <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
            Embedded
          </span>
        </div>
        <span className="text-xs text-slate-400">{license.isPro ? 'Pro' : 'Free'}</span>
      </header>

      {/* Tabs */}
      <nav className="grid grid-cols-3 border-b border-slate-800 text-xs font-medium">
        <button
          onClick={() => setActiveTab('pinout')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'pinout'
              ? 'border-cyan-400 text-cyan-300 bg-slate-900/60'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" /> Pinout
        </button>
        <button
          onClick={() => setActiveTab('bitfield')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'bitfield'
              ? 'border-cyan-400 text-cyan-300 bg-slate-900/60'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Binary className="w-3.5 h-3.5" /> Bitfield
        </button>
        <button
          onClick={() => setActiveTab('pro')}
          className={`py-2.5 flex items-center justify-center gap-1.5 border-b-2 transition ${
            activeTab === 'pro'
              ? 'border-cyan-400 text-cyan-300 bg-slate-900/60'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileCode className="w-3.5 h-3.5" /> SVD / Pro
        </button>
      </nav>

      {statusMsg && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200">
          {statusMsg}
        </div>
      )}

      <main className="flex-1 p-4 space-y-4 overflow-y-auto">
        {activeTab === 'pinout' && (
          <>
            <div className="space-y-2">
              <select
                value={selectedMcuId}
                onChange={(e) => setSelectedMcuId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-medium"
              >
                {MCU_DATABASE.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.isPro && !license.isPro ? '(Pro)' : ''}
                  </option>
                ))}
              </select>

              <div className="text-[11px] text-slate-400 flex items-center justify-between px-1">
                <span>{currentMcu.arch}</span>
                <span className="text-amber-300">{currentMcu.logicVoltage}</span>
              </div>
            </div>

            {mcuLocked ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2 text-center">
                <Lock className="w-6 h-6 text-amber-400 mx-auto" />
                <div className="text-xs font-semibold">{currentMcu.name} requires PinMux Pro</div>
                <p className="text-[11px] text-slate-400">
                  Unlock ESP32-S3, STM32F411 Black Pill, nRF52840 &amp; CMSIS-SVD import for $9 one-time.
                </p>
                <button
                  onClick={() => setActiveTab('pro')}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs"
                >
                  Unlock Pro
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-1.5">
                  <input
                    value={pinQuery}
                    onChange={(e) => setPinQuery(e.target.value)}
                    placeholder="Filter GPIO, I2C, SPI, ADC, strapping..."
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs"
                  />
                  <select
                    value={safetyFilter}
                    onChange={(e) => setSafetyFilter(e.target.value as PinSafety | 'all')}
                    className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs"
                  >
                    <option value="all">All</option>
                    <option value="safe">Safe</option>
                    <option value="caution">Caution</option>
                    <option value="avoid">Avoid</option>
                  </select>
                </div>

                <div className="space-y-2">
                  {visiblePins.map((pin) => {
                    const defineCode = generatePinDefine(currentMcu.id, pin);
                    const badgeColor =
                      pin.safety === 'avoid'
                        ? 'border-rose-500/50 bg-rose-950/20'
                        : pin.safety === 'caution'
                        ? 'border-amber-500/40 bg-amber-950/10'
                        : 'border-slate-800 bg-slate-900/70';

                    return (
                      <div key={pin.gpio} className={`border rounded-lg p-2.5 space-y-1.5 ${badgeColor}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-cyan-300">{pin.gpio}</span>
                            <span className="text-[11px] text-slate-400">Pin {pin.physPin}</span>
                            {pin.safety === 'avoid' && (
                              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                            )}
                            {pin.safety === 'caution' && (
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                            )}
                          </div>
                          <button
                            onClick={() => void handleCopy(defineCode, pin.gpio)}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] flex items-center gap-1"
                            title="Copy C #define"
                          >
                            {copiedId === pin.gpio ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Code2 className="w-3 h-3" />
                            )}
                            #define
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1">
                          {pin.functions.map((f) => (
                            <span
                              key={f}
                              className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-200"
                            >
                              {f}
                            </span>
                          ))}
                        </div>

                        {pin.note && <p className="text-[11px] text-amber-200/90">{pin.note}</p>}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}

        {activeTab === 'bitfield' && (
          <>
            <select
              value={selectedPresetId}
              onChange={(e) => selectPreset(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-medium"
            >
              {presets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.bits}-bit)
                </option>
              ))}
            </select>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Hex / 0b / Dec Input</span>
                <span className="font-mono text-cyan-300">Dec: {regVal >>> 0}</span>
              </div>
              <input
                value={hexInput}
                onChange={(e) => handleRegInputChange(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-cyan-300"
              />
              <div className="text-[10px] font-mono text-slate-400 break-all">
                0b {formatBin(regVal, currentPreset.bits)}
              </div>
            </div>

            {/* Interactive Bit Grid */}
            <div className="space-y-1.5">
              <div className="text-[11px] text-slate-400">Click bits to toggle:</div>
              <div className="grid grid-cols-8 gap-1">
                {Array.from({ length: currentPreset.bits }, (_, i) => currentPreset.bits - 1 - i).map(
                  (bit) => {
                    const isSet = ((regVal >>> bit) & 1) === 1;
                    return (
                      <button
                        key={bit}
                        onClick={() => handleToggleBit(bit)}
                        className={`py-1 rounded text-[10px] font-mono border transition ${
                          isSet
                            ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-bold'
                            : 'bg-slate-900 border-slate-800 text-slate-500 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-[8px] opacity-70">{bit}</div>
                        <div>{isSet ? '1' : '0'}</div>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Named Fields */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Bitfields</span>
                <button
                  onClick={() =>
                    void handleCopy(
                      generateCMacro(currentPreset.name, regVal, currentPreset.fields, currentPreset.bits),
                      'c_macro'
                    )
                  }
                  className="px-2.5 py-1 rounded bg-cyan-500 text-slate-950 font-semibold text-[11px] flex items-center gap-1"
                >
                  {copiedId === 'c_macro' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  Copy C Macros
                </button>
              </div>
              {currentPreset.fields.map((f) => {
                const fVal = extractField(regVal, f.lsb, f.width);
                return (
                  <div
                    key={f.name}
                    className="bg-slate-900/70 border border-slate-800 rounded-lg px-3 py-2 text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-mono font-semibold text-slate-200">
                        {f.name}{' '}
                        <span className="text-[10px] text-slate-400">
                          [{f.lsb + f.width - 1}:{f.lsb}]
                        </span>
                      </div>
                      {f.description && <div className="text-[11px] text-slate-400">{f.description}</div>}
                    </div>
                    <span className="font-mono text-cyan-300 font-bold">
                      0x{fVal.toString(16).toUpperCase()}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {activeTab === 'pro' && (
          <div className="space-y-4">
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold flex items-center gap-1.5">
                  CMSIS-SVD Register Importer
                  {!license.isPro && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      PRO
                    </span>
                  )}
                </h2>
              </div>
              <textarea
                rows={5}
                disabled={!license.isPro}
                value={svdText}
                onChange={(e) => setSvdText(e.target.value)}
                placeholder="Paste any <register>...</register> snippet from an ARM/STM32/nRF .svd file..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-[11px] font-mono disabled:opacity-50"
              />
              <button
                disabled={!license.isPro}
                onClick={handleParseSvd}
                className="w-full py-2 rounded-lg bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-xs"
              >
                Load Register into Bitfield Calculator
              </button>
            </section>

            {!license.isPro && (
              <section className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <div className="text-xs font-semibold text-amber-300">
                  Unlock PinMux Pro ($1.99/mo or $9.99/yr)
                </div>
                <p className="text-[11px] text-slate-400">
                  Unlocks ESP32-S3, STM32F411 Black Pill, nRF52840, and CMSIS-SVD register parsing.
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
                    className="text-center py-1.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-[11px] font-semibold"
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
                    onClick={() => void handleActivate()}
                    className="px-3 py-1.5 rounded bg-amber-500 text-slate-950 font-semibold text-xs flex items-center gap-1"
                  >
                    <KeyRound className="w-3 h-3" /> Unlock
                  </button>
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
