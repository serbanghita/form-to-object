import { FieldEntry, HTMLFormField, IFormToObjectOptions, NodeResult, NodeValueResult, FormFieldValue } from "./types";
import { KeyToken } from "./utils";
export declare class FormToObject {
    formSelector: HTMLFormElement | string;
    $form: HTMLFormElement | null;
    $formElements: HTMLFormField[];
    settings: IFormToObjectOptions;
    constructor(selector: string | HTMLFormElement, options?: IFormToObjectOptions);
    /**
     * An HTML <form> can be initialized with a CSS selector string (e.g. '#myForm', '.myForm',
     * 'form[data-id="test"]') or a DOM object reference.
     *
     * A string is always a CSS selector. A bare word such as 'myForm' is a tag selector,
     * not an ID: use '#myForm'.
     */
    initForm(): boolean;
    initFormElements(): boolean;
    convertToObj(): NodeResult;
    /**
     * Read the form fields into entries, in document order.
     *
     * Fields that are never part of the result are left out here and do not count towards a group:
     * fields without a name, disabled fields (unless `includeDisabledFields`), buttons a browser
     * never submits, submit buttons (unless `includeSubmitButton`) and names with a dangerous key.
     *
     * The radios of one radio group become a single entry.
     */
    collectEntries(): FieldEntry[];
    /**
     * The values a field contributes: none, one, or several for a multiple select.
     * An empty value counts only with `includeEmptyValuedElements`.
     */
    getEntryValues(raw: NodeValueResult): FormFieldValue[];
    /**
     * The value of a field as it is written on its own: the only field with its name,
     * or the winner of a group with `repeatedNames: 'last'`.
     *
     * Returns `undefined` when there is nothing to write.
     *
     * With `reportCleared`, an unchecked checkbox and a radio group with nothing selected give `false`,
     * so the result conveys that the user cleared them. A browser submits nothing in that case.
     */
    getSingleValue(entry: FieldEntry, reportCleared: boolean): FormFieldValue | undefined;
    /**
     * The value of a group: two or more fields that share a name.
     *
     * `repeatedNames: 'array'` (default): every value of every field, in document order.
     * A group with no value is absent, except a group made only of checkboxes, which gives `[]`
     * to convey that the user cleared all of them.
     *
     * `repeatedNames: 'last'`: the value of the last field that has one.
     *
     * Returns `undefined` when there is nothing to write.
     */
    getGroupValue(members: FieldEntry[]): FormFieldValue | FormFieldValue[] | undefined;
    /**
     * Write a value at the place the name tokens point to. `undefined` writes nothing.
     */
    writeLeaf(tokens: KeyToken[], value: FormFieldValue | FormFieldValue[] | undefined, result: NodeResult): void;
    /**
     * Write a field whose name has a push (`[]`).
     *
     * When the name ends with the push (`tags[]`), each value is appended to the array.
     * A checkbox or a radio group always creates the array, so an unchecked one gives `[]`.
     * Other fields without a value create nothing, except a multiple select with
     * `includeEmptyValuedElements`.
     *
     * When the push is inside the name (`items[][name]`), the field is written like a field
     * with a unique name.
     */
    writePushEntry(entry: FieldEntry, result: NodeResult): void;
    /**
     * Return the container a non-final token points to, creating it when needed.
     * An existing value that is not a container (e.g. a string written by a field named `a`
     * before a field named `a[b]`) is replaced.
     *
     * A push token followed by a key (`items[][name]`) builds rows the way Rack does:
     * it starts a new element only when the last element already has that key.
     * So `items[][name]`, `items[][qty]`, `items[][name]`, `items[][qty]` gives two rows.
     * Any other push starts a new element.
     */
    descend(container: NodeResult, token: KeyToken, nextToken: KeyToken): NodeResult;
    /**
     * Extract the value from a form field element.
     * Delegates to specialized handlers based on element type.
     */
    getNodeValues($domNode: HTMLFormField): NodeValueResult;
    /**
     * Assign a value to a key of the result.
     * A multiple select with an empty string value is ignored.
     */
    processSingleLevelNode($domNode: HTMLFormField, arr: string[], domNodeValue: FormFieldValue, result: NodeResult): FormFieldValue | void;
}
