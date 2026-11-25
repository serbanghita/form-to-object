import { test, expect, mountForm, convert, formDataEntries, consoleMessages } from './helpers';

test.describe('harness', () => {
  test('mounts a form, converts it and reads the browser FormData', async ({ page }) => {
    await mountForm(page, '<form id="f"><input name="a" value="1"></form>');

    expect(await convert(page, '#f')).toEqual({ a: '1' });
    expect(await formDataEntries(page, '#f')).toEqual([['a', '1']]);
  });

  test('exposes library internals as the __fto global', async ({ page }) => {
    await mountForm(page, '');

    const types = await page.evaluate(() => [typeof __fto.FormToObject, typeof __fto.default, typeof __fto.isRadio]);
    expect(types).toEqual(['function', 'function', 'function']);
  });

  test('returns the string "undefined" and collects the console message when the form is missing', async ({ page }) => {
    const messages = consoleMessages(page);
    await mountForm(page, '');

    expect(await convert(page, 'missing')).toBe('undefined');
    expect(messages).toEqual(['formToObject ERROR: The <form> DOM element could not be found.']);
  });
});
