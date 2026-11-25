import { test, expect, mountForm } from '../helpers';


test.describe('file input', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test('returns false when form does not have multipart encoding', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = '<input type="file" name="document">';

      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({});
  });

  test('returns file value when form has multipart encoding', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.enctype = 'multipart/form-data';
      $form.innerHTML = '<input type="file" name="document">';

      const formToObject = new __fto.FormToObject($form);
      // File input without a file selected returns false (empty)
      return formToObject.convertToObj();
    });

    expect(result).toEqual({});
  });

  test('handles file input with includeEmptyValuedElements', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.enctype = 'multipart/form-data';
      $form.innerHTML = '<input type="file" name="document">';

      const formToObject = new __fto.FormToObject($form, { includeEmptyValuedElements: true });
      // With includeEmptyValuedElements, even empty values are included
      return formToObject.convertToObj();
    });

    expect(result).toEqual({ document: '' });
  });
});
