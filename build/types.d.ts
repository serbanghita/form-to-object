export interface Window {
    FileList: FileList | null;
    formToObject: IFormToObject;
}
type IFormToObject = (selector: HTMLFormElement | string, options?: IFormToObjectOptions) => Record<string, never>;
export type HTMLFormField = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement;
export interface IFormToObjectOptions {
    includeEmptyValuedElements?: boolean;
    includeSubmitButton?: boolean;
    includeDisabledFields?: boolean;
    /**
     * What fields that share a name produce.
     * 'array' (default): one key with all the values, in document order.
     * 'last': the value of the last field that has one.
     */
    repeatedNames?: 'array' | 'last';
    /**
     * When true (default), a dot in a field name separates keys: `customer.address.zip`.
     * When false, a dot is an ordinary character of a key. Brackets are parsed in both cases.
     */
    dotNotation?: boolean;
}
export interface IDefine {
    (arg: () => unknown): unknown;
    amd: unknown;
}
export interface IModule {
    exports: IFormToObject;
}
/**
 * Represents a single form field value.
 * Can be a string, FileList (for file inputs), an array of strings (for multi-select/checkboxes),
 * or `false` for a checkbox that is not checked and for a radio group with nothing selected.
 */
export type FormFieldValue = string | FileList | string[] | false;
/**
 * Represents a form value that can be nested.
 * Used for multi-level field names like "settings[video][resolution]".
 */
export type FormValue = FormFieldValue | FormValueObject | FormValueArray;
export interface FormValueObject {
    [key: string]: FormValue;
}
export type FormValueArray = FormValue[];
/**
 * Represents the result of converting a form to an object.
 * Supports arbitrary nesting for complex form structures.
 */
export type NodeResult = {
    [key: string | number]: FormValue | NodeResult;
};
/**
 * The value returned from getNodeValues - either a valid value or false if empty/invalid.
 */
export type NodeValueResult = string | string[] | FileList | false;
/**
 * One segment of a parsed field name: a key, a numeric index, or a push (empty brackets).
 * Defined here, not in utils, because types.d.ts is published and must not import internal files.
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
/**
 * A form field as read by convertToObj: its parsed name and the values it contributes.
 * The radios of one radio group are a single entry.
 */
export interface FieldEntry {
    /** The parsed field name. */
    tokens: KeyToken[];
    /** The key path that identifies fields sharing a name, or null when the name has a push ([]). */
    path: string | null;
    kind: 'checkbox' | 'radio' | 'other';
    /** For a checkbox: it is checked. For a radio group: one option is selected. */
    checked: boolean;
    /** What the value handler returned; `false` when there is no value. */
    raw: NodeValueResult;
    /** The values the field contributes: none, one, or several for a multiple select. */
    values: FormFieldValue[];
}
export {};
