import { test, expect, mountForm, convert } from '../helpers';


test.describe('settings', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  // Requirement change (4.0.0): the selectNameWithEmptyBracketsReturnsArray option and its three tests were
  // removed. A name with [] always gives an array (see input.spec.ts and select.spec.ts).
  test.describe('includeDisabledFields and fields disabled by an ancestor fieldset', () => {
    const html = `
      <form id="f">
        <fieldset disabled>
          <legend><input name="inLegend" value="legend"></legend>
          <input name="text" value="1">
          <select name="select"><option value="x" selected>x</option></select>
        </fieldset>
        <input name="enabled" value="2">
      </form>
    `;

    test('by default, fields inside a disabled fieldset are excluded', async ({ page }) => {
      await mountForm(page, html);

      expect(await convert(page, '#f')).toEqual({ inLegend: 'legend', enabled: '2' });
    });

    test('a field inside the first legend of a disabled fieldset is not disabled and is included', async ({ page }) => {
      await mountForm(page, html);

      const result = await convert(page, '#f') as Record<string, unknown>;
      expect(result.inLegend).toBe('legend');
    });

    test('when true, fields inside a disabled fieldset are included', async ({ page }) => {
      await mountForm(page, html);

      expect(await convert(page, '#f', { includeDisabledFields: true })).toEqual({
        inLegend: 'legend',
        text: '1',
        select: 'x',
        enabled: '2',
      });
    });

    test('when true, a field with its own disabled attribute is included', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="own" value="1" disabled></form>');

      expect(await convert(page, '#f', { includeDisabledFields: true })).toEqual({ own: '1' });
    });
  });

  test.describe('unknown options', () => {
    test('options removed in 4.0.0 and other unknown keys are ignored without error', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="a" value="1"><input name="b" value=""></form>');

      const result = await convert(page, '#f', {
        debug: true,
        w3cSuccessfulControlsOnly: true,
        selectNameWithEmptyBracketsReturnsArray: false,
        checkBoxNameWithEmptyBracketsReturnsArray: false,
        anything: 'x',
      });

      expect(result).toEqual({ a: '1' });
    });

    test('unknown keys are not stored in the settings', async ({ page }) => {
      const keys = await page.evaluate(() => {
        const $form = document.createElement('form');
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore testing an option that does not exist
        const formToObject = new __fto.FormToObject($form, { debug: true, includeSubmitButton: true });
        return Object.keys(formToObject.settings).sort();
      });

      expect(keys).toEqual(['includeDisabledFields', 'includeEmptyValuedElements', 'includeSubmitButton']);
    });
  });
});
