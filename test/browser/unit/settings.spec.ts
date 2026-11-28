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

      expect(keys).not.toContain('debug');
      expect(keys).toContain('includeSubmitButton');
    });
  });

  test.describe('repeatedNames', () => {
    test('last: two text inputs give the last value', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="t" value="1"><input name="t" value="2"></form>');

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({ t: '2' });
    });

    test('last: the last field with a value wins when a later one is empty', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="t" value="1"><input name="t" value=""></form>');

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({ t: '1' });
    });

    test('last: two checked checkboxes give the last value', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="c" value="a" checked><input type="checkbox" name="c" value="b" checked></form>');

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({ c: 'b' });
    });

    test('last: two unchecked checkboxes are absent', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="c" value="a"><input type="checkbox" name="c" value="b"></form>');

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({});
    });

    test('last: hidden plus checked checkbox gives the checkbox value', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="hidden" name="agree" value="0"><input type="checkbox" name="agree" value="1" checked></form>');

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({ agree: '1' });
    });

    test('last: hidden plus unchecked checkbox gives the hidden value', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="hidden" name="agree" value="0"><input type="checkbox" name="agree" value="1"></form>');

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({ agree: '0' });
    });

    test('last: a single unchecked checkbox still gives false', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="agree" value="1"></form>');

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({ agree: false });
    });

    test('last: a name with [] is still an array', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="checkbox" name="c[]" value="a" checked><input type="checkbox" name="c[]" value="b" checked></form>');

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({ c: ['a', 'b'] });
    });

    test('array is the default', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="t" value="1"><input name="t" value="2"></form>');

      expect(await convert(page, '#f', { repeatedNames: 'array' })).toEqual({ t: ['1', '2'] });
      expect(await convert(page, '#f')).toEqual({ t: ['1', '2'] });
    });
  });

  test.describe('dotNotation', () => {
    const html = '<form id="f"><input name="v1.2" value="a"><input name="v1.3[x]" value="b"><input name="customer.address.zip" value="c"></form>';

    test('by default a dot separates keys', async ({ page }) => {
      await mountForm(page, html);

      expect(await convert(page, '#f')).toEqual({
        v1: { 2: 'a', 3: { x: 'b' } },
        customer: { address: { zip: 'c' } },
      });
    });

    test('when false a dot is part of the key and brackets are still parsed', async ({ page }) => {
      await mountForm(page, html);

      expect(await convert(page, '#f', { dotNotation: false })).toEqual({
        'v1.2': 'a',
        'v1.3': { x: 'b' },
        'customer.address.zip': 'c',
      });
    });

    test('when false two fields with the same dotted name are still a group', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="a.b" value="1"><input name="a.b" value="2"></form>');

      expect(await convert(page, '#f', { dotNotation: false })).toEqual({ 'a.b': ['1', '2'] });
    });
  });
});
