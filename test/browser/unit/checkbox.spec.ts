import { test, expect, mountForm, convert } from '../helpers';


test.describe('checkbox', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test('unchecked checkboxes, should return {}', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
          <input type="checkbox" name="single" value="single" />
          <input type="checkbox" name="many[]" value="many 0" />
          <input type="checkbox" name="many[]" value="many 1" />
          <input type="checkbox" name="more[first]" value="more first" />
          <input type="checkbox" name="more[second]" value="more second" />
      `;

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({});
  });

  test('a single checkbox without value attribute, should return the default value "on" as a string.', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
            <input type="checkbox" name="terms" checked/>
      `;

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({
      terms: "on"
    });
  });

  test('two checkboxes with the same name and different values should return the checked element value as an array', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
            <input type="checkbox" name="checkbox" value="first" checked/>
            <input type="checkbox" name="checkbox" value="second"/>
      `;

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({
      checkbox: ["first"]
    });
  });

  test('two checkboxes with the same name and different values, both checked, should return value as an array', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
            <input type="checkbox" name="checkbox" value="first" checked/>
            <input type="checkbox" name="checkbox" value="second" checked/>
      `;

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({
      checkbox: ["first", "second"]
    });
  });

  test('two checkboxes with the same name a.b and different values, both checked, should return value as an array', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
            <input type="checkbox" name="a.b" value="first" checked/>
            <input type="checkbox" name="a.b" value="second" checked/>
      `;

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({
      'a': {
        'b': ["first", "second"]
      }
    });
  });

  test('checkboxes named checkbox[] should return an array of values, by default', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
          <input type="checkbox" name="checkbox[]" value="first" checked />
          <input type="checkbox" name="checkbox[]" value="second" checked />
      `;

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({
      checkbox: ["first", "second"]
    });
  });

  test('checkboxes named checkbox[] should return an array of values, when checkBoxNameWithEmptyBracketsReturnsArray = false', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
          <input type="checkbox" name="checkbox[]" value="first" checked />
          <input type="checkbox" name="checkbox[]" value="second" checked />
      `;

      const formToObject = new __fto.FormToObject($form, { checkBoxNameWithEmptyBracketsReturnsArray: false });
      return formToObject.convertToObj();
    });

    expect(result).toEqual({
      checkbox: {0: "first", 1: "second" }
    });
  });

  test('checkboxes named checkbox[a] and checkbox[b] return an object', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
          <input type="checkbox" name="checkbox[a]" value="a" checked />
          <input type="checkbox" name="checkbox[b]" value="b" checked />
      `;

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({
      checkbox: {"a": "a", "b": "b" }
    });
  });

  test('checkboxes named checkbox.a and checkbox.b return an object', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
          <input type="checkbox" name="checkbox.a" value="a" checked />
          <input type="checkbox" name="checkbox.b" value="b" checked />
      `;

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({
      checkbox: {"a": "a", "b": "b" }
    });
  });

  // Requirement change (4.0.0): includeEmptyValuedElements is honoured for a checked checkbox with an empty value.
  test('checked checkbox with empty value returns "" with includeEmptyValuedElements', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
          <input type="checkbox" name="agree" value="" checked />
      `;

      const formToObject = new __fto.FormToObject($form, { includeEmptyValuedElements: true });
      return formToObject.convertToObj();
    });

    expect(result).toEqual({ agree: '' });
  });

  test('checked checkbox with empty value returns {} by default', async ({ page }) => {
    await mountForm(page, '<form id="f"><input type="checkbox" name="agree" value="" checked></form>');

    expect(await convert(page, '#f')).toEqual({});
  });

  test('unchecked checkbox is not included with includeEmptyValuedElements', async ({ page }) => {
    await mountForm(page, `
      <form id="f">
        <input type="checkbox" name="plain" value="1">
        <input type="checkbox" name="list[]" value="2">
        <input type="checkbox" name="nested[key]" value="3">
      </form>
    `);

    expect(await convert(page, '#f', { includeEmptyValuedElements: true })).toEqual({});
  });

  // A hidden input and a checkbox sharing a name: the idiom used to submit a value for an unchecked box.
  // The two test.fail() cases are fixed by the repeated-names rule of the field-names-and-v4-release plan,
  // which removes the markers.
  test.describe('hidden input and checkbox sharing a name', () => {
    test.fail('hidden then checked checkbox returns both values', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <input type="hidden" name="agree" value="0">
          <input type="checkbox" name="agree" value="1" checked>
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ agree: ['0', '1'] });
    });

    test.fail('checked checkbox then hidden returns both values', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <input type="checkbox" name="agree" value="1" checked>
          <input type="hidden" name="agree" value="0">
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ agree: ['1', '0'] });
    });

    test('hidden then unchecked checkbox returns the hidden value', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <input type="hidden" name="agree" value="0">
          <input type="checkbox" name="agree" value="1">
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ agree: '0' });
    });
  });
});
