import {FieldEntry, HTMLFormField, IFormToObjectOptions, NodeResult, NodeValueResult, FormFieldValue, FormValue} from "./types";
import {
  getAllFormElementsAsArray,
  isCheckbox,
  isChecked,
  isDisabled,
  isDomElementNode,
  isFileField,
  isNonSubmitButton,
  isRadio,
  isSelectMultiple,
  isSelectSimple,
  isSubmitButton,
  isTextarea
} from "./dom";
import {
  convertIndexedObjectsToArrays,
  extend,
  isContainer,
  isDangerousKey,
  getLastIntegerKey,
  getNextIntegerKey,
  getObjLength,
  KeyToken,
  parseFieldName,
  tokenKey
} from "./utils";
import {
  getRadioValue,
  getCheckboxValue,
  getFileValue,
  getTextareaValue,
  getSelectSimpleValue,
  getSelectMultipleValue,
  getSubmitButtonValue,
  getInputValue
} from "./handlers";

export class FormToObject {
  public formSelector: HTMLFormElement | string = '';
  public $form: HTMLFormElement | null = null;
  public $formElements: HTMLFormField[] = [];

  public settings: IFormToObjectOptions = {
    includeEmptyValuedElements: false,
    /**
     * It doesn't make sense to include submit buttons,
     * but if the use-case requires, we keep this option open.
     */
    includeSubmitButton: false,
    /**
     * By default, we don't include key:value pair from disabled fields.
     */
    includeDisabledFields: false,
    /**
     * What fields that share a name produce: 'array' (all values) or 'last' (the last value).
     */
    repeatedNames: 'array',
    /**
     * A dot in a field name separates keys (Spring MVC style): name="customer.address.zip".
     */
    dotNotation: true
  };

  constructor(selector: string | HTMLFormElement, options?: IFormToObjectOptions) {
    // Assign the current form reference.
    if (!selector) {
      throw new Error('No selector was passed.')
    }

    // The form reference is always the first parameter of the method.
    // Eg: formToObject('#myForm')
    this.formSelector = selector;

    // Override current settings.
    // Eg. formToObject('#myForm', {mySetting: true})
    if (typeof options !== 'undefined' && getObjLength(options) > 0) {
      extend(this.settings, options);
    }

    if (!this.initForm()) {
      throw new Error('The <form> DOM element could not be found.')
    }

    // A form without convertible fields is valid: it converts to an empty object.
    this.initFormElements();
  }

  /**
   * An HTML <form> can be initialized with a CSS selector string (e.g. '#myForm', '.myForm',
   * 'form[data-id="test"]') or a DOM object reference.
   *
   * A string is always a CSS selector. A bare word such as 'myForm' is a tag selector,
   * not an ID: use '#myForm'.
   */
  public initForm(): boolean {
    if (typeof this.formSelector === 'string') {
      let element: Element | null;
      try {
        element = document.querySelector(this.formSelector);
      } catch (err: unknown) {
        if (
          (err instanceof Error && err.name === 'SyntaxError') ||
          (typeof err === 'object' && err !== null && (err as { name?: string }).name === 'SyntaxError')
        ) {
          return false;
        }
        throw err;
      }
      if (isDomElementNode(element as HTMLElement | null)) {
        this.$form = element as HTMLFormElement;
        return true;
      }
      return false;
    }

    if (isDomElementNode(this.formSelector as HTMLElement | null)) {
      this.$form = this.formSelector as HTMLFormElement;
      return true;
    }

    return false;
  }

  // Set the elements we need to parse.
  public initFormElements(): boolean {
    if (!this.$form) {
      return false;
    }
    this.$formElements = getAllFormElementsAsArray(this.$form);
    return true;
  }

  public convertToObj(): NodeResult {
    const result: NodeResult = Object.create(null);
    const entries = this.collectEntries();

    // Fields that resolve to the same key path form a group. The number of fields in a group,
    // not the number of values, decides between an array and a scalar.
    const groupSizes: Record<string, number> = Object.create(null);
    const groupSeen: Record<string, number> = Object.create(null);
    for (let i = 0; i < entries.length; i++) {
      const path = entries[i].path;
      if (path !== null) {
        groupSizes[path] = (groupSizes[path] || 0) + 1;
      }
    }

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];

      // A name with a push ([]) has no fixed path: every field appends.
      if (entry.path === null) {
        this.writePushEntry(entry, result);
        continue;
      }

      if (groupSizes[entry.path] === 1) {
        this.writeLeaf(entry.tokens, this.getSingleValue(entry, true), result);
        continue;
      }

      // The group is written once, at the position of its last field.
      groupSeen[entry.path] = (groupSeen[entry.path] || 0) + 1;
      if (groupSeen[entry.path] === groupSizes[entry.path]) {
        const members: FieldEntry[] = [];
        for (let j = 0; j < entries.length; j++) {
          if (entries[j].path === entry.path) {
            members.push(entries[j]);
          }
        }
        this.writeLeaf(entry.tokens, this.getGroupValue(members), result);
      }
    }

    // Objects whose keys are exactly 0..n-1 become arrays. The root always stays an object.
    const keys = Object.keys(result);
    for (let i = 0; i < keys.length; i++) {
      result[keys[i]] = convertIndexedObjectsToArrays(result[keys[i]]) as FormValue;
    }

    return result;
  }

  /**
   * Read the form fields into entries, in document order.
   *
   * Fields that are never part of the result are left out here and do not count towards a group:
   * fields without a name, disabled fields (unless `includeDisabledFields`), buttons a browser
   * never submits, submit buttons (unless `includeSubmitButton`) and names with a dangerous key.
   *
   * The radios of one radio group become a single entry.
   */
  public collectEntries(): FieldEntry[] {
    const entries: FieldEntry[] = [];
    const radioGroups: Record<string, FieldEntry> = Object.create(null);

    for (let i = 0; i < this.$formElements.length; i++) {
      const $domNode = this.$formElements[i];

      // Skip the element if the 'name' attribute is empty.
      // Skip the 'disabled' elements, including the ones disabled by an ancestor <fieldset disabled>.
      if (
        !$domNode.name ||
        $domNode.name === '' ||
        (isDisabled($domNode) && !this.settings.includeDisabledFields)
      ) {
        continue;
      }

      // Skip the buttons a browser never submits (button, reset, image).
      // Skip the submit buttons, unless the settings ask for them.
      if (
        isNonSubmitButton($domNode) ||
        (isSubmitButton($domNode) && !this.settings.includeSubmitButton)
      ) {
        continue;
      }

      // Extract all possible keys. A name with a dangerous key gives no tokens and is skipped.
      const tokens = parseFieldName($domNode.name, { dotNotation: this.settings.dotNotation });
      if (tokens.length === 0) {
        continue;
      }

      let hasPush = false;
      const keys: string[] = [];
      for (let j = 0; j < tokens.length; j++) {
        hasPush = hasPush || tokens[j].kind === 'push';
        keys.push(tokenKey(tokens[j]));
      }

      const isToggle = isRadio($domNode) || isCheckbox($domNode);
      const checked = isToggle && isChecked($domNode as HTMLInputElement);
      const raw: NodeValueResult = (isToggle && !checked) ? false : this.getNodeValues($domNode);

      const entry: FieldEntry = {
        tokens: tokens,
        path: hasPush ? null : keys.join('\u0000'),
        kind: isRadio($domNode) ? 'radio' : (isCheckbox($domNode) ? 'checkbox' : 'other'),
        checked: checked,
        raw: raw,
        // An unchecked checkbox or radio contributes no value, also with `includeEmptyValuedElements`.
        values: (isToggle && !checked) ? [] : this.getEntryValues(raw)
      };

      if (entry.kind === 'radio') {
        // One entry per radio group. The selected radio, if any, provides the value.
        const group = radioGroups[$domNode.name];
        if (group) {
          if (checked) {
            group.checked = true;
            group.raw = entry.raw;
            group.values = entry.values;
          }
          continue;
        }
        radioGroups[$domNode.name] = entry;
      }

      entries.push(entry);
    }

    return entries;
  }

  /**
   * The values a field contributes: none, one, or several for a multiple select.
   * An empty value counts only with `includeEmptyValuedElements`.
   */
  public getEntryValues(raw: NodeValueResult): FormFieldValue[] {
    if (Array.isArray(raw)) {
      return raw;
    }
    if (raw === false || raw === '') {
      return this.settings.includeEmptyValuedElements ? [''] : [];
    }
    return [raw];
  }

  /**
   * The value of a field as it is written on its own: the only field with its name,
   * or the winner of a group with `repeatedNames: 'last'`.
   *
   * Returns `undefined` when there is nothing to write.
   *
   * With `reportCleared`, an unchecked checkbox and a radio group with nothing selected give `false`,
   * so the result conveys that the user cleared them. A browser submits nothing in that case.
   */
  public getSingleValue(entry: FieldEntry, reportCleared: boolean): FormFieldValue | undefined {
    if (entry.kind !== 'other') {
      if (!entry.checked) {
        return reportCleared ? false : undefined;
      }
      return entry.values.length ? entry.values[0] : undefined;
    }

    // A multiple select keeps its own array, also when it is empty (`includeEmptyValuedElements`).
    if (Array.isArray(entry.raw)) {
      return entry.raw;
    }

    return entry.values.length ? entry.values[0] : undefined;
  }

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
  public getGroupValue(members: FieldEntry[]): FormFieldValue | FormFieldValue[] | undefined {
    if (this.settings.repeatedNames === 'last') {
      for (let i = members.length - 1; i >= 0; i--) {
        const value = this.getSingleValue(members[i], false);
        if (typeof value !== 'undefined' && !(Array.isArray(value) && value.length === 0)) {
          return value;
        }
      }
      return undefined;
    }

    let values: FormFieldValue[] = [];
    let onlyCheckboxes = true;
    for (let i = 0; i < members.length; i++) {
      values = values.concat(members[i].values);
      onlyCheckboxes = onlyCheckboxes && members[i].kind === 'checkbox';
    }

    if (values.length > 0 || onlyCheckboxes) {
      return values;
    }
    return undefined;
  }

  /**
   * Write a value at the place the name tokens point to. `undefined` writes nothing.
   */
  public writeLeaf(
    tokens: KeyToken[],
    value: FormFieldValue | FormFieldValue[] | undefined,
    result: NodeResult
  ): void {
    if (typeof value === 'undefined') {
      return;
    }

    let container = result;
    for (let i = 0; i < tokens.length - 1; i++) {
      container = this.descend(container, tokens[i], tokens[i + 1]);
    }

    container[tokenKey(tokens[tokens.length - 1])] = value as FormValue;
  }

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
  public writePushEntry(entry: FieldEntry, result: NodeResult): void {
    const tokens = entry.tokens;
    const last = tokens[tokens.length - 1];

    if (last.kind !== 'push') {
      this.writeLeaf(tokens, this.getSingleValue(entry, true), result);
      return;
    }

    if (entry.values.length === 0 && entry.kind === 'other' && !Array.isArray(entry.raw)) {
      return;
    }

    let container = result;
    for (let i = 0; i < tokens.length - 1; i++) {
      container = this.descend(container, tokens[i], tokens[i + 1]);
    }
    for (let i = 0; i < entry.values.length; i++) {
      container[getNextIntegerKey(container)] = entry.values[i] as FormValue;
    }
  }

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
  public descend(container: NodeResult, token: KeyToken, nextToken: KeyToken): NodeResult {
    if (token.kind === 'push') {
      if (nextToken.kind === 'key') {
        const lastElement = container[getLastIntegerKey(container)];
        if (
          isContainer(lastElement) &&
          !Object.prototype.hasOwnProperty.call(lastElement, nextToken.name)
        ) {
          return lastElement as NodeResult;
        }
      }

      const next: NodeResult = Object.create(null);
      container[getNextIntegerKey(container)] = next;
      return next;
    }

    const key = tokenKey(token);
    const existing = container[key];
    if (isContainer(existing)) {
      return existing as NodeResult;
    }

    const created: NodeResult = Object.create(null);
    container[key] = created;
    return created;
  }

  /**
   * Extract the value from a form field element.
   * Delegates to specialized handlers based on element type.
   */
  public getNodeValues($domNode: HTMLFormField): NodeValueResult {
    if (isRadio($domNode)) {
      return getRadioValue($domNode as HTMLInputElement);
    }

    if (isCheckbox($domNode)) {
      return getCheckboxValue($domNode as HTMLInputElement);
    }

    if (isFileField($domNode)) {
      return getFileValue($domNode as HTMLInputElement, this.$form);
    }

    if (isTextarea($domNode)) {
      return getTextareaValue($domNode as HTMLTextAreaElement);
    }

    if (isSelectSimple($domNode)) {
      return getSelectSimpleValue(
        $domNode as HTMLSelectElement,
        this.settings.includeDisabledFields ?? false
      );
    }

    if (isSelectMultiple($domNode)) {
      return getSelectMultipleValue(
        $domNode as HTMLSelectElement,
        this.settings.includeEmptyValuedElements ?? false,
        this.settings.includeDisabledFields ?? false
      );
    }

    if (isSubmitButton($domNode)) {
      return getSubmitButtonValue(
        $domNode as HTMLButtonElement,
        this.settings.includeSubmitButton ?? false
      );
    }

    // Fallback for generic input types (text, email, number, etc.)
    return getInputValue(
      $domNode as HTMLInputElement,
      this.settings.includeEmptyValuedElements ?? false
    );
  }

  /**
   * Assign a value to a key of the result.
   * A multiple select with an empty string value is ignored.
   */
  public processSingleLevelNode(
    $domNode: HTMLFormField,
    arr: string[],
    domNodeValue: FormFieldValue,
    result: NodeResult
  ): FormFieldValue | void {
    // Get the last remaining key.
    const key = arr[0];
    if (isDangerousKey(key)) {
      return;
    }

    // Multiple select is a special case: its value is an array, never an empty string.
    if (isSelectMultiple($domNode) && domNodeValue === '') {
      return;
    }

    result[key] = domNodeValue;

    return domNodeValue;
  }
}
