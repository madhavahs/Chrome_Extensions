import { SecretMatch } from '../core/secretScanner';

export interface OverlayCallbacks {
  onMaskAndSend: () => void;
  onIgnoreOnce: () => void;
}

const HOST_ID = 'promptvault-overlay-host';

export class SecretWarningOverlay {
  private host: HTMLElement | null = null;
  private shadow: ShadowRoot | null = null;
  private callbacks: OverlayCallbacks;

  constructor(callbacks: OverlayCallbacks) {
    this.callbacks = callbacks;
  }

  show(matches: SecretMatch[]): void {
    if (matches.length === 0) {
      this.hide();
      return;
    }

    if (!this.host) {
      this.host = document.createElement('div');
      this.host.id = HOST_ID;
      this.shadow = this.host.attachShadow({ mode: 'open' });
      document.body.appendChild(this.host);
    }

    const uniqueLabels = Array.from(new Set(matches.map((m) => m.label)));
    const count = matches.length;

    if (!this.shadow) return;
    this.shadow.innerHTML = `
      <style>
        .pv-banner {
          position: fixed;
          bottom: 84px;
          right: 24px;
          z-index: 2147483647;
          width: 340px;
          background: #111827;
          color: #f9fafb;
          border: 1px solid #ef4444;
          border-radius: 12px;
          padding: 12px 14px;
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
          font-family: system-ui, -apple-system, sans-serif;
          font-size: 13px;
          line-height: 1.4;
        }
        .pv-header {
          display: flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          color: #fca5a5;
          margin-bottom: 6px;
        }
        .pv-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-bottom: 10px;
        }
        .pv-tag {
          background: rgba(239, 68, 68, 0.18);
          color: #fecaca;
          border: 1px solid rgba(239, 68, 68, 0.35);
          border-radius: 9999px;
          padding: 2px 8px;
          font-size: 11px;
        }
        .pv-actions {
          display: flex;
          gap: 8px;
        }
        button {
          cursor: pointer;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 600;
          padding: 6px 10px;
          border: none;
        }
        .pv-btn-mask {
          flex: 1;
          background: #10b981;
          color: #06281e;
        }
        .pv-btn-mask:hover {
          background: #34d399;
        }
        .pv-btn-ignore {
          background: #374151;
          color: #e5e7eb;
        }
        .pv-btn-ignore:hover {
          background: #4b5563;
        }
      </style>
      <div class="pv-banner" role="alert">
        <div class="pv-header">
          <span>🛡️ MaskTab: ${count} secret${count > 1 ? 's' : ''} detected</span>
        </div>
        <div class="pv-tags">
          ${uniqueLabels.map((l) => `<span class="pv-tag">${escapeHtml(l)}</span>`).join('')}
        </div>
        <div class="pv-actions">
          <button class="pv-btn-mask" id="pv-mask-send">Mask &amp; Send</button>
          <button class="pv-btn-ignore" id="pv-ignore">Ignore Once</button>
        </div>
      </div>
    `;

    this.shadow.getElementById('pv-mask-send')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onMaskAndSend();
    });

    this.shadow.getElementById('pv-ignore')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onIgnoreOnce();
    });
  }

  hide(): void {
    if (this.host) {
      this.host.remove();
      this.host = null;
      this.shadow = null;
    }
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
