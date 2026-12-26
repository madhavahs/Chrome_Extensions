import { ChatTurn } from '../core/chatExporter';

export interface SiteAdapter {
  name: string;
  freshChatUrl: string;
  findInput(): HTMLElement | null;
  findSendButton(): HTMLElement | null;
  readInputText(el: HTMLElement): string;
  writeInputText(el: HTMLElement, text: string): void;
  extractTurns(): ChatTurn[];
}

function readGenericInput(el: HTMLElement): string {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    return el.value;
  }
  return el.innerText || el.textContent || '';
}

function writeGenericInput(el: HTMLElement, text: string): void {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    const proto = Object.getPrototypeOf(el);
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) {
      setter.call(el, text);
    } else {
      el.value = text;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }

  el.focus();
  el.textContent = text;
  el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
}

function isNestedInAny(el: Element, set: Set<Element>): boolean {
  let parent = el.parentElement;
  while (parent) {
    if (set.has(parent)) return true;
    parent = parent.parentElement;
  }
  return false;
}

function extractByRoleAttributes(userSel: string, assistantSel: string): ChatTurn[] {
  const turns: ChatTurn[] = [];
  const nodes = Array.from(document.querySelectorAll(`${userSel}, ${assistantSel}`));
  const accepted = new Set<Element>();

  for (const node of nodes) {
    if (isNestedInAny(node, accepted)) continue;
    const content = ((node as HTMLElement).innerText || node.textContent || '').trim();
    if (!content) continue;
    accepted.add(node);
    const isUser = node.matches(userSel);
    turns.push({ role: isUser ? 'user' : 'assistant', content });
  }
  return turns;
}

function extractFallbackTurns(): ChatTurn[] {
  const turns: ChatTurn[] = [];
  const root = document.querySelector('main') ?? document.body;
  const candidates = Array.from(
    root.querySelectorAll('article, [role="article"], [data-message-id], .prose, .markdown, [class*="markdown"]')
  );

  const accepted = new Set<Element>();
  const seenText = new Set<string>();

  for (const node of candidates) {
    if (isNestedInAny(node, accepted)) continue;
    const text = ((node as HTMLElement).innerText || node.textContent || '').trim();
    if (!text || text.length < 2 || seenText.has(text)) continue;
    accepted.add(node);
    seenText.add(text);

    const roleAttr = node.getAttribute('data-message-author-role') || node.getAttribute('data-turn');
    const role: 'user' | 'assistant' =
      roleAttr === 'user' ? 'user' : roleAttr === 'assistant' ? 'assistant' : turns.length % 2 === 0 ? 'user' : 'assistant';
    turns.push({ role, content: text });
  }
  return turns;
}

export function getSiteAdapter(hostname = window.location.hostname): SiteAdapter | null {
  if (hostname.includes('chatgpt.com')) {
    return {
      name: 'ChatGPT',
      freshChatUrl: 'https://chatgpt.com/',
      findInput: () =>
        document.querySelector<HTMLElement>(
          '#prompt-textarea, textarea#mobile-composer-prompt, form textarea, div[contenteditable="true"][id="prompt-textarea"], form div[contenteditable="true"]'
        ),
      findSendButton: () =>
        document.querySelector<HTMLElement>(
          'button[data-testid="send-button"], button[aria-label*="Send"], form button[type="submit"]'
        ),
      readInputText: readGenericInput,
      writeInputText: writeGenericInput,
      extractTurns: () => {
        // Prefer full conversation turn containers first so we never drop user or assistant blocks
        const convTurns = document.querySelectorAll('article[data-testid^="conversation-turn-"]');
        if (convTurns.length > 0) {
          const turns: ChatTurn[] = [];
          convTurns.forEach((article, idx) => {
            const roleEl = article.querySelector('[data-message-author-role]');
            const roleAttr = roleEl?.getAttribute('data-message-author-role') || article.getAttribute('data-turn');
            const content = ((roleEl as HTMLElement | null)?.innerText || (article as HTMLElement).innerText || '').trim();
            if (!content) return;
            const role: 'user' | 'assistant' =
              roleAttr === 'user' ? 'user' : roleAttr === 'assistant' ? 'assistant' : idx % 2 === 0 ? 'user' : 'assistant';
            turns.push({ role, content });
          });
          if (turns.length > 0) return turns;
        }

        const roleNodes = document.querySelectorAll('[data-message-author-role]');
        if (roleNodes.length > 0) {
          const turns: ChatTurn[] = [];
          roleNodes.forEach((el) => {
            const roleAttr = el.getAttribute('data-message-author-role');
            const content = ((el as HTMLElement).innerText || el.textContent || '').trim();
            if (!content) return;
            if (roleAttr === 'user' || roleAttr === 'assistant') {
              turns.push({ role: roleAttr, content });
            }
          });
          if (turns.length > 0) return turns;
        }

        return extractFallbackTurns();
      },
    };
  }

  if (hostname.includes('claude.ai')) {
    return {
      name: 'Claude',
      freshChatUrl: 'https://claude.ai/new',
      findInput: () =>
        document.querySelector<HTMLElement>('div[contenteditable="true"].ProseMirror, div[contenteditable="true"]'),
      findSendButton: () =>
        document.querySelector<HTMLElement>('button[aria-label*="Send"], button[data-testid="send-button"]'),
      readInputText: readGenericInput,
      writeInputText: writeGenericInput,
      extractTurns: () => {
        const turns = extractByRoleAttributes(
          '[data-testid="user-message"], .font-user-message',
          '[data-testid="assistant-message"], .font-claude-message, .font-claude-response, [data-is-streaming], .standard-markdown'
        );
        return turns.length > 0 ? turns : extractFallbackTurns();
      },
    };
  }

  if (hostname.includes('gemini.google.com')) {
    return {
      name: 'Gemini',
      freshChatUrl: 'https://gemini.google.com/app',
      findInput: () =>
        document.querySelector<HTMLElement>('rich-textarea div[contenteditable="true"], div[contenteditable="true"][role="textbox"]'),
      findSendButton: () =>
        document.querySelector<HTMLElement>('button[aria-label*="Send"], button.send-button'),
      readInputText: readGenericInput,
      writeInputText: writeGenericInput,
      extractTurns: () => {
        const primary = extractByRoleAttributes('user-query', 'model-response');
        if (primary.length > 0) return primary;
        const secondary = extractByRoleAttributes('.user-query-container, .query-text', '.model-response-text, message-content');
        return secondary.length > 0 ? secondary : extractFallbackTurns();
      },
    };
  }

  if (hostname.includes('perplexity.ai')) {
    return {
      name: 'Perplexity',
      freshChatUrl: 'https://www.perplexity.ai/',
      findInput: () => document.querySelector<HTMLElement>('textarea, div[contenteditable="true"]'),
      findSendButton: () => document.querySelector<HTMLElement>('button[aria-label*="Submit"], button[aria-label*="Send"]'),
      readInputText: readGenericInput,
      writeInputText: writeGenericInput,
      extractTurns: () => {
        const turns = extractByRoleAttributes('h1, [data-testid="user-query"]', '.prose');
        return turns.length > 0 ? turns : extractFallbackTurns();
      },
    };
  }

  if (hostname.includes('deepseek.com')) {
    return {
      name: 'DeepSeek',
      freshChatUrl: 'https://chat.deepseek.com/',
      findInput: () => document.querySelector<HTMLElement>('textarea, div[contenteditable="true"]'),
      findSendButton: () => document.querySelector<HTMLElement>('div[role="button"][aria-disabled="false"], button[type="submit"]'),
      readInputText: readGenericInput,
      writeInputText: writeGenericInput,
      extractTurns: () => {
        const turns = extractByRoleAttributes('[data-role="user"], .fbb737a4', '[data-role="assistant"], .ds-markdown');
        return turns.length > 0 ? turns : extractFallbackTurns();
      },
    };
  }

  return null;
}
