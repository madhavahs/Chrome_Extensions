# Privacy Policy — MaskTab

**Effective Date:** December 26, 2026

**MaskTab** ("we", "our", or "the extension") is built with a strict **100% local-first** architecture.

## 1. Data Collection
**We do not collect, store, transmit, or sell any personal data, prompts, API keys, or browsing history.**

- All secret scanning, masking (`{{PLACEHOLDER}}` generation), and Markdown chat exports run **entirely locally** inside your browser.
- Your masked-secret session map, detector settings, and exported chat Vault are stored locally on your device via `chrome.storage.local` and never leave your machine.

## 2. Network Requests
MaskTab makes **zero** background telemetry or analytics requests. The only external network request occurs if you voluntarily enter a Pro license key in the **Unlock** field, which sends that license key directly to Dodo Payments (`https://live.dodopayments.com/licenses/activate` and `https://live.dodopayments.com/licenses/validate`) solely to verify and maintain your subscription.

## 3. Permissions Used
- **`storage`**: Saves your local settings, masked secret map, and exported chat Vault on your device.
- **`sidePanel`**: Displays the MaskTab Side Panel interface.
- **`activeTab`**: Reads the active AI chat tab only when you click **Save & Reset** / **Export Markdown**.
- **Host permissions (`chatgpt.com`, `claude.ai`, `gemini.google.com`, `perplexity.ai`, `chat.deepseek.com`)**: Enables local prompt scanning and conversation export on supported AI platforms.

## 4. Contact
If you have questions about this Privacy Policy, contact us via the support email listed on the MaskTab Chrome Web Store page.
