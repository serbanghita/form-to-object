import { test, expect, mountForm } from '../helpers';


test.describe('radio', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test.describe('unchecked radios', () => {
    test('searched by a valid element string should return {}', async ({ page }) => {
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

      expect(result).toEqual({});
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

      expect(result).toEqual({});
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
    test('checked radio with empty value returns {} - empty radio values are skipped', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <input type="radio" name="choice" value="" checked />
        `;
        // Even with includeEmptyValuedElements, radio with empty value returns {}
        // because processSingleLevelNode returns early for empty radio values
        const formToObject = new __fto.FormToObject($form, { includeEmptyValuedElements: true });
        return formToObject.convertToObj();
      });

      expect(result).toEqual({});
    });
  });
});
