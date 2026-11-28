import { test, expect, mountForm } from '../helpers';

test.describe('FormToObject internal methods', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test.describe('initFormElements', () => {
    test('returns false when $form is null', async ({ page }) => {
      const value = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = '<input type="text" name="field" value="test">';

        const formToObject = new __fto.FormToObject($form);

        // Manually set $form to null to test the defensive code path
        formToObject.$form = null;

        return formToObject.initFormElements();
      });

      expect(value).toBe(false);
    });
  });

  test.describe('processSingleLevelNode', () => {
    test('returns early for multiple select with empty string value', async ({ page }) => {
      const { returnValue, result } = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <select name="items" multiple>
            <option value="a">A</option>
            <option value="b">B</option>
          </select>
        `;

        const formToObject = new __fto.FormToObject($form);
        const result: ReturnType<typeof formToObject.convertToObj> = Object.create(null);
        const $select = $form.querySelector('select') as HTMLSelectElement;

        // Directly call processSingleLevelNode with empty string to test the defensive path
        const returnValue = formToObject.processSingleLevelNode($select, ['items'], '', result);

        return { returnValue, result };
      });

      // Should return undefined (early return) and not set result
      expect(returnValue).toBeUndefined();
      expect(result).toEqual({});
    });

    test('assigns the value to the key and returns it', async ({ page }) => {
      const { returnValue, result } = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = '<input type="text" name="field" value="test">';

        const formToObject = new __fto.FormToObject($form);
        const result: ReturnType<typeof formToObject.convertToObj> = Object.create(null);
        const $input = $form.querySelector('input') as HTMLInputElement;

        const returnValue = formToObject.processSingleLevelNode($input, ['field'], 'test', result);

        return { returnValue, result };
      });

      expect(returnValue).toBe('test');
      expect(result).toEqual({ field: 'test' });
    });

    test('ignores a dangerous key', async ({ page }) => {
      const { returnValue, result } = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = '<input type="text" name="field" value="test">';

        const formToObject = new __fto.FormToObject($form);
        const result: ReturnType<typeof formToObject.convertToObj> = Object.create(null);
        const $input = $form.querySelector('input') as HTMLInputElement;

        const returnValue = formToObject.processSingleLevelNode($input, ['__proto__'], 'polluted', result);

        return { returnValue, keys: Object.keys(result), result };
      });

      expect(returnValue).toBeUndefined();
      expect(result).toEqual({});
    });
  });
});
