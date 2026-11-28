import { test, expect, mountForm, convert, formDataEntries } from './helpers';

/**
 * Compares the library with what the browser itself would submit: new FormData(form).
 *
 * - Every case runs with `includeEmptyValuedElements: true` unless it sets its own options,
 *   because FormData keeps empty values and the library drops them by default.
 * - A case without `expected` must have flat, unique field names. The assertion is then
 *   Object.entries(result) equals [...new FormData(form)], in the same order.
 * - A case with nested names, repeated names, or an option that differs from the browser
 *   on purpose states `expected` and is compared with that instead.
 */
type ConformanceCase = {
  title: string;
  /** Markup that contains exactly one <form id="f">. */
  html: string;
  options?: Record<string, unknown>;
  expected?: unknown;
};

const DEFAULT_OPTIONS = { includeEmptyValuedElements: true };

const cases: ConformanceCase[] = [
  {
    title: 'text input',
    html: '<form id="f"><input type="text" name="a" value="1"></form>',
  },
  {
    title: 'hidden input',
    html: '<form id="f"><input type="hidden" name="token" value="abc"></form>',
  },
  {
    title: 'empty text input',
    html: '<form id="f"><input type="text" name="a" value=""></form>',
  },
  {
    title: 'checked radio in a group',
    html: `<form id="f">
      <input type="radio" name="r" value="1">
      <input type="radio" name="r" value="2" checked>
      <input type="radio" name="r" value="3">
    </form>`,
  },
  {
    title: 'checked checkbox',
    html: '<form id="f"><input type="checkbox" name="c" value="yes" checked></form>',
  },
  {
    title: 'select with a selection',
    html: `<form id="f">
      <select name="s">
        <option value="a">A</option>
        <option value="b" selected>B</option>
      </select>
    </form>`,
  },
  {
    title: 'textarea',
    html: '<form id="f"><textarea name="t">hello</textarea></form>',
  },
  {
    title: 'several field types in document order',
    html: `<form id="f">
      <input type="text" name="first" value="1">
      <textarea name="second">2</textarea>
      <select name="third"><option value="3" selected>3</option></select>
      <input type="hidden" name="fourth" value="4">
    </form>`,
  },
  {
    title: 'field named nodeType (shadows the form property)',
    html: '<form id="f"><input name="nodeType" value="1"></form>',
  },
  {
    title: 'field outside the form with the form attribute',
    html: '<form id="f"><input name="inside" value="1"></form><input name="outside" value="2" form="f">',
  },
  {
    title: 'field inside the form that belongs to another form',
    html: '<form id="f"><input name="own" value="1"><input name="foreign" value="2" form="other"></form><form id="other"></form>',
  },
  {
    title: 'field named querySelectorAll (shadows the form method)',
    html: '<form id="f"><input name="querySelectorAll" value="1"></form>',
  },
  {
    title: 'field named elements (shadows the form property)',
    html: '<form id="f"><input name="elements" value="1"><input name="b" value="2"></form>',
  },
  {
    title: 'field with its own disabled attribute',
    html: '<form id="f"><input name="a" value="1" disabled><input name="b" value="2"></form>',
  },
  {
    title: 'fields inside a disabled fieldset',
    html: `<form id="f">
      <fieldset disabled>
        <input name="a" value="1">
        <select name="s"><option value="x" selected>x</option></select>
      </fieldset>
      <input name="b" value="2">
    </form>`,
  },
  {
    title: 'field inside the first legend of a disabled fieldset',
    html: `<form id="f">
      <fieldset disabled>
        <legend><input name="inLegend" value="1"></legend>
        <input name="a" value="2">
      </fieldset>
    </form>`,
  },
  {
    title: 'button-like inputs (button, reset, image)',
    html: `<form id="f">
      <input name="a" value="1">
      <input type="button" name="b" value="Click">
      <input type="reset" name="r" value="Reset">
      <input type="image" name="img" value="v" alt="">
    </form>`,
  },
  {
    title: 'submit input without a submitter',
    html: '<form id="f"><input name="a" value="1"><input type="submit" name="sub" value="Send"></form>',
  },
  {
    title: 'button elements without a submitter (submit, button, reset)',
    html: `<form id="f">
      <input name="a" value="1">
      <button name="s" value="go">Go</button>
      <button type="button" name="x" value="v">X</button>
      <button type="reset" name="y" value="w">Y</button>
    </form>`,
  },
  {
    title: 'select whose selected option has an empty value and is not first',
    html: `<form id="f">
      <select name="s">
        <option value="a">A</option>
        <option value="" selected>None</option>
      </select>
    </form>`,
  },
  {
    title: 'listbox with nothing selected',
    html: `<form id="f">
      <select name="s" size="3">
        <option value="a">A</option>
        <option value="b">B</option>
      </select>
    </form>`,
    // FormData has no entry for it; with includeEmptyValuedElements the library returns { s: "" }.
    options: {},
  },
  {
    title: 'multiple select with a selected disabled option',
    html: `<form id="f">
      <select name="m" multiple>
        <option value="x" selected disabled>x</option>
        <option value="y" selected>y</option>
      </select>
    </form>`,
    // FormData has the single entry ["m", "y"]; the library returns an array for a multiple select.
    expected: { m: ['y'] },
  },
  {
    title: 'multiple select with a selected option in a disabled optgroup',
    html: `<form id="f">
      <select name="m" multiple>
        <optgroup label="group" disabled><option value="x" selected>x</option></optgroup>
        <option value="y" selected>y</option>
      </select>
    </form>`,
    expected: { m: ['y'] },
  },
  {
    title: 'single select whose selected option is disabled',
    html: `<form id="f">
      <select name="s">
        <option value="a" selected disabled>a</option>
        <option value="b" disabled>b</option>
      </select>
    </form>`,
    // FormData has no entry for it; with includeEmptyValuedElements the library returns { s: "" }.
    options: {},
  },
  {
    title: 'checked checkbox and checked radio with an empty value',
    html: `<form id="f">
      <input type="checkbox" name="c" value="" checked>
      <input type="radio" name="r" value="" checked>
    </form>`,
  },
  {
    title: 'unchecked checkbox and unchecked radio',
    html: `<form id="f">
      <input name="a" value="1">
      <input type="checkbox" name="c" value="x">
      <input type="radio" name="r" value="y">
    </form>`,
    // Deliberate difference from the browser: FormData has no entry for either control,
    // the library reports them as false.
    expected: { a: '1', c: false, r: false },
  },
  {
    title: 'unchecked checkbox group',
    html: `<form id="f">
      <input name="a" value="1">
      <input type="checkbox" name="c" value="x">
      <input type="checkbox" name="c" value="y">
    </form>`,
    // Deliberate difference from the browser: FormData has no entry, the library reports [].
    expected: { a: '1', c: [] },
  },
  {
    title: 'repeated text name',
    html: '<form id="f"><input name="t" value="1"><input name="t" value="2"></form>',
    // FormData repeats the name: ["t","1"], ["t","2"]. The library returns one key with an array.
    expected: { t: ['1', '2'] },
  },
];

test.describe('conformance with FormData', () => {
  for (const c of cases) {
    test(c.title, async ({ page }) => {
      await mountForm(page, c.html);

      const result = await convert(page, '#f', c.options ?? DEFAULT_OPTIONS);

      if (c.expected !== undefined) {
        expect(result).toEqual(c.expected);
        return;
      }

      const browserEntries = await formDataEntries(page, '#f');
      const names = browserEntries.map(([name]) => name);
      // Guard: the FormData comparison is only valid for flat, unique names.
      expect(new Set(names).size, 'case without `expected` must have unique field names').toBe(names.length);
      for (const name of names) {
        expect(name, 'case without `expected` must have flat field names').not.toMatch(/[.[\]]/);
      }

      expect(Object.entries(result as Record<string, unknown>)).toEqual(browserEntries);
    });
  }
});
