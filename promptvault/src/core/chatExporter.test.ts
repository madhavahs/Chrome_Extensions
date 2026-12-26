import { describe, expect, it } from 'vitest';
import { buildContinuationPrompt, exportChatToMarkdown } from './chatExporter';

describe('chatExporter', () => {
  it('exports turns into formatted Markdown', () => {
    const md = exportChatToMarkdown(
      [
        { role: 'user', content: 'How do I fix MV3?' },
        { role: 'assistant', content: 'Use a service worker.' },
      ],
      {
        title: 'MV3 Help',
        platform: 'ChatGPT',
        exportedAt: new Date('2026-12-26T00:00:00.000Z'),
      }
    );

    expect(md).toContain('# MV3 Help');
    expect(md).toContain('**Platform:** ChatGPT');
    expect(md).toContain('## User\n\nHow do I fix MV3?');
    expect(md).toContain('## Assistant\n\nUse a service worker.');
  });

  it('builds a continuation prompt from recent turns', () => {
    const prompt = buildContinuationPrompt(
      [
        { role: 'user', content: 'First' },
        { role: 'assistant', content: 'Second' },
        { role: 'user', content: 'Third' },
      ],
      2
    );

    expect(prompt).not.toContain('First');
    expect(prompt).toContain('[Assistant]: Second');
    expect(prompt).toContain('[User]: Third');
  });
});
