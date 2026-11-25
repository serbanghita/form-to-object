import {HTMLFormField} from "./types";

// Element kinds are detected with `localName`, which is lowercase in HTML and in XHTML documents.
// `nodeName` is uppercase in HTML documents only.
const FIELD_TAG_NAMES = ['input', 'textarea', 'select', 'button'];
const FIELD_SELECTOR = FIELD_TAG_NAMES.join(', ');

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
export function getAllFormElementsAsArray($form: HTMLFormElement): HTMLFormField[] {
  let controls: ArrayLike<Element>;
  try {
    const elementsGetter = Object.getOwnPropertyDescriptor(HTMLFormElement.prototype, 'elements')?.get;
    // Throws when $form is not a <form>.
    controls = elementsGetter?.call($form) as HTMLFormControlsCollection;
  } catch {
    // Only forms have named property access, so other containers are never shadowed.
    // The prototype call keeps a single way of querying.
    return Array.prototype.slice.call(Element.prototype.querySelectorAll.call($form, FIELD_SELECTOR));
  }

  // `elements` also lists fieldset, object and output: keep the field tags only.
  return Array.prototype.filter.call(controls, (control: Element) => {
    return FIELD_TAG_NAMES.indexOf(control.localName) !== -1;
  });
}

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
export function isDomElementNode(node: HTMLElement | null): node is HTMLFormElement {
  if (node === null || typeof node !== 'object') {
    return false;
  }
  try {
    const nodeTypeGetter = Object.getOwnPropertyDescriptor(Node.prototype, 'nodeType')?.get;
    return nodeTypeGetter !== undefined && nodeTypeGetter.call(node) === 1;
  } catch {
    return false;
  }
}

export function isUploadForm($form: HTMLFormElement): boolean {
  return Boolean($form.enctype && $form.enctype === 'multipart/form-data');
}

/**
 * Check if element is a radio input.
 */
export function isRadio($domNode: HTMLFormField): boolean {
  return $domNode.localName === 'input' && ($domNode as HTMLInputElement).type === 'radio';
}

/**
 * Check if element is a checkbox input.
 */
export function isCheckbox($domNode: HTMLFormField): boolean {
  return $domNode.localName === 'input' && ($domNode as HTMLInputElement).type === 'checkbox';
}

/**
 * Check if element is a file input.
 */
export function isFileField($domNode: HTMLFormField): boolean {
  return $domNode.localName === 'input' && ($domNode as HTMLInputElement).type === 'file';
}

/**
 * Check if element is a textarea.
 */
export function isTextarea($domNode: HTMLFormField): boolean {
  return $domNode.localName === 'textarea';
}

/**
 * Check if element is a single select.
 */
export function isSelectSimple($domNode: HTMLFormField): boolean {
  return $domNode.localName === 'select' && $domNode.type === 'select-one';
}

/**
 * Check if element is a multiple select.
 */
export function isSelectMultiple($domNode: HTMLFormField): boolean {
  return $domNode.localName === 'select' && $domNode.type === 'select-multiple';
}

/**
 * Check if element is a submit button.
 */
export function isSubmitButton($domNode: HTMLFormField): boolean {
  return ($domNode.localName === 'button' || $domNode.localName === 'input') && $domNode.type === 'submit';
}

/**
 * Check if element is a button that a browser never submits with the form:
 * <input type="button|reset|image"> or <button type="button|reset">.
 */
export function isNonSubmitButton($domNode: HTMLFormField): boolean {
  if ($domNode.localName === 'input') {
    return $domNode.type === 'button' || $domNode.type === 'reset' || $domNode.type === 'image';
  }
  if ($domNode.localName === 'button') {
    return $domNode.type !== 'submit';
  }
  return false;
}

/**
 * Check if a field is disabled, either by its own `disabled` attribute or by an ancestor
 * <fieldset disabled>. The `disabled` property alone does not report the fieldset case.
 * A field inside the first <legend> of a disabled fieldset is not disabled (browser rule).
 */
export function isDisabled($domNode: HTMLFormField): boolean {
  return Element.prototype.matches.call($domNode, ':disabled');
}

export function isChecked($domNode: HTMLInputElement): boolean {
  return $domNode.checked;
}

export function isFileList($domNode: HTMLInputElement): boolean {
  return (window.FileList && ($domNode.files instanceof window.FileList));
}
