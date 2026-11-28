import { test, expect, mountForm } from '../helpers';


/**
 * Unexpected situations tests.
 */

test.describe('unexpected', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });


  // Requirement change (4.0.0): fields that share a name give an array (repeatedNames: 'array', the default).
  test('two duplicate elements should return one key with both values in an array', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <input type="text" name="text" value="first">
        <input type="text" name="text" value="second">
      `;

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({ text: ['first', 'second'] });
  });

  test('one input element without name attribute should return {}', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
          <input type="text" value="4111111111111111">
      `;

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({});
  });

  test('one field without "type" attribute should return key and value', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <input name="text" value="text">
      `;
      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({ text:'text' });
  });

  test('one field with "disabled" attribute should return {}', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <input name="text" value="text" disabled>
      `;
      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({});
  });

  test('one field with "disabled" attribute, with includeDisabledFields: true, should return key:value pair', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <input name="text" value="text" disabled>
      `;
      const formToObject = new __fto.FormToObject($form, {includeDisabledFields: true});
      return formToObject.convertToObj();
    });

    expect(result).toEqual({'text': 'text'});
  });

  test('one field with no value should return {}', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <input name="text">
      `;
      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({});
  });

  test('one field with no value, with includeEmptyValuedElements: true, should return key:value', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <input name="text">
      `;
      const formToObject = new __fto.FormToObject($form, {includeEmptyValuedElements: true});
      return formToObject.convertToObj();
    });

    expect(result).toEqual({'text': ''});
  });

  test('input with name "__proto__" should not create __proto__ key or pollute prototype', async ({ page }) => {
    const { obj, hasOwnKey, polluted } = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <input name="__proto__" value="polluted">
      `;
      const formToObject = new __fto.FormToObject($form);
      const obj = formToObject.convertToObj();
      return {
        obj,
        hasOwnKey: Object.prototype.hasOwnProperty.call(obj, '__proto__'),
        polluted: ({} as Record<string, unknown>).polluted,
      };
    });

    expect(obj).toEqual({});
    expect(hasOwnKey).toBe(false);
    expect(polluted).toBeUndefined();
  });

  test('input with name "__proto__.polluted" should not create __proto__ key or pollute prototype', async ({ page }) => {
    const { obj, hasOwnKey, polluted } = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <input name="__proto__.polluted" value="yes">
      `;
      const formToObject = new __fto.FormToObject($form);
      const obj = formToObject.convertToObj();
      return {
        obj,
        hasOwnKey: Object.prototype.hasOwnProperty.call(obj, '__proto__'),
        polluted: ({} as Record<string, unknown>).polluted,
      };
    });

    expect(obj).toEqual({});
    expect(hasOwnKey).toBe(false);
    expect(polluted).toBeUndefined();
  });

  test('input with name "constructor.prototype.polluted" should not create constructor key or pollute prototype', async ({ page }) => {
    const { obj, hasOwnKey, polluted } = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <input name="constructor.prototype.polluted" value="yes">
      `;
      const formToObject = new __fto.FormToObject($form);
      const obj = formToObject.convertToObj();
      return {
        obj,
        hasOwnKey: Object.prototype.hasOwnProperty.call(obj, 'constructor'),
        polluted: ({} as Record<string, unknown>).polluted,
      };
    });

    expect(obj).toEqual({});
    expect(hasOwnKey).toBe(false);
    expect(polluted).toBeUndefined();
  });

  test('input with name "user[__proto__][polluted]" should not create __proto__ key or pollute prototype', async ({ page }) => {
    const { obj, polluted } = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <input name="user[__proto__][polluted]" value="yes">
      `;
      const formToObject = new __fto.FormToObject($form);
      const obj = formToObject.convertToObj();
      return {
        obj,
        polluted: ({} as Record<string, unknown>).polluted,
      };
    });

    expect(obj).toEqual({});
    expect(polluted).toBeUndefined();
  });

});

