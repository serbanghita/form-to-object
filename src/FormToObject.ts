import {HTMLFormField, IFormToObjectOptions, NodeResult, NodeValueResult, FormFieldValue, FormValue} from "./types";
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
    includeDisabledFields: false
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

    for (let i = 0; i < this.$formElements.length; i++) {
      const $domNode = this.$formElements[i];

      // Skip the element if the 'name' attribute is empty.
      // Skip the 'disabled' elements, including the ones disabled by an ancestor <fieldset disabled>.
      // Skip the non-selected radio and checkbox elements.
      if (
        !$domNode.name ||
        $domNode.name === '' ||
        (isDisabled($domNode) && !this.settings.includeDisabledFields) ||
        ((isRadio($domNode) || isCheckbox($domNode)) && !isChecked($domNode as HTMLInputElement))
      ) {
        continue;
      }

      // Buttons are excluded here, before any value handler runs, so an excluded button
      // can never be written as an empty string by `includeEmptyValuedElements`.
      // Skip the buttons a browser never submits (button, reset, image).
      // Skip the submit buttons, unless the settings ask for them.
      if (
        isNonSubmitButton($domNode) ||
        (isSubmitButton($domNode) && !this.settings.includeSubmitButton)
      ) {
        continue;
      }

      // Get the final processed domNode value.
      const domNodeValue = this.getNodeValues($domNode);

      // Exclude empty valued nodes if the settings allow it.
      // A handler returns `false` for "no value"; a checked radio or checkbox with value=""
      // returns the empty string. Both are empty values.
      if ((domNodeValue === false || domNodeValue === '') && !this.settings.includeEmptyValuedElements) {
        continue;
      }

      // Extract all possible keys. A name with a dangerous key gives no tokens and is skipped.
      const tokens = parseFieldName($domNode.name);
      if (tokens.length === 0) {
        continue;
      }

      this.writeValue($domNode, tokens, (domNodeValue !== false ? domNodeValue : ''), result);
    }

    // Objects whose keys are exactly 0..n-1 become arrays. The root always stays an object.
    const keys = Object.keys(result);
    for (let i = 0; i < keys.length; i++) {
      result[keys[i]] = convertIndexedObjectsToArrays(result[keys[i]]) as FormValue;
    }

    return result;
  }

  /**
   * Write the value of a field at the place its name tokens point to.
   *
   * Every token but the last selects (or creates) a container. The last token receives the value:
   * a push (`[]`) appends it, a key or an index assigns it.
   */
  public writeValue(
    $domNode: HTMLFormField,
    tokens: KeyToken[],
    value: FormFieldValue,
    result: NodeResult
  ): void {
    let container = result;
    for (let i = 0; i < tokens.length - 1; i++) {
      container = this.descend(container, tokens[i], tokens[i + 1]);
    }

    const last = tokens[tokens.length - 1];
    if (last.kind === 'push') {
      // A field with several values (multiple select) appends each of them.
      const values = Array.isArray(value) ? value : [value];
      for (let i = 0; i < values.length; i++) {
        container[getNextIntegerKey(container)] = values[i];
      }
      return;
    }

    this.processSingleLevelNode($domNode, [tokenKey(last)], value, container);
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

  public processSingleLevelNode(
    $domNode: HTMLFormField,
    arr: string[],
    domNodeValue: FormFieldValue,
    result: NodeResult
  ): FormFieldValue | number | void {
    // Get the last remaining key.
    const key = arr[0];
    if (isDangerousKey(key)) {
      return;
    }

    // Only checked radios and checkboxes reach this point (convertToObj skips the unchecked ones),
    // and an empty value reaches it only when `includeEmptyValuedElements` is set.
    if (isRadio($domNode)) {
      result[key] = domNodeValue;
      return domNodeValue;
    }

    // Checkboxes are a special case.
    // We have to grab each checked values
    // and put them into an array.
    if (isCheckbox($domNode)) {
      if (this.formElementHasSiblings($domNode)) {
        if (!result[key]) {
          result[key] = [];
        }
        return (result[key] as FormFieldValue[]).push(domNodeValue);
      } else {
        result[key] = domNodeValue;
      }
    }

    // Multiple select is a special case.
    // We have to grab each selected option and put them into an array.
    if (isSelectMultiple($domNode)) {
      if (domNodeValue !== '') {
        result[key] = domNodeValue;
      } else {
        return;
      }
    }

    // Fallback or other cases that don't
    // need special treatment of the value.
    result[key] = domNodeValue;

    return domNodeValue;
  }

  public formElementHasSiblings($domNode: HTMLFormField): boolean {
    const name = $domNode.name;
    return Array.prototype.filter.call(this.$formElements, (input: HTMLFormField) => input.name === name).length > 1;
  }
}
