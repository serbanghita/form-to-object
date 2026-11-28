import { IFormToObjectOptions } from "./types";
/**
 * Check for last numeric key.
 */
export declare function checkForLastNumericKey(o: object): string | undefined;
/**
 * Get last numeric key from an object.
 * @param o object
 * @return int
 */
export declare function getLastIntegerKey(o: object): number;
/**
 * Get the next numeric key (like the index from a PHP array)
 * @param o object
 * @return int
 */
export declare function getNextIntegerKey(o: object): number;
/**
 * Get the real number of properties from an object.
 *
 * @param {object} o
 * @returns {number}
 */
export declare function getObjLength(o: object): number;
export declare const DANGEROUS_KEYS: readonly string[];
export declare function isDangerousKey(key: string): boolean;
/**
 * The option names formToObject() accepts.
 */
export declare const OPTION_KEYS: readonly (keyof IFormToObjectOptions)[];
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
export declare function extend(settings: IFormToObjectOptions, source: IFormToObjectOptions): IFormToObjectOptions;
export declare function forEach<T extends Element>(arr: HTMLCollectionOf<T>, callback: (element: T, index?: number) => void): void;
/**
 * One segment of a parsed field name.
 * - key:   a property name, e.g. `address` in `user[address]` or `user.address`
 * - index: a non-negative integer inside brackets, e.g. `0` in `items[0]`
 * - push:  empty brackets, e.g. `tags[]`
 */
export type KeyToken = {
    kind: 'key';
    name: string;
} | {
    kind: 'index';
    index: number;
} | {
    kind: 'push';
};
export interface ParseFieldNameOptions {
    /** When false, a dot is an ordinary character of a key. Defaults to true. */
    dotNotation?: boolean;
}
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
export declare function parseFieldName(fieldName: string, options?: ParseFieldNameOptions): KeyToken[];
/**
 * The property name a key or index token writes to.
 */
export declare function tokenKey(token: KeyToken): string;
/**
 * Check if a value is a container created while building the result:
 * an object without a prototype. Field values (strings, arrays, FileList) are not containers.
 */
export declare function isContainer(value: unknown): value is Record<string, unknown>;
/**
 * Turn every container whose keys are exactly 0..n-1, in any insertion order, into an array.
 * Any other container stays an object: sparse keys (0 and 2), a single high index (1042),
 * or keys mixed with names (0 and "x"). An empty container becomes an empty array.
 * Values that are not containers are returned as they are.
 */
export declare function convertIndexedObjectsToArrays(value: unknown): unknown;
