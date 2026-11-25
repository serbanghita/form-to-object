import { test, expect, mountForm, consoleMessages } from '../helpers';

test.describe('formToObject (index)', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test('returns object for valid form', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.id = 'testForm';
      $form.innerHTML = '<input type="text" name="field" value="test">';
      document.body.appendChild($form);

      return __fto.default('testForm');
    });

    expect(result).toEqual({ field: 'test' });
  });

  test('returns undefined and logs error for invalid selector', async ({ page }) => {
    const messages = consoleMessages(page);

    const result = await page.evaluate(() => {
      return __fto.default('non-existent-form');
    });

    expect(result).toBeUndefined();
    expect(messages).toContain(
      'formToObject ERROR: ' +
      'The <form> DOM element could not be found.'
    );
  });

  test('returns undefined and logs error for empty form', async ({ page }) => {
    const messages = consoleMessages(page);

    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.id = 'emptyForm';
      document.body.appendChild($form);

      return __fto.default('emptyForm');
    });

    expect(result).toBeUndefined();
    expect(messages).toContain(
      'formToObject ERROR: ' +
      'No <form> DOM elements were found. Form is empty.'
    );
  });
});
