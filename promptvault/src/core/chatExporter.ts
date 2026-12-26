export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ExportMetadata {
  title: string;
  platform: string;
  url?: string;
  exportedAt?: Date;
}

/**
 * Formats extracted chat turns into a clean, portable Markdown document.
 */
export function exportChatToMarkdown(turns: ChatTurn[], meta: ExportMetadata): string {
  const dateStr = (meta.exportedAt ?? new Date()).toISOString();
  const lines: string[] = [
    `# ${meta.title.trim() || 'AI Chat Export'}`,
    '',
    `- **Platform:** ${meta.platform}`,
    `- **Exported:** ${dateStr}`,
  ];

  if (meta.url) {
    lines.push(`- **Source:** ${meta.url}`);
  }

  lines.push('', '---', '');

  for (const turn of turns) {
    const heading = turn.role === 'user' ? '## User' : '## Assistant';
    lines.push(heading, '', turn.content.trim(), '');
  }

  return lines.join('\n').trim() + '\n';
}

/**
 * Builds a compact continuation prompt from the latest turns so the user
 * can reset a bloated 3GB+ tab and continue seamlessly in a fresh thread.
 */
export function buildContinuationPrompt(turns: ChatTurn[], maxRecentTurns = 4): string {
  if (turns.length === 0) {
    return 'Continue from our previous discussion.';
  }

  const recent = turns.slice(-maxRecentTurns);
  const formattedRecent = recent
    .map((t) => {
      const label = t.role === 'user' ? 'User' : 'Assistant';
      const snippet = t.content.trim().slice(0, 1200);
      return `[${label}]: ${snippet}${t.content.trim().length > 1200 ? '…' : ''}`;
    })
    .join('\n\n');

  return [
    'We are continuing a previous conversation (archived to save browser memory).',
    'Here are the most recent messages for context:',
    '',
    formattedRecent,
    '',
    'Please acknowledge you have this context and wait for my next instruction.',
  ].join('\n');
}
