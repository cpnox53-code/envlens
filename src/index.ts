// language: TypeScript, file: src/index.ts, runtime: Node 18+, zero dependencies
export interface FieldBase<T> {
  default?: T;
  description?: string;
}
export interface StringField extends FieldBase<string> {
  type: "string";
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
}
export interface NumberField extends FieldBase<number> {
  type: "number";
  required?: boolean;
  min?: number;
  max?: number;
}
export interface BooleanField extends FieldBase<boolean> {
  type: "boolean";
}
export interface UrlField extends FieldBase<string> {
  type: "url";
  required?: boolean;
}
export interface EnumField extends FieldBase<string> {
  type: "enum";
  values: readonly string[];
  required?: boolean;
}
export type Field = StringField | NumberField | BooleanField | UrlField | EnumField;
export type Schema = Record<string, Field>;
export type Values<S extends Schema> = {
  [K in keyof S]: S[K] extends NumberField ? number
    : S[K] extends BooleanField ? boolean
    : string;
};
export interface Issue {
  key: string;
  message: string;
}
export type Result<S extends Schema> =
  | { ok: true; values: Values<S> }
  | { ok: false; issues: Issue[] };

const TRUE = new Set(["1", "true", "yes", "on"]);
const FALSE = new Set(["0", "false", "no", "off"]);

// Collects every problem in one pass instead of throwing on the first missing key.
export function readConfig<S extends Schema>(
  schema: S,
  source: NodeJS.ProcessEnv = process.env,
): Result<S> {
  const values: Record<string, string | number | boolean> = {};
  const issues: Issue[] = [];

  for (const [key, rule] of Object.entries(schema) as [string, Field][]) {
    const raw = source[key];
    const hint = rule.description ? ` (${rule.description})` : "";

    if (raw === undefined || raw === "") {
      if (rule.default !== undefined) {
        values[key] = rule.default;
      } else if ("required" in rule && rule.required !== false) {
        issues.push({ key, message: `missing required variable ${key}${hint}` });
      }
      continue;
    }

    switch (rule.type) {
      case "string": {
        if (rule.minLength !== undefined && raw.length < rule.minLength) {
          issues.push({ key, message: `${key} must be at least ${rule.minLength} chars${hint}` });
        } else if (rule.maxLength !== undefined && raw.length > rule.maxLength) {
          issues.push({ key, message: `${key} must be at most ${rule.maxLength} chars${hint}` });
        } else if (rule.pattern && !rule.pattern.test(raw)) {
          issues.push({ key, message: `${key} does not match ${rule.pattern}${hint}` });
        } else {
          values[key] = raw;
        }
        break;
      }
      case "number": {
        const n = Number(raw);
        if (!Number.isFinite(n)) {
          issues.push({ key, message: `${key} must be a number, got "${raw}"${hint}` });
        } else if (rule.min !== undefined && n < rule.min) {
          issues.push({ key, message: `${key} must be >= ${rule.min}${hint}` });
        } else if (rule.max !== undefined && n > rule.max) {
          issues.push({ key, message: `${key} must be <= ${rule.max}${hint}` });
        } else {
          values[key] = n;
        }
        break;
      }
      case "boolean": {
        const lower = raw.toLowerCase();
        if (TRUE.has(lower)) values[key] = true;
        else if (FALSE.has(lower)) values[key] = false;
        else issues.push({ key, message: `${key} must be true/false, got "${raw}"${hint}` });
        break;
      }
      case "url": {
        try {
          new URL(raw);
          values[key] = raw;
        } catch {
          issues.push({ key, message: `${key} must be a valid URL, got "${raw}"${hint}` });
        }
        break;
      }
      case "enum": {
        if (!rule.values.includes(raw)) {
          issues.push({ key, message: `${key} must be one of ${rule.values.join(", ")}${hint}` });
        } else {
          values[key] = raw;
        }
        break;
      }
    }
  }

  return issues.length > 0
    ? { ok: false, issues }
    : { ok: true, values: values as Values<S> };
}
