import type { ContentTypeDefinition } from "./contracts";
import { coerceFieldValue } from "./query";

export const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));

const isJson = (value: unknown, seen = new Set<object>()): boolean => {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "object" || seen.has(value)) return false;
  if (!Array.isArray(value) && !isPlainRecord(value)) return false;
  seen.add(value);
  const valid = Object.values(value).every((item) => isJson(item, seen));
  seen.delete(value);
  return valid;
};

export function validateEntryValues(contentType: ContentTypeDefinition, raw: unknown) {
  const errors: string[] = [];
  const values: Record<string, unknown> = {};
  if (!isPlainRecord(raw)) return { errors: ["Expected values object."], values };
  const fields = new Set(contentType.fields.map((field) => field.name));
  for (const key of Object.keys(raw)) {
    if (!fields.has(key)) errors.push(`Unknown field: ${key}.`);
  }
  for (const field of contentType.fields) {
    // Null is an explicit clear. Only an omitted field receives its default.
    const input = Object.hasOwn(raw, field.name) ? raw[field.name] : field.defaultValue ?? null;
    let value: unknown;
    try { value = coerceFieldValue(input, field.type); }
    catch { errors.push(`${field.displayName} has an invalid ${field.type} value.`); continue; }
    if (value === null || value === undefined || value === "") {
      if (field.required) errors.push(`${field.displayName} is required.`);
      Object.defineProperty(values, field.name, { value: value ?? null, enumerable: true, writable: true });
      continue;
    }
    let valid = true;
    switch (field.type) {
      case "text": case "richText": case "markdown": case "enum":
        valid = typeof value === "string";
        if (valid && typeof value === "string") {
          if (field.required && !value.trim()) valid = false;
          if (field.min !== undefined && value.length < field.min) valid = false;
          if (field.max !== undefined && value.length > field.max) valid = false;
          if (field.pattern) {
            try { valid = valid && new RegExp(field.pattern).test(value); } catch { valid = false; }
          }
          if (field.enumValues && !field.enumValues.includes(value)) valid = false;
        }
        break;
      case "number":
        valid = typeof value === "number" && Number.isFinite(value) &&
          (field.min === undefined || value >= field.min) &&
          (field.max === undefined || value <= field.max);
        break;
      case "boolean": valid = typeof value === "boolean"; break;
      case "date": valid = typeof value === "string" && Number.isFinite(Date.parse(value)); break;
      case "json": valid = isJson(value); break;
      case "component": valid = isPlainRecord(value) && isJson(value); break;
      case "dynamicZone": valid = Array.isArray(value) && value.every(isPlainRecord) && isJson(value); break;
      case "relation": case "media":
        valid = typeof value === "string" || (Array.isArray(value) && value.every((id) => typeof id === "string"));
        break;
    }
    if (!valid) errors.push(`${field.displayName} has an invalid ${field.type} value.`);
    else Object.defineProperty(values, field.name, { value: structuredClone(value), enumerable: true, writable: true });
  }
  return { errors, values };
}
