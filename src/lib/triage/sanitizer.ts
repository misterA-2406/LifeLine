const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_TAG_RE = /<[^>]*>/g;
const MULTI_SPACE_RE = /[ \t]{2,}/g;

export const MAX_INTAKE_LENGTH = 2000;

export function sanitizeFieldInput(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(HTML_TAG_RE, ' ')
    .replace(CONTROL_CHARS_RE, '')
    .replace(MULTI_SPACE_RE, ' ')
    .trim()
    .slice(0, MAX_INTAKE_LENGTH);
}

/**
 * Escapes XML delimiter tags inside untrusted responder text and wraps it in an
 * explicit <field_narrative> boundary to harden LLM prompts against injection.
 */
export function wrapFieldNarrativeForPrompt(raw: string): string {
  const clean = sanitizeFieldInput(raw)
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return `<field_narrative>\n${clean}\n</field_narrative>`;
}

export function clampVitalNumber(val: unknown, min: number, max: number): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  if (val < min || val > max) return null;
  return val;
}

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
