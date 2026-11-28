import { test, expect, mountForm, convert } from '../helpers';


test.describe('radio', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test.describe('unchecked radios', () => {
    // Requirement change (4.0.0): a radio group with no option selected gives false, so the result
    // conveys that nothing is selected.
    test('searched by a valid element string should return false for each group', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <input type="radio" name="first" value="First value" />
          <input type="radio" name="second" value="First value" />
          <input type="radio" name="third" value="First value" />
          <input type="radio" name="third" value="Second value" />
          <input type="radio" name="third" value="Third value" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({ first: false, second: false, third: false });
    });

    test('field containing dot (.)', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <input type="radio" name="person.choice" value="First value" />
          <input type="radio" name="person.choice" value="Second value" />
          <input type="radio" name="person.choice" value="Third value" />
          <input type="radio" name="person.choice" value="Forth value" />
          <input type="radio" name="person.choice" value="Fifth value" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      // Requirement change (4.0.0): false at the nested path.
      expect(result).toEqual({ person: { choice: false } });
    });
  });

  test.describe('radio elements checked', () => {
    test('searched by a valid element string should return an object with checked elements', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <input type="radio" name="first" value="First value from first" checked />
          <input type="radio" name="second" value="First value from second" checked="checked" />
          <input type="radio" name="third" value="First value" />
          <input type="radio" name="third" value="Second value" checked />
          <input type="radio" name="third" value="Third value" />
          <!--    // Numeric values-->
          <input type="radio" name="fourth" value="0" checked />
          <input type="radio" name="fourth" value="1" />
          <input type="radio" name="fourth" value="2" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({
        'first': 'First value from first',
        'second': 'First value from second',
        'third': 'Second value',
        'fourth': '0'
      });
    });

    test('field containing dot (.)', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <input type="radio" name="person.choice" value="First value" />
          <input type="radio" name="person.choice" value="Second value" checked />
          <input type="radio" name="person.choice" value="Third value" />
          <input type="radio" name="person.choice" value="Forth value" />
          <input type="radio" name="person.choice" value="Fifth value" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({
        'person': {
          'choice': 'Second value'
        }
      });
    });

  });

  test.describe('radio with empty value', () => {
    // Requirement change (4.0.0): includeEmptyValuedElements is honoured for a checked radio with an empty value.
    test('checked radio with empty value returns "" with includeEmptyValuedElements', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <input type="radio" name="choice" value="" checked />
        `;
        const formToObject = new __fto.FormToObject($form, { includeEmptyValuedElements: true });
        return formToObject.convertToObj();
      });

      expect(result).toEqual({ choice: '' });
    });

    test('checked radio with empty value returns {} by default', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <input type="radio" name="choice" value="" checked />
        `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({});
    });
  });

  test.describe('radio group', () => {
    test('no option selected gives false', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="radio" name="choice" value="a"><input type="radio" name="choice" value="b"></form>');

      expect(await convert(page, '#f')).toEqual({ choice: false });
    });

    test('one option selected gives its value, not an array', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="radio" name="choice" value="a"><input type="radio" name="choice" value="b" checked></form>');

      expect(await convert(page, '#f')).toEqual({ choice: 'b' });
    });

    test('no option selected and all radios disabled is absent', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="radio" name="choice" value="a" disabled><input type="radio" name="choice" value="b" disabled></form>');

      expect(await convert(page, '#f')).toEqual({});
    });

    test('no option selected gives false also with repeatedNames last', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="radio" name="choice" value="a"><input type="radio" name="choice" value="b"></form>');

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({ choice: false });
    });

    test('a push name gives an array with the selected value', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="radio" name="r[]" value="1" checked><input type="radio" name="r[]" value="2"></form>');

      expect(await convert(page, '#f')).toEqual({ r: ['1'] });
    });

    test('a push name with no option selected gives an empty array', async ({ page }) => {
      await mountForm(page, '<form id="f"><input type="radio" name="r[]" value="1"><input type="radio" name="r[]" value="2"></form>');

      expect(await convert(page, '#f')).toEqual({ r: [] });
    });
  });
});
