import { test, expect, mountForm, convert } from '../helpers';


test.describe('input', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test.describe('text field', () => {
    test('searched by a valid DOM element should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="text" name="text" value="value" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'text':'value'});
    });

    test('field containing dot', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <input type="text" name="a.b" value="b">
          <input type="text" name="a.bb.c" value="c">
          `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({
        'a': {
          'b': 'b',
          'bb': {
            'c': 'c'
          }
        },
      });
    });

    test('field containing dot with overlapping names', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <input type="text" name="a.b" value="b">
          <input type="text" name="a.b.c" value="c">
          `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({
        'a': {
          'b': {
            'c': 'c'
          }
        },
      });
    });

    test('multi-level fields containing brackets []', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
          <input type="text" name="matrix_one" value="a">

          <input type="text" name="matrix_two[]" value="a">
          <input type="text" name="matrix_two[]" value="b">
          <input type="text" name="matrix_two[]" value="c">
          <input type="text" name="matrix_two[]" value="d">

          <input type="text" name="matrix_three[x][a]" value="xa">
          <input type="text" name="matrix_three[x][b]" value="xb">
          <input type="text" name="matrix_three[x][c]" value="xc">
          <input type="text" name="matrix_three[x][d]" value="xd">
          <input type="text" name="matrix_three[y][a]" value="ya">
          <input type="text" name="matrix_three[y][b]" value="yb">

          <input type="text" name="matrix[a][]" value="a0">
          <input type="text" name="matrix[a][]" value="a1">
          <input type="text" name="matrix[a][]" value="a2">
          <input type="text" name="matrix[a][]" value="a3">

          <input type="text" name="matrix[b][]" value="b0">
          <input type="text" name="matrix[b][]" value="b1">
          <input type="text" name="matrix[b][]" value="b2">
          <input type="text" name="matrix[b][]" value="b3">

          <input type="text" name="matrix[c][]" value="c0">
          <input type="text" name="matrix[c][]" value="c1">
          <input type="text" name="matrix[c][]" value="c2">
          <input type="text" name="matrix[c][]" value="c3">

          <input type="text" name="matrix[d][]" value="d0">
          <input type="text" name="matrix[d][]" value="d1">
          <input type="text" name="matrix[d][]" value="d2">
          <input type="text" name="matrix[d][]" value="d3">

          <input type="text" name="matrix_loose[][]" value="00">
          <input type="text" name="matrix_loose[][]" value="10">
          <input type="text" name="matrix_loose[][]" value="20">
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({
        'matrix_one': 'a',
        // Requirement change (4.0.0): a name with [] gives a real array.
        'matrix_two': ['a', 'b', 'c', 'd'],
        'matrix_three': {
          'x': {
            'a': 'xa',
            'b': 'xb',
            'c': 'xc',
            'd': 'xd'
          },
          'y': {
            'a': 'ya',
            'b': 'yb'
          }
        },
        'matrix': {
          'a': ['a0', 'a1', 'a2', 'a3'],
          'b': ['b0', 'b1', 'b2', 'b3'],
          'c': ['c0', 'c1', 'c2', 'c3'],
          'd': ['d0', 'd1', 'd2', 'd3']
        },
        'matrix_loose': [['00'], ['10'], ['20']]
      });
    });
  });

  test.describe('color field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="color" name="color" value="#ff0000" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'color':'#ff0000'});
    });
  });

  test.describe('date field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="date" name="date" value="2012-07-17" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'date':'2012-07-17'});
    });
  });

  test.describe('datetime field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="datetime" name="datetime" value="2012-07-17 08:57:00" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'datetime':'2012-07-17 08:57:00'});
    });
  });

  test.describe('datetime-local field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="datetime-local" name="datetimeLocal" value="2014-08-30T02:03" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'datetimeLocal':'2014-08-30T02:03'});
    });
  });

  test.describe('email field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="email" name="email" value="test@gmail.com" placeholder="you@email.com" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'email':'test@gmail.com'});
    });
  });

  test.describe('month field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="month" name="month" value="2014-07" placeholder="July, 2014" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'month':'2014-07'});
    });
  });

  test.describe('number field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="number" name="number" min="1" max="5" value="4" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'number':'4'});
    });
  });

  test.describe('range field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="range" name="range" min="1" max="10" value="9" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'range':'9'});
    });
  });

  test.describe('search field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="search" name="search" value="value" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'search':'value'});
    });
  });

  test.describe('tel field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="tel" name="tel" value="+40.737.10.01.10" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'tel':'+40.737.10.01.10'});
    });
  });

  test.describe('time field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="time" name="time" value="22:07" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'time':'22:07'});
    });
  });

  test.describe('url field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="url" name="url" value="http://google.com" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'url':'http://google.com'});
    });
  });

  test.describe('week field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="week" name="week" value="2016-W02" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'week':'2016-W02'});
    });
  });

  test.describe('hidden field', () => {
    test('should return an object', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
            <input type="hidden" name="hidden" value="value" />
      `;
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({'hidden':'value'});
    });
  });


  test.describe('arrays for push [] and numeric indexes', () => {
    test('tags[] on two text inputs gives an array', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="tags[]" value="a"><input name="tags[]" value="b"></form>');

      expect(await convert(page, '#f')).toEqual({ tags: ['a', 'b'] });
    });

    test('d[x][] on checkboxes gives a nested array', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <input type="checkbox" name="d[x][]" value="1" checked>
          <input type="checkbox" name="d[x][]" value="2" checked>
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ d: { x: ['1', '2'] } });
    });

    test('d[x][] on a multiple select gives the same nested array', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <select name="d[x][]" multiple>
            <option value="1" selected>1</option>
            <option value="2" selected>2</option>
          </select>
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ d: { x: ['1', '2'] } });
    });

    test('two multiple selects named multiple[] give one flat array', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <select name="multiple[]" multiple>
            <option value="a" selected>a</option>
            <option value="b" selected>b</option>
          </select>
          <select name="multiple[]" multiple>
            <option value="c" selected>c</option>
            <option value="d" selected>d</option>
          </select>
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ multiple: ['a', 'b', 'c', 'd'] });
    });

    test('items[0][name] and items[1][name] give an array of objects', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="items[0][name]" value="a"><input name="items[1][name]" value="b"></form>');

      expect(await convert(page, '#f')).toEqual({ items: [{ name: 'a' }, { name: 'b' }] });
    });

    test('indexed dot path items[0].name gives an array of objects', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="items[0].name" value="a"><input name="items[1].name" value="b"></form>');

      expect(await convert(page, '#f')).toEqual({ items: [{ name: 'a' }, { name: 'b' }] });
    });

    test('numeric dot segments a.0 and a.1 give an array too', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="a.0" value="x"><input name="a.1" value="y"></form>');

      expect(await convert(page, '#f')).toEqual({ a: ['x', 'y'] });
    });

    test('indexes in any arrival order give an array: a[1] then a[0]', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="a[1]" value="second"><input name="a[0]" value="first"></form>');

      expect(await convert(page, '#f')).toEqual({ a: ['first', 'second'] });
    });

    test('sparse indexes stay an object: a[0] with a[2]', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="a[0]" value="x"><input name="a[2]" value="y"></form>');

      expect(await convert(page, '#f')).toEqual({ a: { 0: 'x', 2: 'y' } });
    });

    test('a single high index stays an object: price[1042]', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="price[1042]" value="9"></form>');

      expect(await convert(page, '#f')).toEqual({ price: { 1042: '9' } });
    });

    test('mixed keys stay an object: a[0] with a[x]', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="a[0]" value="x"><input name="a[x]" value="y"></form>');

      expect(await convert(page, '#f')).toEqual({ a: { 0: 'x', x: 'y' } });
    });
  });

  test.describe('array of objects with items[][key]', () => {
    test('fields are grouped into rows', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <input name="items[][name]" value="a"><input name="items[][qty]" value="1">
          <input name="items[][name]" value="b"><input name="items[][qty]" value="2">
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ items: [{ name: 'a', qty: '1' }, { name: 'b', qty: '2' }] });
    });

    test('a key that the last row already has starts a new row', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="items[][name]" value="a"><input name="items[][name]" value="b"></form>');

      expect(await convert(page, '#f')).toEqual({ items: [{ name: 'a' }, { name: 'b' }] });
    });

    test('works with a dot after the push: items[].name', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <input name="items[].name" value="a"><input name="items[].qty" value="1">
          <input name="items[].name" value="b"><input name="items[].qty" value="2">
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ items: [{ name: 'a', qty: '1' }, { name: 'b', qty: '2' }] });
    });

    test('a row left incomplete is kept as it is', async ({ page }) => {
      await mountForm(page, `
        <form id="f">
          <input name="items[][name]" value="a">
          <input name="items[][name]" value="b"><input name="items[][qty]" value="2">
        </form>
      `);

      expect(await convert(page, '#f')).toEqual({ items: [{ name: 'a' }, { name: 'b', qty: '2' }] });
    });
  });

  test.describe('fields sharing a name', () => {
    test('two text inputs give an array', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="t" value="1"><input name="t" value="2"></form>');

      expect(await convert(page, '#f')).toEqual({ t: ['1', '2'] });
    });

    test('with one of them empty it is still an array', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="t" value=""><input name="t" value="2"></form>');

      expect(await convert(page, '#f')).toEqual({ t: ['2'] });
    });

    test('with both empty the key is absent', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="t" value=""><input name="t" value=""></form>');

      expect(await convert(page, '#f')).toEqual({});
    });

    test('with both empty and includeEmptyValuedElements it is an array of empty strings', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="t" value=""><input name="t" value=""></form>');

      expect(await convert(page, '#f', { includeEmptyValuedElements: true })).toEqual({ t: ['', ''] });
    });

    test('a dotted name and its bracketed form are the same name', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="a.b" value="1"><input name="a[b]" value="2"></form>');

      expect(await convert(page, '#f')).toEqual({ a: { b: ['1', '2'] } });
    });

    test('a text input with a unique name stays a scalar', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="t" value="1"><input name="u" value="2"></form>');

      expect(await convert(page, '#f')).toEqual({ t: '1', u: '2' });
    });
  });

  test.describe('conflicting key paths keep last-write-wins', () => {
    test('a then a[b] gives the object', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="a" value="1"><input name="a[b]" value="2"></form>');

      expect(await convert(page, '#f')).toEqual({ a: { b: '2' } });
    });

    test('a[b] then a gives the scalar', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="a[b]" value="2"><input name="a" value="1"></form>');

      expect(await convert(page, '#f')).toEqual({ a: '1' });
    });
  });

  test.describe('push names without a value', () => {
    test('an empty text input named tags[] is absent', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="tags[]" value=""><input name="a" value="1"></form>');

      expect(await convert(page, '#f')).toEqual({ a: '1' });
    });

    test('with includeEmptyValuedElements it gives an array with the empty string', async ({ page }) => {
      await mountForm(page, '<form id="f"><input name="tags[]" value=""></form>');

      expect(await convert(page, '#f', { includeEmptyValuedElements: true })).toEqual({ tags: [''] });
    });

    test('a multiple select named s[] with nothing selected is absent, or [] with includeEmptyValuedElements', async ({ page }) => {
      await mountForm(page, '<form id="f"><select name="s[]" multiple><option value="a">a</option></select></form>');

      expect(await convert(page, '#f')).toEqual({});
      expect(await convert(page, '#f', { includeEmptyValuedElements: true })).toEqual({ s: [] });
    });
  });
});
