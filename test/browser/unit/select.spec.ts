import { test, expect, mountForm, convert } from '../helpers';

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


  test.describe('a single select never falls back to its first option', () => {
    const emptyOptionSelected = `
      <form id="f">
        <select name="s">
          <option value="a">A</option>
          <option value="" selected>None</option>
        </select>
      </form>
    `;
    const listboxNothingSelected = `
      <form id="f">
        <select name="s" size="3">
          <option value="a">A</option>
          <option value="b">B</option>
        </select>
      </form>
    `;

    test('a selected option with an empty value that is not first is omitted', async ({ page }) => {
      await mountForm(page, emptyOptionSelected);

      expect(await convert(page, '#f')).toEqual({});
    });

    test('a selected option with an empty value that is not first returns "" with includeEmptyValuedElements', async ({ page }) => {
      await mountForm(page, emptyOptionSelected);

      expect(await convert(page, '#f', { includeEmptyValuedElements: true })).toEqual({ s: '' });
    });

    test('a listbox with nothing selected is omitted', async ({ page }) => {
      await mountForm(page, listboxNothingSelected);

      expect(await convert(page, '#f')).toEqual({});
    });

    test('a listbox with nothing selected returns "" with includeEmptyValuedElements', async ({ page }) => {
      await mountForm(page, listboxNothingSelected);

      expect(await convert(page, '#f', { includeEmptyValuedElements: true })).toEqual({ s: '' });
    });

    test('a select without options is omitted', async ({ page }) => {
      await mountForm(page, '<form id="f"><select name="s"></select></form>');

      expect(await convert(page, '#f')).toEqual({});
    });
  });

  test.describe('disabled options', () => {
    const multipleWithDisabledOption = `
      <form id="f">
        <select name="m" multiple>
          <option value="x" selected disabled>x</option>
          <option value="y" selected>y</option>
        </select>
      </form>
    `;
    const multipleWithDisabledOptgroup = `
      <form id="f">
        <select name="m" multiple>
          <optgroup label="group" disabled>
            <option value="x" selected>x</option>
          </optgroup>
          <option value="y" selected>y</option>
        </select>
      </form>
    `;
    const singleWithDisabledOption = `
      <form id="f">
        <select name="s">
          <option value="a" selected disabled>a</option>
          <option value="b" disabled>b</option>
        </select>
      </form>
    `;

    test('a selected disabled option of a multiple select is left out', async ({ page }) => {
      await mountForm(page, multipleWithDisabledOption);

      expect(await convert(page, '#f')).toEqual({ m: ['y'] });
    });

    test('a selected option inside a disabled optgroup is left out', async ({ page }) => {
      await mountForm(page, multipleWithDisabledOptgroup);

      expect(await convert(page, '#f')).toEqual({ m: ['y'] });
    });

    test('a single select whose selected option is disabled is omitted', async ({ page }) => {
      await mountForm(page, singleWithDisabledOption);

      expect(await convert(page, '#f')).toEqual({});
    });

    test('with includeDisabledFields, disabled options of a multiple select are included', async ({ page }) => {
      await mountForm(page, multipleWithDisabledOption);

      expect(await convert(page, '#f', { includeDisabledFields: true })).toEqual({ m: ['x', 'y'] });
    });

    test('with includeDisabledFields, options of a disabled optgroup are included', async ({ page }) => {
      await mountForm(page, multipleWithDisabledOptgroup);

      expect(await convert(page, '#f', { includeDisabledFields: true })).toEqual({ m: ['x', 'y'] });
    });

    test('with includeDisabledFields, the disabled selected option of a single select is included', async ({ page }) => {
      await mountForm(page, singleWithDisabledOption);

      expect(await convert(page, '#f', { includeDisabledFields: true })).toEqual({ s: 'a' });
    });
  });

  test.describe('multiple select sharing its name with another field', () => {
    const html = (selected: string) => `
      <form id="f">
        <input type="hidden" name="t" value="0">
        <select name="t" multiple>
          <option value="a" ${selected}>a</option>
          <option value="b" ${selected}>b</option>
        </select>
      </form>
    `;

    test('each selected option enters the group array', async ({ page }) => {
      await mountForm(page, html('selected'));

      expect(await convert(page, '#f')).toEqual({ t: ['0', 'a', 'b'] });
    });

    test('with nothing selected only the other field is in the array', async ({ page }) => {
      await mountForm(page, html(''));

      expect(await convert(page, '#f')).toEqual({ t: ['0'] });
    });

    test('with repeatedNames last the last field with a value wins, here the select with its own array', async ({ page }) => {
      await mountForm(page, html('selected'));

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({ t: ['a', 'b'] });
    });

    test('with repeatedNames last and nothing selected the hidden value wins', async ({ page }) => {
      await mountForm(page, html(''));

      expect(await convert(page, '#f', { repeatedNames: 'last' })).toEqual({ t: '0' });
    });
  });
});
