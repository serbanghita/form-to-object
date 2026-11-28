import { test, expect, mountForm, convert } from '../helpers';


test.describe('checkbox', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  // Requirement change (4.0.0): unchecked checkboxes are reported, so the result conveys that the user
  // cleared them: false for a checkbox with a unique name, [] for a group and for a name with [].
  test('unchecked checkboxes, should return false for a single one and [] for a group', async ({ page }) => {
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

    expect(result).toEqual({ single: false, many: [], more: { first: false, second: false } });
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

  // Requirement change (4.0.0): the checkBoxNameWithEmptyBracketsReturnsArray option and its test were removed.
  // A name with [] always gives an array.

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

  // Requirement change (4.0.0): see 'unchecked checkboxes' above. includeEmptyValuedElements does not change it.
  test('unchecked checkboxes give false or [] also with includeEmptyValuedElements', async ({ page }) => {
    await mountForm(page, `
      <form id="f">
        <input type="checkbox" name="plain" value="1">
        <input type="checkbox" name="list[]" value="2">
        <input type="checkbox" name="nested[key]" value="3">
      </form>
    `);

    expect(await convert(page, '#f', { includeEmptyValuedElements: true })).toEqual({ plain: false, list: [], nested: { key: false } });
  });

  // A hidden input and a checkbox sharing a name: the idiom used to submit a value for an unchecked box.
  // Two fields share the name, so the result is always an array (repeatedNames: 'array', the default).
  test.describe('hidden input and checkbox sharing a name', () => {
    test('hidden then checked checkbox returns both values', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <input type="hidden" name="agree" value="0">
          <input type="checkbox" name="agree" value="1" checked>
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ agree: ['0', '1'] });
    });

    test('checked checkbox then hidden returns both values', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <input type="checkbox" name="agree" value="1" checked>
          <input type="hidden" name="agree" value="0">
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ agree: ['1', '0'] });
    });

    // Requirement change (4.0.0): array or scalar is decided by the number of fields with the name, not by
    // how many have a value.
    test('hidden then unchecked checkbox returns the hidden value in an array', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <input type="hidden" name="agree" value="0">
          <input type="checkbox" name="agree" value="1">
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ agree: ['0'] });
    });
  });

  test.describe('checkbox groups (fields sharing a name)', () => {
    const group = (checked: string[]) => `
      <form id="f">
        <input type="checkbox" name="preferences[input][devices]" value="mouse" ${checked.indexOf('mouse') !== -1 ? 'checked' : ''}>
        <input type="checkbox" name="preferences[input][devices]" value="keyboard" ${checked.indexOf('keyboard') !== -1 ? 'checked' : ''}>
        <input type="checkbox" name="preferences[input][devices]" value="touch" ${checked.indexOf('touch') !== -1 ? 'checked' : ''}>
      </form>
    `;

    test('a bracketed name shared by several checkboxes gives an array of the checked values', async ({ page }) => {
      await mountForm(page, group(['mouse', 'keyboard']));

      expect(await convert(page, '#f')).toEqual({ preferences: { input: { devices: ['mouse', 'keyboard'] } } });
    });

    test('with one checked it is still an array', async ({ page }) => {
      await mountForm(page, group(['mouse']));

      expect(await convert(page, '#f')).toEqual({ preferences: { input: { devices: ['mouse'] } } });
    });

    test('with none checked it is an empty array', async ({ page }) => {
      await mountForm(page, group([]));

      expect(await convert(page, '#f')).toEqual({ preferences: { input: { devices: [] } } });
    });

    test('two unchecked checkboxes with a plain name give an empty array', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="c" value="a"><input type="checkbox" name="c" value="b"></form>');

      expect(await convert(page, '#f')).toEqual({ c: [] });
    });

    test('two unchecked disabled checkboxes are absent', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="c" value="a" disabled><input type="checkbox" name="c" value="b" disabled></form>');

      expect(await convert(page, '#f')).toEqual({});
    });

    test('a disabled checkbox does not count towards the group', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="c" value="a" disabled><input type="checkbox" name="c" value="b" checked></form>');

      expect(await convert(page, '#f')).toEqual({ c: 'b' });
    });

    test('a text input and an unchecked checkbox sharing a name, both without a value, are absent', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="c" value=""><input type="checkbox" name="c" value="b"></form>');

      expect(await convert(page, '#f')).toEqual({});
    });
  });

  test.describe('a single checkbox (unique name)', () => {
    test('unchecked gives false', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="agree" value="yes"></form>');

      expect(await convert(page, '#f')).toEqual({ agree: false });
    });

    test('checked gives the content of its value attribute', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="agree" value="yes" checked></form>');

      expect(await convert(page, '#f')).toEqual({ agree: 'yes' });
    });

    test('checked without a value attribute gives the browser default "on"', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="agree" checked></form>');

      expect(await convert(page, '#f')).toEqual({ agree: 'on' });
    });

    test('unchecked and disabled is absent', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="agree" value="yes" disabled></form>');

      expect(await convert(page, '#f')).toEqual({});
    });

    test('unchecked with a nested name gives false at that path', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="more[first]" value="1"></form>');

      expect(await convert(page, '#f')).toEqual({ more: { first: false } });
    });

    test('unchecked with a push name gives an empty array', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="list[]" value="1"></form>');

      expect(await convert(page, '#f')).toEqual({ list: [] });
    });
  });
});
