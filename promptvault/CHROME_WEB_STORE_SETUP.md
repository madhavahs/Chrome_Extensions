# MaskTab — Chrome Web Store Setup & Launch Guide

## 1. Ready-to-Upload Assets
- **Extension Zip:** `masktab-chrome-webstore.zip` (built from `dist/`)
- **Store Icon (`128x128`):** `public/icons/icon128.png`
- **Intro Video (`1920x1080` MP4):** `masktab-intro.mp4`
- **Privacy Policy:** `PRIVACY_POLICY.md` (host on a public GitHub Gist or GitHub Page for the Privacy Policy URL)

---

## 2. Developer Account Setup
1. Go to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
2. Sign in with your Google account and pay the **one-time $5 registration fee**.
3. Complete the **Account** tab (Developer Name + verified Contact Email).

---

## 3. Upload Package
1. Click **+ New Item**.
2. Upload `D:\antigravity\Crome_Extensions\promptvault\masktab-chrome-webstore.zip`.
3. Verify it reads **MaskTab — AI Secret Guard & RAM Reset** (`v1.0.0`).

---

## 4. Store Listing Tab (Copy-Paste)
- **Title:**
  `MaskTab — AI Secret Guard & Chat Exporter`
- **Summary (132 chars max):**
  `Stop leaking API keys & .env secrets in ChatGPT, Claude & Gemini. Export full AI chats to Markdown & reset bloated 3GB+ tabs locally.`
- **Description:**
  ```text
  MaskTab protects your API keys, .env secrets, and browser memory across ChatGPT, Claude, Gemini, Perplexity, and DeepSeek — 100% locally on your device.

  🛡️ INSTANT SECRET GUARD (ZERO CLOUD CALLS)
  • Automatically detects OpenAI, Anthropic, AWS, GitHub, Google, Stripe keys, JWTs, private key blocks, and .env secrets BEFORE you hit Send.
  • 1-Click "Mask & Send" replaces secrets with safe {{PLACEHOLDERS}} and keeps the original locally in your Side Panel Vault so you can copy it back anytime.

  ⚡ SAVE & RESET BLOATED AI TABS
  • Long AI conversations slow down Chrome and eat 3GB+ of RAM.
  • Export full conversations to clean Markdown (.md), copy a compact continuation prompt to your clipboard, and open a fresh, zero-lag tab in one click.

  🔒 100% LOCAL & PRIVATE
  • Runs entirely inside your browser using local storage.
  • Zero telemetry, zero external servers, and zero broad "read all websites" permissions.
  ```
- **Category:** `Productivity` (or `Developer Tools`)
- **Language:** `English`

---

## 5. Graphic Assets
1. **Store Icon (`128x128`):** Upload `public/icons/icon128.png`.
2. **Screenshots (`1280x800` or `640x400`, upload 3–5):**
   - ChatGPT with the **MaskTab** warning banner (`Mask & Send`).
   - **MaskTab Side Panel** showing **Masked Secrets** + **Built-In Detectors**.
   - **Save & Reset** tab + exported `.md` preview.
3. **Promo Video:** Upload `masktab-intro.mp4` to YouTube (Unlisted or Public) and paste the YouTube URL.
4. **Small Promo Tile (`440x280`):** Optional, recommended for higher search visibility.

---

## 6. Privacy Practices Tab (Copy-Paste)
- **Single Purpose Description:**
  `Protects users from accidentally pasting API keys/secrets into supported AI chat websites and exports/resets long AI chat tabs locally.`
- **`storage` permission:**
  `Stores user detector settings, masked placeholder mappings, exported chat history, and Pro license status locally in chrome.storage.local.`
- **`sidePanel` permission:**
  `Displays the MaskTab Side Panel UI for managing masked secrets, exporting chats to Markdown, and searching the local Vault.`
- **`activeTab` permission:**
  `Allows the user-triggered Save & Reset action to read the active AI chat tab's conversation turns for local Markdown export.`
- **Host permissions (`chatgpt.com`, `claude.ai`, `gemini.google.com`, `perplexity.ai`, `chat.deepseek.com`, `api.lemonsqueezy.com`):**
  `The 5 AI domains allow MaskTab to scan prompt inputs locally for accidental secret leaks and extract chat turns for Markdown export. api.lemonsqueezy.com is used only when a user manually enters a Pro license key to verify activation.`
- **Remote Code:** `No, I am not using remote code.`
- **Data Usage:** Leave all data collection checkboxes **unchecked** and check the certification box.
- **Privacy Policy URL:** Paste the public URL where `PRIVACY_POLICY.md` is hosted.

---

## 7. Payments (LemonSqueezy) & Submission
1. Create a product on **LemonSqueezy** ($2.99/mo or $9 one-time) with **Generate license keys** enabled.
2. When a customer pays, LemonSqueezy emails them a license key automatically; they paste it into **MaskTab → Shield → Unlock** (`POST https://api.lemonsqueezy.com/v1/licenses/activate`).
3. Put your LemonSqueezy checkout link in the Chrome Web Store description.
4. Click **Submit for Review** (24–72 hours). Once approved, apply for the **Featured** badge in the Developer Dashboard.
