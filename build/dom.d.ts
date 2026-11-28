import { HTMLFormField } from "./types";
/**
 * Extract an array with all the DOM fields representing form fields, in document order.
 *
 * For a <form>, the fields come from its `elements` collection, so the `form` attribute is honoured:
 * a field outside the form that points to it is included, a field inside it that points to
 * another form is excluded. `elements` is read through the HTMLFormElement.prototype accessor,
 * because a field named "elements" replaces the form's own property.
 *
 * Any other container (e.g. a <div>) contributes its descendant fields.
 *
 * @param $form
 */
export declare function getAllFormElementsAsArray($form: HTMLFormElement): HTMLFormField[];
/**
 * Check to see if the object is an HTML element node.
 *
 * `nodeType` is read through the Node.prototype accessor, not as a property of the node:
 * a form field named "nodeType" replaces the form's own `nodeType` property.
 * The accessor throws for anything that is not a real DOM node, including look-alike objects.
 *
 * @param {HTMLFormElement | HTMLElement} node
 * @returns {boolean}
 */
export declare function isDomElementNode(node: HTMLElement | null): node is HTMLFormElement;
export declare function isUploadForm($form: HTMLFormElement): boolean;
/**
 * Check if element is a radio input.
 */
export declare function isRadio($domNode: HTMLFormField): boolean;
/**
 * Check if element is a checkbox input.
 */
export declare function isCheckbox($domNode: HTMLFormField): boolean;
/**
 * Check if element is a file input.
 */
export declare function isFileField($domNode: HTMLFormField): boolean;
/**
 * Check if element is a textarea.
 */
export declare function isTextarea($domNode: HTMLFormField): boolean;
/**
 * Check if element is a single select.
 */
export declare function isSelectSimple($domNode: HTMLFormField): boolean;
/**
 * Check if element is a multiple select.
 */
export declare function isSelectMultiple($domNode: HTMLFormField): boolean;
/**
 * Check if element is a submit button.
 */
export declare function isSubmitButton($domNode: HTMLFormField): boolean;
/**
 * Check if element is a button that a browser never submits with the form:
 * <input type="button|reset|image"> or <button type="button|reset">.
 */
export declare function isNonSubmitButton($domNode: HTMLFormField): boolean;
/**
 * Check if a field is disabled, either by its own `disabled` attribute or by an ancestor
 * <fieldset disabled>. The `disabled` property alone does not report the fieldset case.
 * A field inside the first <legend> of a disabled fieldset is not disabled (browser rule).
 */
export declare function isDisabled($domNode: HTMLFormField): boolean;
export declare function isChecked($domNode: HTMLInputElement): boolean;
export declare function isFileList($domNode: HTMLInputElement): boolean;
