import { describe, expect, it } from 'vitest';
import { maskSecrets, restoreSecrets, scanSecrets } from './secretScanner';

describe('secretScanner', () => {
  it('detects OpenAI, Anthropic, AWS, GitHub, and Stripe keys', () => {
    const sample = [
      'openai=' + ['sk', 'proj', '1234567890abcdefghij123456'].join('-'),
      'anthropic=' + ['sk', 'ant', 'api03', '1234567890abcdefghij'].join('-'),
      'aws=' + ['AKIA', 'IOSFODNN7EXAMPLE'].join(''),
      'gh=' + ['ghp', '1234567890abcdefghijklmnopqrstuvwxyz'].join('_'),
      'stripe=' + ['sk', 'live', '1234567890abcdefghijklmnop'].join('_'),
    ].join('\n');

    const matches = scanSecrets(sample);
    const ids = matches.map((m) => m.ruleId);

    expect(ids).toContain('openai_key');
    expect(ids).toContain('anthropic_key');
    expect(ids).toContain('aws_access_key');
    expect(ids).toContain('github_token');
    expect(ids).toContain('stripe_key');
  });

  it('masks only the value of .env secret assignments', () => {
    const envText = 'DATABASE_PASSWORD=super_secret_password_123';
    const { maskedText, replacements } = maskSecrets(envText);

    expect(maskedText).toBe('DATABASE_PASSWORD={{ENV_SECRET_1}}');
    expect(replacements).toHaveLength(1);
    expect(replacements[0].original).toBe('super_secret_password_123');
    expect(restoreSecrets(maskedText, replacements)).toBe(envText);
  });

  it('supports roundtrip masking and restoring multiple secrets', () => {
    const prompt = 'Use key AIzaSyD-1234567890abcdefghij1234567890123 and backup AIzaSyD-9999999999abcdefghij1234567890123';
    const { maskedText, replacements } = maskSecrets(prompt);

    expect(maskedText).toBe('Use key {{GOOGLE_KEY_1}} and backup {{GOOGLE_KEY_2}}');
    expect(restoreSecrets(maskedText, replacements)).toBe(prompt);
  });

  it('supports custom regex rules and ignores invalid regexes safely', () => {
    const prompt = 'Internal token: ACME-99887766';
    const { maskedText } = maskSecrets(prompt, {
      customRules: [
        { id: 'c1', label: 'ACME', pattern: 'ACME-\\d{8}', enabled: true },
        { id: 'c2', label: 'Broken', pattern: '[unclosed(', enabled: true },
      ],
    });

    expect(maskedText).toBe('Internal token: {{CUSTOM_SECRET_1}}');
  });
});
