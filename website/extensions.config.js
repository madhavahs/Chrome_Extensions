/**
 * SITE CONFIGURATION — Edit this file to update branding, pricing,
 * checkout links, or add new extensions (#3, #4, #5) automatically.
 */
window.SITE_CONFIG = {
  brandName: "DevTools Studio",
  tagline: "Focused, 100% local browser extensions for developers & engineers.",
  supportEmail: "madhavahsmadhav2005@gmail.com", // <-- Replace with your real email before Dodo KYC

  // Default Pro pricing shown on all cards (can be overridden per extension)
  defaultPricing: {
    monthly: "$1.99 / mo",
    yearly: "$9.99 / yr",
    yearlyBadge: "Save 58%",
  },

  // Add new extensions here — the website renders each one automatically!
  extensions: [
    {
      id: "masktab",
      name: "MaskTab",
      badge: "AI Privacy & Memory",
      icon: "assets/masktab.png",
      videoUrl: "assets/masktab-intro.mp4",
      shortDesc:
        "Catch & mask accidental API key, token, and .env leaks before sending to ChatGPT, Claude, Gemini, Perplexity, or DeepSeek — plus 1-click Markdown export & RAM reset.",
      features: [
        "100% local secret & PII detection (zero cloud calls)",
        "1-click Mask & Send with {{PLACEHOLDER}} vault",
        "Export full AI threads to Markdown & reset 3GB+ tabs",
        "Pro: Unlimited exports + Custom Regex rules",
      ],
      storeUrl: "#", // <-- Paste Edge Add-ons / Chrome Web Store URL when live
      monthlyCheckoutUrl: "https://checkout.dodopayments.com/buy/pdt_0Nv9BNMU1e9IH9OSnNT85?quantity=1",
      yearlyCheckoutUrl: "https://checkout.dodopayments.com/buy/pdt_0Nv9cHlk8PHw1Nzz30Q6W?quantity=1",
    },
    {
      id: "pinmux",
      name: "PinMux",
      badge: "Embedded & IoT",
      icon: "assets/pinmux.png",
      shortDesc:
        "Instant MCU pinout reference, boot/strapping-pin warnings, 32-bit register bitfield calculator, and C macro generator right in your browser Side Panel.",
      features: [
        "ESP32 & RP2040 pinouts + strapping/flash warnings (Free)",
        "Interactive 8/16/32-bit hex/bin register bitfield grid",
        "1-click C #define & bitwise macro generator",
        "Pro: ESP32-S3, STM32F411, nRF52840 & CMSIS-SVD parser",
      ],
      storeUrl: "#", // <-- Paste Edge Add-ons / Chrome Web Store URL when live
      monthlyCheckoutUrl: "#", // <-- Paste Dodo Payments $1.99/mo link
      yearlyCheckoutUrl: "#", // <-- Paste Dodo Payments $9.99/yr link
    },
  ],
};
