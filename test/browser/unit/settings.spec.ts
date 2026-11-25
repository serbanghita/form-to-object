import { test, expect, mountForm, convert } from '../helpers';


test.describe('settings', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test.describe('selectNameWithEmptyBracketsReturnsArray', () => {
    test('when true, should return "multiple" key and array as value', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $formEl = document.createElement('form');
        const $formInner = document.createElement('div');
        $formInner.innerHTML = `
      <select name="multiple[]" multiple>
          <option value="a" selected>a</option>
          <option value="b" selected>b</option>
      </select>
      `;
        $formEl.appendChild($formInner);

        const formToObject = new __fto.FormToObject($formEl, { selectNameWithEmptyBracketsReturnsArray: true });
        const result = formToObject.convertToObj();
        return result;
      });

      expect(result).toEqual({"multiple": ["a", "b"]});
    });

    test('when false, should return "multiple" key and multi-array as value', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $formEl = document.createElement('form');
        const $formInner = document.createElement('div');
        $formInner.innerHTML = `
      <select name="multiple[]" multiple>
          <option value="a" selected>a</option>
          <option value="b" selected>b</option>
      </select>
      `;
        $formEl.appendChild($formInner);

        const formToObject = new __fto.FormToObject($formEl, { selectNameWithEmptyBracketsReturnsArray: false });
        const result = formToObject.convertToObj();
        return result;
      });

      expect(result).toEqual({"multiple": [["a", "b"]]});
    });

    // Note: this is a forced example.
    test('when false, should return "multiple" key and multi-arrays as value', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $formEl = document.createElement('form');
        const $formInner = document.createElement('div');
        $formInner.innerHTML = `
      <select name="multiple[]" multiple>
          <option value="a" selected>a</option>
          <option value="b" selected>b</option>
      </select>
      <select name="multiple[]" multiple>
          <option value="c" selected>c</option>
          <option value="d" selected>d</option>
      </select>
      `;
        $formEl.appendChild($formInner);

        const formToObject = new __fto.FormToObject($formEl, { selectNameWithEmptyBracketsReturnsArray: false });
        const result = formToObject.convertToObj();
        return result;
      });

      expect(result).toEqual({"multiple": [["a", "b"], ["c", "d"]]});
    });

  });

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
});
