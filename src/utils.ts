import {IFormToObjectOptions} from "./types";

/**
 * Check for last numeric key.
 */
export function checkForLastNumericKey(o: object): string | undefined {
  if (!o || typeof o !== 'object') {
    return;
  }

  return Object.keys(o).filter(function (elem) {
    return !isNaN(parseInt(elem, 10));
  }).splice(-1)[0];
}

/**
 * Get last numeric key from an object.
 * @param o object
 * @return int
 */
export function getLastIntegerKey(o: object) {
  const lastKeyIndex = checkForLastNumericKey(o);
  if (typeof lastKeyIndex === 'string') {
    return parseInt(lastKeyIndex, 10);
  } else {
    return 0;
  }
}

/**
 * Get the next numeric key (like the index from a PHP array)
 * @param o object
 * @return int
 */
export function getNextIntegerKey(o: object): number {
  const lastKeyIndex = checkForLastNumericKey(o);
  if (typeof lastKeyIndex === 'string') {
    return parseInt(lastKeyIndex, 10) + 1;
  } else {
    return 0;
  }
}

/**
 * Get the real number of properties from an object.
 *
 * @param {object} o
 * @returns {number}
 */
export function getObjLength(o: object): number {

  if (typeof o !== 'object' || o === null) {
    return 0;
  }

  let l = 0;
  let k;

  if (typeof Object.keys === 'function') {
    l = Object.keys(o).length;
  } else {
    for (k in o) {
      if (Object.prototype.hasOwnProperty.call(o, k)) {
        l++;
      }
    }
  }

  return l;
}

export const DANGEROUS_KEYS: readonly string[] = Object.freeze(['__proto__', 'constructor', 'prototype'] as const);

export function isDangerousKey(key: string): boolean {
  return typeof key === 'string' && DANGEROUS_KEYS.indexOf(key) !== -1;
}

/**
 * The option names formToObject() accepts.
 */
export const OPTION_KEYS: readonly (keyof IFormToObjectOptions)[] = Object.freeze([
  'includeEmptyValuedElements',
  'includeSubmitButton',
  'includeDisabledFields',
  'repeatedNames'
] as const);

/**
 * Copy the known options from source to settings.
 * Keys that are not options are ignored, so a removed option passed from plain JavaScript
 * does nothing, and prototype pollution keys can never be copied.
 * An option set to undefined keeps the current setting.
 *
 * @param {IFormToObjectOptions} settings
 * @param  {IFormToObjectOptions} source The object with new properties that we want to add the destination.
 * @return {IFormToObjectOptions}
 */
export function extend(settings: IFormToObjectOptions, source: IFormToObjectOptions): IFormToObjectOptions {
  const target = settings as Record<string, unknown>;
  const values = source as Record<string, unknown>;
  for (let i = 0; i < OPTION_KEYS.length; i++) {
    const key = OPTION_KEYS[i];
    if (Object.prototype.hasOwnProperty.call(values, key) && typeof values[key] !== 'undefined') {
      target[key] = values[key];
    }
  }
  return settings;
}

// Iteration through collections. Compatible with IE.
export function forEach<T extends Element>(arr: HTMLCollectionOf<T>, callback: (element: T, index?: number) => void) {
  return Array.prototype.forEach.call(arr, callback);
}

/**
 * One segment of a parsed field name.
 * - key:   a property name, e.g. `address` in `user[address]` or `user.address`
 * - index: a non-negative integer inside brackets, e.g. `0` in `items[0]`
 * - push:  empty brackets, e.g. `tags[]`
 */
export type KeyToken =
  | { kind: 'key'; name: string }
  | { kind: 'index'; index: number }
  | { kind: 'push' };

export interface ParseFieldNameOptions {
  /** When false, a dot is an ordinary character of a key. Defaults to true. */
  dotNotation?: boolean;
}

const INDEX_PATTERN = /^(0|[1-9][0-9]*)$/;

/**
 * Parse a field name into key tokens, with one grammar for PHP style brackets
 * (`user[address][zip]`, `tags[]`, `items[0][name]`) and Spring MVC style dots
 * (`customer.address.zip`), in any mix (`items[0].name`):
 *
 *   ident ( '.' ident | '[' key? ']' )*
 *
 * - Quotes around a bracket key are stripped: `attrs['color']` gives the key `color`.
 * - A dot segment is always a key, also when numeric: `a.0.b`.
 * - A malformed name (unbalanced bracket, empty segment such as `a..b`, text right after `]`)
 *   is one literal key.
 * - A name with a dangerous segment (`__proto__`, `constructor`, `prototype`) gives `[]`,
 *   so the field is skipped.
 */
export function parseFieldName(fieldName: string, options?: ParseFieldNameOptions): KeyToken[] {
  const dotNotation = !options || options.dotNotation !== false;
  const tokens = tokenizeFieldName(fieldName, dotNotation) || [{ kind: 'key', name: fieldName }];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.kind === 'key' && isDangerousKey(token.name)) {
      return [];
    }
  }

  return tokens;
}

/**
 * Returns the tokens of a well-formed field name, or null when the name is malformed.
 */
function tokenizeFieldName(fieldName: string, dotNotation: boolean): KeyToken[] | null {
  const tokens: KeyToken[] = [];
  const length = fieldName.length;
  let position = 0;

  // Reads an identifier: every character up to the next '[' (or '.' with dot notation).
  // A stray ']' or an empty identifier makes the name malformed.
  const readIdent = (): string | null => {
    const start = position;
    while (position < length) {
      const char = fieldName.charAt(position);
      if (char === '[' || (dotNotation && char === '.')) {
        break;
      }
      if (char === ']') {
        return null;
      }
      position++;
    }
    return position > start ? fieldName.slice(start, position) : null;
  };

  const first = readIdent();
  if (first === null) {
    return null;
  }
  tokens.push({ kind: 'key', name: first });

  while (position < length) {
    const char = fieldName.charAt(position);

    if (char === '.') {
      // Only reached with dot notation: without it readIdent consumes the dot.
      position++;
      const ident = readIdent();
      if (ident === null) {
        return null;
      }
      tokens.push({ kind: 'key', name: ident });
      continue;
    }

    if (char === '[') {
      const end = fieldName.indexOf(']', position);
      if (end === -1) {
        return null;
      }
      let key = fieldName.slice(position + 1, end);
      if (key.indexOf('[') !== -1) {
        return null;
      }
      position = end + 1;

      if (key === '') {
        tokens.push({ kind: 'push' });
        continue;
      }

      const quote = key.charAt(0);
      if (key.length >= 2 && (quote === '"' || quote === "'") && key.charAt(key.length - 1) === quote) {
        key = key.slice(1, -1);
        tokens.push({ kind: 'key', name: key });
      } else if (INDEX_PATTERN.test(key)) {
        tokens.push({ kind: 'index', index: parseInt(key, 10) });
      } else {
        tokens.push({ kind: 'key', name: key });
      }
      continue;
    }

    // Any other character here follows a closing bracket: malformed.
    return null;
  }

  return tokens;
}

/**
 * The property name a key or index token writes to.
 */
export function tokenKey(token: KeyToken): string {
  if (token.kind === 'key') {
    return token.name;
  }
  return token.kind === 'index' ? String(token.index) : '[]';
}

/**
 * Check if a value is a container created while building the result:
 * an object without a prototype. Field values (strings, arrays, FileList) are not containers.
 */
export function isContainer(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === null;
}

/**
 * Turn every container whose keys are exactly 0..n-1, in any insertion order, into an array.
 * Any other container stays an object: sparse keys (0 and 2), a single high index (1042),
 * or keys mixed with names (0 and "x"). An empty container becomes an empty array.
 * Values that are not containers are returned as they are.
 */
export function convertIndexedObjectsToArrays(value: unknown): unknown {
  if (!isContainer(value)) {
    return value;
  }

  const keys = Object.keys(value);
  for (let i = 0; i < keys.length; i++) {
    value[keys[i]] = convertIndexedObjectsToArrays(value[keys[i]]);
  }

  const items: unknown[] = [];
  for (let i = 0; i < keys.length; i++) {
    // A key such as "01" or "x" is not the canonical form of an index.
    if (!Object.prototype.hasOwnProperty.call(value, String(i))) {
      return value;
    }
    items.push(value[String(i)]);
  }

  return items;
}
