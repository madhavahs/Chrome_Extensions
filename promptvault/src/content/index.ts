import { maskSecrets, scanSecrets } from '../core/secretScanner';
import { appendReplacements, getSettings } from '../core/storage';
import { SecretWarningOverlay } from './overlay';
import { getSiteAdapter } from './siteAdapters';

const adapter = getSiteAdapter();

if (adapter) {
  let bypassOnce = false;
  let lastScannedText = '';

  const overlay = new SecretWarningOverlay({
    onMaskAndSend: () => {
      void handleMaskAndSend();
    },
    onIgnoreOnce: () => {
      bypassOnce = true;
      overlay.hide();
      triggerNativeSend();
    },
  });

  function triggerNativeSend(): void {
    const btn = adapter?.findSendButton();
    if (btn) {
      btn.click();
      return;
    }
    const input = adapter?.findInput();
    if (input) {
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })
      );
    }
  }

  async function handleMaskAndSend(): Promise<void> {
    if (!adapter) return;
    const input = adapter.findInput();
    if (!input) return;

    const text = adapter.readInputText(input);
    const settings = await getSettings();
    const { maskedText, replacements } = maskSecrets(text, {
      enabledDetectorIds: settings.enabledDetectorIds,
      customRules: settings.customRules,
    });

    if (replacements.length > 0) {
      await appendReplacements(replacements);
      adapter.writeInputText(input, maskedText);
    }

    bypassOnce = true;
    overlay.hide();
    setTimeout(() => triggerNativeSend(), 40);
  }

  async function evaluateInput(): Promise<boolean> {
    if (!adapter) return false;
    const input = adapter.findInput();
    if (!input) {
      overlay.hide();
      return false;
    }

    const text = adapter.readInputText(input);
    if (text !== lastScannedText) {
      bypassOnce = false;
      lastScannedText = text;
    }

    if (bypassOnce || !text.trim()) {
      overlay.hide();
      return false;
    }

    const settings = await getSettings();
    const matches = scanSecrets(text, {
      enabledDetectorIds: settings.enabledDetectorIds,
      customRules: settings.customRules,
    });

    if (matches.length > 0) {
      overlay.show(matches);
      return true;
    }

    overlay.hide();
    return false;
  }

  document.addEventListener(
    'input',
    () => {
      void evaluateInput();
    },
    true
  );

  // Intercept Enter key (without Shift) when secrets are present
  document.addEventListener(
    'keydown',
    (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing || bypassOnce) return;
      const input = adapter.findInput();
      if (!input || !input.contains(e.target as Node)) return;

      const text = adapter.readInputText(input);
      if (!text.trim()) return;

      // Synchronous fast check using last scan or quick scan
      const matches = scanSecrets(text);
      if (matches.length > 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        void evaluateInput();
      }
    },
    true
  );

  // Intercept Send button clicks when secrets are present
  document.addEventListener(
    'click',
    (e: MouseEvent) => {
      if (bypassOnce) return;
      const btn = adapter.findSendButton();
      if (!btn || !btn.contains(e.target as Node)) return;

      const input = adapter.findInput();
      if (!input) return;
      const text = adapter.readInputText(input);
      if (scanSecrets(text).length > 0) {
        e.preventDefault();
        e.stopImmediatePropagation();
        void evaluateInput();
      }
    },
    true
  );

  // Listen for Side Panel requests (e.g., Save & Reset)
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'PV_EXTRACT_CHAT') {
      const turns = adapter.extractTurns();
      sendResponse({
        ok: true,
        platform: adapter.name,
        freshChatUrl: adapter.freshChatUrl,
        title: document.title || `${adapter.name} Chat`,
        url: window.location.href,
        turns,
      });
    }
    return false;
  });
}
