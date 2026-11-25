import { test, expect, mountForm } from '../helpers';

test.describe('select', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test('a select element and one valid selected option should return an object', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <select name="select">
            <option value="first">first</option>
            <option value="second" selected>second</option>
            <option value="three">three</option>
        </select>
      `;
      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({'select':'second'});
  });

  test('a select element and no selected options should return the first option value', async ({ page }) => {
    const result = await page.evaluate(() => {
      const $form = document.createElement('form');
      $form.innerHTML = `
        <select name="select">
            <option value="first">first</option>
            <option value="second">second</option>
            <option value="three">three</option>
        </select>
      `;
      const formToObject = new __fto.FormToObject($form);
      return formToObject.convertToObj();
    });

    expect(result).toEqual({'select':'first'});
  });

  test.describe('a select element and no selected options', ()=> {
    // The original suite built this form once in the describe block. Each test gets a fresh page here.
    const formHtml = `
      <select name="select">
          <option value="">--select--</option>
          <option value="first">first</option>
          <option value="second">second</option>
          <option value="third">third</option>
      </select>
    `;

    test('should return {} if the first option is empty', async ({ page }) => {
      const result = await page.evaluate((html) => {
        const $form = document.createElement('form');
        $form.innerHTML = html;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      }, formHtml);

      expect(result).toEqual({});
    });

    test('should return the first option if empty values option is set to true', async ({ page }) => {
      const result = await page.evaluate((html) => {
        const $form = document.createElement('form');
        $form.innerHTML = html;
        const formToObject = new __fto.FormToObject($form, {includeEmptyValuedElements: true});
        return formToObject.convertToObj();
      }, formHtml);

      expect(result).toEqual({'select':''});
    });
  });

  test.describe('multiple select element', () => {
    // The original suite built this form once in the describe block. Each test gets a fresh page here.
    const formHtml = `
      <select name="multiple" multiple data-testid="multiple">
          <option value="">--select--</option>
          <option value="first">first</option>
          <option value="second">second</option>
          <option value="third">third</option>
      </select>
    `;

    test('should return {} when no options are selected', async ({ page }) => {
      const result = await page.evaluate((html) => {
        const $form = document.createElement('form');
        $form.innerHTML = html;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      }, formHtml);

      expect(result).toEqual({});
    });

    test('should return an empty array when no options are selected and includeEmptyValuedElements:true', async ({ page }) => {
      const result = await page.evaluate((html) => {
        const $form = document.createElement('form');
        $form.innerHTML = html;
        const formToObject = new __fto.FormToObject($form, {includeEmptyValuedElements: true});
        return formToObject.convertToObj();
      }, formHtml);

      expect(result).toEqual({'multiple':[]});
    });

    test('should return an array with two elements when two options are selected', async ({ page }) => {
      await page.evaluate((html) => {
        const $form = document.createElement('form');
        $form.innerHTML = html;
        document.body.appendChild($form);
        // Created before the options are selected, as in the original test.
        (window as unknown as { instance: unknown }).instance = new __fto.FormToObject($form);
      }, formHtml);

      await page.locator('[data-testid="multiple"]').selectOption(['second', 'third']);

      const result = await page.evaluate(() => {
        const formToObject = (window as unknown as { instance: InstanceType<typeof __fto.FormToObject> }).instance;
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'multiple':['second', 'third']});
    });

    test('and name contains empty brackets []', async ({ page }) => {
      await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <select id="select" data-testid="select" name="select[]" multiple>
              <option value="a" selected>a</option>
              <option value="b" selected>b</option>
          </select>
        `;
        document.body.appendChild($form);
        // Created before the options are selected, as in the original test.
        (window as unknown as { instance: unknown }).instance = new __fto.FormToObject($form);
      });

      await page.locator('[data-testid="select"]').selectOption(['a', 'b']);

      const result = await page.evaluate(() => {
        const formToObject = (window as unknown as { instance: InstanceType<typeof __fto.FormToObject> }).instance;
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'select':['a', 'b']});
    });
  });

});
