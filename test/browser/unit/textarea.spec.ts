import { test, expect, mountForm } from '../helpers';


test.describe('textarea', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test('should return an object', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <textarea name="textarea">textarea</textarea>
      `;
      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({'textarea':'textarea'});
  });

  test('field named a.b should return an object', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <textarea name="a.b">textarea</textarea>
      `;
      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({
      'a': {
        'b': 'textarea'
      }
    });
  });

  test('should return {} when the field has no value', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <textarea name="textarea"></textarea>
      `;
      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({});
  });

  test('should return field name with empty value when the field has no value and includeEmptyValuedElements: true', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <textarea name="textarea"></textarea>
      `;
      const formToObject = new __fto.FormToObject($form, {includeEmptyValuedElements: true});
      return formToObject.convertToObj();
    });

    expect(result).toEqual({'textarea': ''});
  });
});
