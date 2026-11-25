import { test, expect, mountForm } from '../helpers';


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
});
