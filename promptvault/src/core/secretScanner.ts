export type SecretSeverity = 'high' | 'medium';

export interface SecretDetector {
  id: string;
  label: string;
  placeholderPrefix: string;
  severity: SecretSeverity;
  defaultEnabled: boolean;
  pattern: RegExp;
  /** If true and regex has capture group 1, only group 1 is masked (e.g. .env value). */
  maskGroupOneOnly?: boolean;
}

export interface CustomSecretRule {
  id: string;
  label: string;
  pattern: string;
  enabled: boolean;
}

export interface SecretMatch {
  ruleId: string;
  label: string;
  placeholderPrefix: string;
  severity: SecretSeverity;
  start: number;
  end: number;
  value: string;
}

export interface ReplacementEntry {
  placeholder: string;
  original: string;
  label: string;
  ruleId: string;
}

export interface MaskResult {
  maskedText: string;
  replacements: ReplacementEntry[];
}

export const BUILTIN_DETECTORS: SecretDetector[] = [
  {
    id: 'private_key',
    label: 'Private Key Block',
    placeholderPrefix: 'PRIVATE_KEY',
    severity: 'high',
    defaultEnabled: true,
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g,
  },
  {
    id: 'anthropic_key',
    label: 'Anthropic API Key',
    placeholderPrefix: 'ANTHROPIC_KEY',
    severity: 'high',
    defaultEnabled: true,
    pattern: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g,
  },
  {
    id: 'openai_key',
    label: 'OpenAI API Key',
    placeholderPrefix: 'OPENAI_KEY',
    severity: 'high',
    defaultEnabled: true,
    pattern: /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}\b/g,
  },
  {
    id: 'aws_access_key',
    label: 'AWS Access Key',
    placeholderPrefix: 'AWS_KEY',
    severity: 'high',
    defaultEnabled: true,
    pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  },
  {
    id: 'github_token',
    label: 'GitHub Token',
    placeholderPrefix: 'GITHUB_TOKEN',
    severity: 'high',
    defaultEnabled: true,
    pattern: /\b(?:(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{22,})\b/g,
  },
  {
    id: 'google_api_key',
    label: 'Google API Key',
    placeholderPrefix: 'GOOGLE_KEY',
    severity: 'high',
    defaultEnabled: true,
    pattern: /\bAIza[0-9A-Za-z_-]{35,}\b/g,
  },
  {
    id: 'stripe_key',
    label: 'Stripe API Key',
    placeholderPrefix: 'STRIPE_KEY',
    severity: 'high',
    defaultEnabled: true,
    pattern: /\b[rs]k_(?:live|test)_[0-9a-zA-Z]{24,}\b/g,
  },
  {
    id: 'jwt_token',
    label: 'JWT Token',
    placeholderPrefix: 'JWT_TOKEN',
    severity: 'medium',
    defaultEnabled: true,
    pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  },
  {
    id: 'env_secret',
    label: '.env Secret Assignment',
    placeholderPrefix: 'ENV_SECRET',
    severity: 'high',
    defaultEnabled: true,
    maskGroupOneOnly: true,
    pattern: /(?:^|\n)\s*[A-Z][A-Z0-9_]*(?:KEY|SECRET|TOKEN|PASSWORD|PASS|DSN|AUTH)[A-Z0-9_]*\s*=\s*["']?([^\s"'\r\n]{8,})["']?/g,
  },
  {
    id: 'email_pii',
    label: 'Email Address (PII)',
    placeholderPrefix: 'EMAIL',
    severity: 'medium',
    defaultEnabled: false,
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
];

export interface ScanOptions {
  enabledDetectorIds?: string[];
  customRules?: CustomSecretRule[];
}

function collectMatchesForRegex(
  text: string,
  regex: RegExp,
  meta: Pick<SecretMatch, 'ruleId' | 'label' | 'placeholderPrefix' | 'severity'>,
  maskGroupOneOnly = false
): SecretMatch[] {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const re = new RegExp(regex.source, flags);
  const matches: SecretMatch[] = [];

  let execResult: RegExpExecArray | null;
  while ((execResult = re.exec(text)) !== null) {
    if (execResult[0].length === 0) {
      re.lastIndex += 1;
      continue;
    }

    if (maskGroupOneOnly && execResult[1]) {
      const groupVal = execResult[1];
      const groupOffset = execResult[0].indexOf(groupVal);
      const start = execResult.index + groupOffset;
      matches.push({
        ...meta,
        start,
        end: start + groupVal.length,
        value: groupVal,
      });
    } else {
      matches.push({
        ...meta,
        start: execResult.index,
        end: execResult.index + execResult[0].length,
        value: execResult[0],
      });
    }
  }
  return matches;
}

/**
 * Scans text for secrets using enabled built-in detectors and valid custom regex rules.
 * Overlapping matches are resolved by keeping the earliest/longest match.
 */
export function scanSecrets(text: string, options: ScanOptions = {}): SecretMatch[] {
  if (!text) return [];

  const enabledSet = options.enabledDetectorIds
    ? new Set(options.enabledDetectorIds)
    : new Set(BUILTIN_DETECTORS.filter((d) => d.defaultEnabled).map((d) => d.id));

  const rawMatches: SecretMatch[] = [];

  for (const detector of BUILTIN_DETECTORS) {
    if (!enabledSet.has(detector.id)) continue;
    rawMatches.push(
      ...collectMatchesForRegex(
        text,
        detector.pattern,
        {
          ruleId: detector.id,
          label: detector.label,
          placeholderPrefix: detector.placeholderPrefix,
          severity: detector.severity,
        },
        detector.maskGroupOneOnly
      )
    );
  }

  for (const rule of options.customRules ?? []) {
    if (!rule.enabled || !rule.pattern.trim()) continue;
    try {
      const re = new RegExp(rule.pattern, 'g');
      rawMatches.push(
        ...collectMatchesForRegex(text, re, {
          ruleId: rule.id,
          label: rule.label || 'Custom Rule',
          placeholderPrefix: 'CUSTOM_SECRET',
          severity: 'high',
        })
      );
    } catch {
      // Ignore invalid user regexes rather than crashing the scanner.
    }
  }

  rawMatches.sort((a, b) => a.start - b.start || b.end - a.end);

  const deduped: SecretMatch[] = [];
  let lastEnd = -1;
  for (const match of rawMatches) {
    if (match.start >= lastEnd) {
      deduped.push(match);
      lastEnd = match.end;
    }
  }
  return deduped;
}

/**
 * Replaces detected secrets with deterministic {{PREFIX_N}} placeholders
 * and returns a local replacement map for restoration.
 */
export function maskSecrets(text: string, options: ScanOptions = {}): MaskResult {
  const matches = scanSecrets(text, options);
  if (matches.length === 0) {
    return { maskedText: text, replacements: [] };
  }

  const counters = new Map<string, number>();
  const replacements: ReplacementEntry[] = [];
  let cursor = 0;
  let maskedText = '';

  for (const match of matches) {
    const count = (counters.get(match.placeholderPrefix) ?? 0) + 1;
    counters.set(match.placeholderPrefix, count);
    const placeholder = `{{${match.placeholderPrefix}_${count}}}`;

    maskedText += text.slice(cursor, match.start) + placeholder;
    cursor = match.end;

    replacements.push({
      placeholder,
      original: match.value,
      label: match.label,
      ruleId: match.ruleId,
    });
  }

  maskedText += text.slice(cursor);
  return { maskedText, replacements };
}

/**
 * Restores masked placeholders in text back to their original secret values.
 */
export function restoreSecrets(text: string, replacements: ReplacementEntry[]): string {
  let output = text;
  for (const entry of replacements) {
    output = output.split(entry.placeholder).join(entry.original);
  }
  return output;
}
