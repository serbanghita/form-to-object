---
title: Documentation
---

# Documentation of formToObject

This page gives the full data about `formToObject()`, version 4.
For the installation and a short example, refer to the [README](https://github.com/serbanghita/form-to-object#readme).
For the changes from version 3, refer to the [changelog](https://github.com/serbanghita/form-to-object/blob/4.x/CHANGELOG.md#migration-from-3x).

Contents:

* [Function](#function)
* [Example](#example)
* [Field names](#field-names)
* [Fields with the same name](#fields-with-the-same-name)
* [Checkboxes and radio buttons](#checkboxes-and-radio-buttons)
* [Fields that the result does not include](#fields-that-the-result-does-not-include)
* [Options](#options)
* [TypeScript](#typescript)
* [Script and browsers](#script-and-browsers)

## Function

```js
formToObject(form, options);
```

`formToObject()` reads the fields of one HTML form and returns one JavaScript object.

| Parameter | Description                                                                            |
|-----------|----------------------------------------------------------------------------------------|
| `form`    | A CSS selector (a string) or the `<form>` element.                                     |
| `options` | An object that contains options. This parameter is not necessary. Refer to [Options](#options). |

The function returns one of these values:

* If the function finds the form, it returns an object. For a form that has no fields, the object is `{}`.
* If the function does not find the form, it returns `undefined`. The function also writes the cause to the console.

A string is always a CSS selector. Thus `'#myForm'` finds the element that has the ID `myForm`, but `'myForm'` does not find it.

```js
// The ID of the form
formToObject('#myForm');

// A class of the form
formToObject('.registration-form');

// An attribute of the form
formToObject('form[data-type="checkout"]');

// The element
formToObject(document.querySelector('form'));
```

## Example

```html
<form id="settingsForm">
  <input name="settings[player][name]" value="serbanghita">
  <select name="settings[player][race]">
    <option value="human">human</option>
    <option value="orc" selected>orc</option>
  </select>
  <textarea name="settings[player][description]">This is a description.</textarea>

  <input type="radio" name="settings[input]" value="mouse">
  <input type="radio" name="settings[input]" value="keyboard" checked>
  <input type="radio" name="settings[input]" value="touch">

  <select name="settings[video][resolution]">
    <option value="1280 x 720">1280 x 720</option>
    <option value="1920 x 1080" selected>1920 x 1080</option>
  </select>
  <input type="checkbox" name="settings[video][vertical_sync]" checked>
</form>
```

`formToObject('#settingsForm')` returns this object:

```json
{
  "settings": {
    "player": {
      "name": "serbanghita",
      "race": "orc",
      "description": "This is a description."
    },
    "input": "keyboard",
    "video": {
      "resolution": "1920 x 1080",
      "vertical_sync": "on"
    }
  }
}
```

## Field names

The name of a field gives the position of its value in the result.
A name can contain brackets (PHP syntax), dots (Spring MVC syntax), or brackets and dots together.

| Syntax            | Field names                                                      | Result                                                    |
|-------------------|------------------------------------------------------------------|-----------------------------------------------------------|
| No brackets or dots | `email`                                                        | `{email: "a@b.c"}`                                        |
| Same name         | `tag`, `tag`                                                     | `{tag: ["a", "b"]}`                                       |
| Bracket keys      | `user[address][zip]`                                             | `{user: {address: {zip: "10001"}}}`                       |
| Empty brackets    | `tags[]`, `tags[]`                                               | `{tags: ["a", "b"]}`                                      |
| Key, then empty brackets | `d[x][]`, `d[x][]`                                        | `{d: {x: ["1", "2"]}}`                                    |
| Numeric index     | `items[0][name]`, `items[1][name]`                               | `{items: [{name: "a"}, {name: "b"}]}`                     |
| Array of objects  | `items[][name]`, `items[][qty]`, `items[][name]`, `items[][qty]` | `{items: [{name: "a", qty: "1"}, {name: "b", qty: "2"}]}` |
| Dots              | `customer.address.zip`                                           | `{customer: {address: {zip: "10001"}}}`                   |
| Index, then a dot | `items[0].name`, `items[1].name`                                 | `{items: [{name: "a"}, {name: "b"}]}`                     |
| Key in quotation marks | `attrs['color']`                                            | `{attrs: {color: "red"}}`                                 |

These rules apply:

* A name that contains `[]` always gives an array.
* Numeric indexes give an array only when they are all the numbers from `0` to `n-1`. The sequence of the fields is not important.
* Other numeric indexes give an object. For example, `price[1042]` gives `{price: {1042: "9"}}`.
* With `dotNotation: false`, a dot is a part of the key. For example, `customer.address.zip` gives `{"customer.address.zip": "10001"}`. The function continues to parse the brackets.
* When 2 names do not agree, the function uses the last field. Thus `a` then `a[b]` gives `{a: {b: "2"}}`, and `a[b]` then `a` gives `{a: "1"}`.
* The function uses an incorrect name as one key, with no change. A name is incorrect when a bracket has no pair, or when a part of the name is empty (`a..b`).
* The function ignores a field if its name contains the key `__proto__`, `constructor` or `prototype`. This rule prevents prototype pollution.

## Fields with the same name

Fields that have the same name are a group, and a group gives an array.

| Form                                         | Result              |
|----------------------------------------------|---------------------|
| 2 text inputs with the name `tag`          | `{tag: ["a", "b"]}` |
| The same inputs, but only the first has a value | `{tag: ["a"]}`   |
| The same inputs, but the 2 inputs are empty       | `{}`                |
| The same inputs with `repeatedNames: 'last'` | `{tag: "b"}`        |

These rules apply:

* The number of fields in the group makes the decision, not the number of values. Thus a group always gives an array, also when only one field has a value.
* If no field in the group has a value, the result does not include the key. A group of checkboxes is different. Refer to [Checkboxes and radio buttons](#checkboxes-and-radio-buttons).
* With `repeatedNames: 'last'`, a group gives the value of the last field that has a value.
* A `<select multiple>` in a group adds each selected option to the array of the group.
* A group does not include the fields that the function ignores, for example disabled fields.
* The radio buttons that have the same name are one field, not a group.

## Checkboxes and radio buttons

A browser sends no data for a checkbox that is not checked.
`formToObject()` gives a value for such a checkbox. Thus the result also shows that the user removed a selection.

| Form                                                 | Result                             |
|------------------------------------------------------|------------------------------------|
| One checkbox with the name `agree` and `value="yes"`, checked | `{agree: "yes"}`          |
| The same checkbox without a `value` attribute        | `{agree: "on"}`                    |
| The same checkbox, not checked                       | `{agree: false}`                   |
| 3 checkboxes with the name `devices`, 2 checked | `{devices: ["mouse", "keyboard"]}` |
| The same group, one checked                          | `{devices: ["mouse"]}`             |
| The same group, none checked                         | `{devices: []}`                    |
| Radio buttons with the name `plan`, one selected     | `{plan: "pro"}`                    |
| Radio buttons with the name `plan`, none selected    | `{plan: false}`                    |

These rules apply:

* The value of a checked checkbox is the text of its `value` attribute.
* The option `includeEmptyValuedElements` does not change the values `false` and `[]`.
* The function ignores disabled checkboxes and disabled radio buttons. The same rule applies to all other disabled fields.

Some forms have a hidden input and a checkbox with the same name. The hidden input gives a value when the checkbox is not checked.
These 2 fields are a group. When the checkbox is checked, the result is `{agree: ["0", "1"]}`.
With `repeatedNames: 'last'`, the result is `{agree: "1"}`.

## Fields that the result does not include

The function ignores these fields:

* A field that has no `name` attribute.
* A disabled field, and a field in a `<fieldset disabled>`. The option `includeDisabledFields` changes this rule.
* A field with an empty value. The option `includeEmptyValuedElements` changes this rule.
* A `<button>` and an `<input type="submit">`. The option `includeSubmitButton` changes this rule.
* An `<input>` of the type `button`, `reset` or `image`. No option changes this rule.
* A selected `<option>` that is disabled. The option `includeDisabledFields` changes this rule.
* An `<input type="number">` with a value that is not a number. The browser gives `""` as the value of such a field.
* An `<input type="file">` in a form that does not have `enctype="multipart/form-data"`.

The function gets the fields from the list of controls of the form.
Thus the result includes a field that is not in the `<form>` element but has a `form` attribute with the ID of the form.

## Options

| Option                       | Type                   | Default   | Description                                                                                  |
|------------------------------|------------------------|-----------|----------------------------------------------------------------------------------------------|
| `includeEmptyValuedElements` | `boolean`              | `false`   | The result includes the fields that have an empty value. Their value is `""`.                |
| `includeSubmitButton`        | `boolean`              | `false`   | The result includes `<button>` and `<input type="submit">` fields.                           |
| `includeDisabledFields`      | `boolean`              | `false`   | The result includes disabled fields, fields in a `<fieldset disabled>`, and disabled `<option>` elements. |
| `repeatedNames`              | `'array'` or `'last'`  | `'array'` | The value that a group of fields with the same name gives: an array of all the values, or the last value. |
| `dotNotation`                | `boolean`              | `true`    | A dot in a field name is between 2 keys. When the option is `false`, a dot is a part of the key. |

The function ignores the keys that are not in this table.

```js
formToObject('#myForm', { includeEmptyValuedElements: true, repeatedNames: 'last' });
```

## TypeScript

The package includes the TypeScript types. You can give the type of the result as a generic type parameter.

```typescript
import formToObject from 'form_to_object';

interface UserSettingsForm {
  name: string;
  email: string;
  // A checkbox that has its own name gives its value or false.
  newsletter: string | false;
  settings: {
    theme: 'light' | 'dark';
  };
}

const data = formToObject<UserSettingsForm>('#settingsForm');

if (data) {
  console.log(data.name);           // string
  console.log(data.settings.theme); // 'light' | 'dark'
}
```

The type of the options is `IFormToObjectOptions`. An option that is not in the [Options](#options) table causes a type error.

## Script and browsers

The script is a UMD bundle of approximately 9 kB (3.5 kB with gzip). It adds the global function `formToObject`.

```html
<!-- From the npm package -->
<script src="node_modules/form_to_object/build/bundle/formToObject.min.js"></script>

<!-- From jsDelivr (CDN) -->
<script src="https://cdn.jsdelivr.net/npm/form_to_object@4.0.0/build/bundle/formToObject.min.js"></script>
```

The library operates in these browsers: Chrome, Edge, Firefox and Safari.
The library does not operate in Internet Explorer, because the bundle is ES2015 code.
The tests of the library use Chromium.
