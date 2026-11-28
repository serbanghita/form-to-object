# form-to-object

[![Tests](https://img.shields.io/github/actions/workflow/status/serbanghita/form-to-object/test.yml?branch=4.x&style=flat-square)](https://github.com/serbanghita/form-to-object/actions/workflows/test.yml)
[![Coverage](https://img.shields.io/codecov/c/gh/serbanghita/form-to-object/4.x?style=flat-square)](https://app.codecov.io/gh/serbanghita/form-to-object/tree/4.x)
[![npm version](https://img.shields.io/npm/v/form_to_object?style=flat-square)](https://www.npmjs.com/package/form_to_object)
[![npm downloads](https://img.shields.io/npm/dm/form_to_object?style=flat-square)](https://www.npmjs.com/package/form_to_object)
[![jsDelivr hits](https://data.jsdelivr.com/v1/package/npm/form_to_object/badge)](https://www.jsdelivr.com/package/npm/form_to_object)

`formToObject()` reads the fields of an HTML form and returns one JavaScript object.
Brackets and dots in the field names give objects and arrays in the result. Examples of such names are `user[address][zip]`, `tags[]` and `customer.address.zip`.

![A form and the object that formToObject returns for it](demo.png)

## Installation

1. Install the [npm package](https://www.npmjs.com/package/form_to_object):

   ```shell
   npm install form_to_object
   ```

2. Import the function:

   ```js
   import formToObject from 'form_to_object';
   // or
   const formToObject = require('form_to_object');
   ```

As an alternative, you can get the script from a CDN. The script adds the global function `formToObject`.

```html
<script src="https://cdn.jsdelivr.net/npm/form_to_object@4.0.0/build/bundle/formToObject.min.js"></script>
```

## Example

```html
<form id="userForm">
  <input name="user[name]" value="Serban">
  <input name="user[tags][]" value="js">
  <input name="user[tags][]" value="html">
  <input type="checkbox" name="newsletter">
</form>
```

```js
formToObject('#userForm');
// or
formToObject(document.getElementById('userForm'));
```

The function returns this object:

```json
{
  "user": {
    "name": "Serban",
    "tags": ["js", "html"]
  },
  "newsletter": false
}
```

## Documentation

* The [documentation](https://serbanghita.github.io/form-to-object/) gives all the rules for field names, checkboxes, radio buttons, options and TypeScript.
* The [changelog](CHANGELOG.md#migration-from-3x) gives the changes from version 3 to version 4. It is necessary to read these changes before you install version 4 in a project that uses version 3.
* [CONTRIBUTING.md](CONTRIBUTING.md) tells you how to do the tests.

## License

[MIT](LICENSE)
