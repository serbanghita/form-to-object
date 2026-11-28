# form-to-object (formToObject.js)
> Convert **HTML forms** with all their **fields** and **values** to **multidimensional JavaScript** objects

![Workflow status](https://img.shields.io/github/actions/workflow/status/serbanghita/formToObject/test.yml?style=flat-square)
![Codecov branch](https://img.shields.io/codecov/c/gh/serbanghita/formToObject.js/v.2.1.0?token=BZRS4v9AWy&style=flat-square)
![npm version](https://img.shields.io/npm/v/form_to_object?style=flat-square)
![npm downloads](https://img.shields.io/npm/dm/form_to_object?style=flat-square)
[![](https://data.jsdelivr.com/v1/package/npm/form_to_object/badge)](https://www.jsdelivr.com/package/npm/form_to_object)

## Install

As a [npm package](https://www.npmjs.com/package/form_to_object):

```shell
npm install form_to_object
```

```js
import formToObject from 'form_to_object';
// or
const formToObject = require('form_to_object');
```

As a JS script:

```html
<!-- Include minified script (~6kb) -->
<script src="build/formToObject.js"></script>

<!-- jsdelivr (CDN) -->
<script src="
https://cdn.jsdelivr.net/npm/form_to_object@3.1.0/build/bundle/formToObject.min.js
"></script>
```

## Example

* Using a CSS selector: `formToObject('#myFormId');`
* Using the actual DOM Node reference: `formToObject(document.getElementById('myFormId'));`

Resulted value:

```json
{
  "saveSettings": "Save",
  "name": "Serban",
  "race": "orc",
  "settings": {
     "input": "keyboard",
     "video": {
        "resolution": "1024x768",
        "vsync": "on"
     }
  }
}
```

Good to know:

1. If `<form>` fields are found, but they lack of `name` attribute property, the result will be `{}` (empty object).
2. If `<form>` contains only `disabled` fields, the result will be `{}` (empty object). If you force `includeDisabledFields` then key:value pairs will be returned. Fields inside a `<fieldset disabled>` are disabled too.
3. A form that is found always returns an object. An empty `<form>` returns `{}`.
4. If the form is not found (non-existing form or invalid selector), `formToObject()` returns `undefined` and logs the reason with `console.log`.
5. Fields come from the form's own control list, so a field outside the `<form>` that points to it with the `form` attribute is included.
6. `<button>` and `<input type="submit">` are included only with `includeSubmitButton`. Inputs of type `button`, `reset` and `image` are never included.
7. An `<input type="number">` whose value is not a number is omitted, because the browser reports its value as `""`.

## Field names

Field names are parsed with one grammar for PHP style brackets and Spring MVC style dots, in any mix.

| Style             | Field names                                              | Result                                                         |
|-------------------|----------------------------------------------------------|----------------------------------------------------------------|
| Flat              | `email`                                                  | `{email: "a@b.c"}`                                             |
| Repeated name     | `tag`, `tag`                                             | `{tag: ["a", "b"]}`                                            |
| Bracket keys      | `user[address][zip]`                                     | `{user: {address: {zip: "10001"}}}`                            |
| Push              | `tags[]`, `tags[]`                                       | `{tags: ["a", "b"]}`                                           |
| Nested push       | `d[x][]`, `d[x][]`                                       | `{d: {x: ["1", "2"]}}`                                         |
| Explicit index    | `items[0][name]`, `items[1][name]`                       | `{items: [{name: "a"}, {name: "b"}]}`                          |
| Array of objects  | `items[][name]`, `items[][qty]`, `items[][name]`, `items[][qty]` | `{items: [{name: "a", qty: "1"}, {name: "b", qty: "2"}]}` |
| Dot path          | `customer.address.zip`                                   | `{customer: {address: {zip: "10001"}}}`                        |
| Indexed dot path  | `items[0].name`, `items[1].name`                         | `{items: [{name: "a"}, {name: "b"}]}`                          |
| Map key           | `attrs['color']`                                         | `{attrs: {color: "red"}}`                                      |

Rules:

* A name with `[]` always gives an array.
* Numeric indexes give an array when they are exactly `0..n-1`, in any order. Otherwise the result is an object: `price[1042]` gives `{price: {1042: "9"}}`.
* Fields that share a name give an array, also when only one of them has a value. With `repeatedNames: 'last'` the last field that has a value wins: `tag`, `tag` gives `{tag: "b"}`.
* With `dotNotation: false` a dot is part of the key: `customer.address.zip` gives `{"customer.address.zip": "10001"}`. Brackets are still parsed.
* When two names conflict, the later field wins: `a` then `a[b]` gives `{a: {b: "2"}}`, and `a[b]` then `a` gives `{a: "1"}`.
* A malformed name (an unbalanced bracket, or an empty segment such as `a..b`) is used as one literal key.

## Checkboxes and radio buttons

A browser submits nothing for a checkbox that is not checked. `formToObject()` reports it, so the result also tells you when the user cleared a field:

| Form                                              | Result                            |
|---------------------------------------------------|-----------------------------------|
| One checkbox `agree` with `value="yes"`, checked  | `{agree: "yes"}`                  |
| The same checkbox without a `value` attribute     | `{agree: "on"}`                   |
| The same checkbox, not checked                    | `{agree: false}`                  |
| Three checkboxes named `devices`, two checked     | `{devices: ["mouse", "keyboard"]}`|
| The same group, one checked                       | `{devices: ["mouse"]}`            |
| The same group, none checked                      | `{devices: []}`                   |
| Radio group `plan`, one option selected           | `{plan: "pro"}`                   |
| Radio group `plan`, no option selected            | `{plan: false}`                   |

A hidden input and a checkbox that share a name (a common way to submit a value for an unchecked box) are two fields with one name: checked gives `{agree: ["0", "1"]}`. With `repeatedNames: 'last'` it gives `{agree: "1"}`.

Disabled checkboxes and radio buttons are left out, like any other disabled field.

## TypeScript

The library includes TypeScript definitions. Use generics to get typed results:

```typescript
import formToObject from 'form_to_object';

// Define your form data interface
interface UserSettingsForm {
  name: string;
  email: string;
  settings: {
    theme: 'light' | 'dark';
    notifications: boolean;
  };
}

// Pass the interface as a generic type parameter
const data = formToObject<UserSettingsForm>('#settingsForm');

if (data) {
  console.log(data.name);           // string
  console.log(data.settings.theme); // 'light' | 'dark'
}
```

A string is always a CSS selector (ID, class, attribute, etc.):

```typescript
// By ID (the # is required: a bare word such as 'myForm' is a tag selector, not an ID)
formToObject('#myForm');

// By class
formToObject('.registration-form');

// By attribute
formToObject('form[data-type="checkout"]');

// By DOM reference
const form = document.querySelector('form') as HTMLFormElement;
formToObject<MyFormData>(form);
```

## Options

| Option name                                 | Default                     | Description                                                                                                                          |
|---------------------------------------------|-----------------------------|--------------------------------------------------------------------------------------------------------------------------------------|
| `includeEmptyValuedElements`                | `boolean` (default `false`) | Return field names as keys with empty value `""` instead of just ignoring them.                                                      |
| `includeSubmitButton`                       | `boolean` (default `false`) | Include `<button>` and `<input type="submit">` fields.                                                                               |
| `includeDisabledFields`                     | `boolean` (default `false`) | Include disabled fields, also the ones inside a `<fieldset disabled>`, and disabled `<option>` elements.                             |
| `repeatedNames`                             | `'array'` or `'last'` (default `'array'`) | What fields that share a name give: an array with all the values, or the value of the last field that has one.         |
| `dotNotation`                               | `boolean` (default `true`)  | A dot in a field name separates keys (`customer.address.zip`). When `false`, a dot is part of the key.                               |


## Browser support

IE 8, Firefox 3.5, Chrome, Safari, Opera 10, every mobile browser.

## Example

![](demo.png)