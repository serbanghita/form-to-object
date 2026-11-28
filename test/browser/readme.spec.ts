import { test, expect, mountForm, convert } from './helpers';

// Every example in README.md and in docs/index.md (the documentation page) is a case here,
// so the documentation cannot drift from the behaviour.
type ReadmeExample = {
  title: string;
  html: string;
  options?: Record<string, unknown>;
  expected: unknown;
};

const fieldNames: ReadmeExample[] = [
  {
    title: 'flat name',
    html: '<input name="email" value="a@b.c">',
    expected: { email: 'a@b.c' },
  },
  {
    title: 'repeated name',
    html: '<input name="tag" value="a"><input name="tag" value="b">',
    expected: { tag: ['a', 'b'] },
  },
  {
    title: 'repeated name with repeatedNames last',
    html: '<input name="tag" value="a"><input name="tag" value="b">',
    options: { repeatedNames: 'last' },
    expected: { tag: 'b' },
  },
  {
    title: 'bracket keys',
    html: '<input name="user[address][zip]" value="10001">',
    expected: { user: { address: { zip: '10001' } } },
  },
  {
    title: 'push',
    html: '<input name="tags[]" value="a"><input name="tags[]" value="b">',
    expected: { tags: ['a', 'b'] },
  },
  {
    title: 'nested push',
    html: '<input name="d[x][]" value="1"><input name="d[x][]" value="2">',
    expected: { d: { x: ['1', '2'] } },
  },
  {
    title: 'explicit index',
    html: '<input name="items[0][name]" value="a"><input name="items[1][name]" value="b">',
    expected: { items: [{ name: 'a' }, { name: 'b' }] },
  },
  {
    title: 'array of objects',
    html: `<input name="items[][name]" value="a"><input name="items[][qty]" value="1">
           <input name="items[][name]" value="b"><input name="items[][qty]" value="2">`,
    expected: { items: [{ name: 'a', qty: '1' }, { name: 'b', qty: '2' }] },
  },
  {
    title: 'dot path',
    html: '<input name="customer.address.zip" value="10001">',
    expected: { customer: { address: { zip: '10001' } } },
  },
  {
    title: 'indexed dot path',
    html: '<input name="items[0].name" value="a"><input name="items[1].name" value="b">',
    expected: { items: [{ name: 'a' }, { name: 'b' }] },
  },
  {
    title: 'map key with quotes',
    html: `<input name="attrs['color']" value="red">`,
    expected: { attrs: { color: 'red' } },
  },
  {
    title: 'dot path with dotNotation false',
    html: '<input name="customer.address.zip" value="10001">',
    options: { dotNotation: false },
    expected: { 'customer.address.zip': '10001' },
  },
  {
    title: 'sparse indexes stay an object',
    html: '<input name="price[1042]" value="9">',
    expected: { price: { 1042: '9' } },
  },
  {
    title: 'conflicting names: the later field wins (a then a[b])',
    html: '<input name="a" value="1"><input name="a[b]" value="2">',
    expected: { a: { b: '2' } },
  },
  {
    title: 'conflicting names: the later field wins (a[b] then a)',
    html: '<input name="a[b]" value="2"><input name="a" value="1">',
    expected: { a: '1' },
  },
];

const checkboxesAndRadios: ReadmeExample[] = [
  {
    title: 'single checkbox, checked',
    html: '<input type="checkbox" name="agree" value="yes" checked>',
    expected: { agree: 'yes' },
  },
  {
    title: 'single checkbox, checked, without a value attribute',
    html: '<input type="checkbox" name="agree" checked>',
    expected: { agree: 'on' },
  },
  {
    title: 'single checkbox, not checked',
    html: '<input type="checkbox" name="agree" value="yes">',
    expected: { agree: false },
  },
  {
    title: 'checkbox group, two checked',
    html: `<input type="checkbox" name="devices" value="mouse" checked>
           <input type="checkbox" name="devices" value="keyboard" checked>
           <input type="checkbox" name="devices" value="touch">`,
    expected: { devices: ['mouse', 'keyboard'] },
  },
  {
    title: 'checkbox group, one checked',
    html: `<input type="checkbox" name="devices" value="mouse" checked>
           <input type="checkbox" name="devices" value="keyboard">
           <input type="checkbox" name="devices" value="touch">`,
    expected: { devices: ['mouse'] },
  },
  {
    title: 'checkbox group, none checked',
    html: `<input type="checkbox" name="devices" value="mouse">
           <input type="checkbox" name="devices" value="keyboard">
           <input type="checkbox" name="devices" value="touch">`,
    expected: { devices: [] },
  },
  {
    title: 'radio group, one selected',
    html: '<input type="radio" name="plan" value="free"><input type="radio" name="plan" value="pro" checked>',
    expected: { plan: 'pro' },
  },
  {
    title: 'radio group, none selected',
    html: '<input type="radio" name="plan" value="free"><input type="radio" name="plan" value="pro">',
    expected: { plan: false },
  },
  {
    title: 'hidden input and checkbox sharing a name, checked',
    html: '<input type="hidden" name="agree" value="0"><input type="checkbox" name="agree" value="1" checked>',
    expected: { agree: ['0', '1'] },
  },
  {
    title: 'hidden input and checkbox sharing a name, with repeatedNames last',
    html: '<input type="hidden" name="agree" value="0"><input type="checkbox" name="agree" value="1" checked>',
    options: { repeatedNames: 'last' },
    expected: { agree: '1' },
  },
];

const other: ReadmeExample[] = [
  {
    title: 'empty form',
    html: '',
    expected: {},
  },
  {
    title: 'submit button with includeSubmitButton',
    html: '<input name="name" value="Serban"><button name="save" value="Save">Save settings</button>',
    options: { includeSubmitButton: true },
    expected: { name: 'Serban', save: 'Save' },
  },
  {
    title: 'submit button by default',
    html: '<input name="name" value="Serban"><button name="save" value="Save">Save settings</button>',
    expected: { name: 'Serban' },
  },
  {
    title: 'number input with a value that is not a number',
    html: '<input type="number" name="n" value="abc"><input name="a" value="1">',
    expected: { a: '1' },
  },
];

const example: ReadmeExample[] = [
  {
    title: 'README user form',
    html: `
      <input name="user[name]" value="Serban">
      <input name="user[tags][]" value="js">
      <input name="user[tags][]" value="html">
      <input type="checkbox" name="newsletter">`,
    expected: { user: { name: 'Serban', tags: ['js', 'html'] }, newsletter: false },
  },
  {
    title: 'same name, only the first input has a value',
    html: '<input name="tag" value="a"><input name="tag" value="">',
    expected: { tag: ['a'] },
  },
  {
    title: 'same name, the 2 inputs are empty',
    html: '<input name="tag" value=""><input name="tag" value="">',
    expected: {},
  },
  {
    title: 'file input in a form without multipart encoding',
    html: '<input type="file" name="doc"><input name="a" value="1">',
    expected: { a: '1' },
  },
  {
    title: 'settings form',
    html: `
      <input name="settings[player][name]" value="serbanghita">
      <select name="settings[player][race]">
        <option value="human">human</option>
        <option value="orc" selected>orc</option>
      </select>
      <textarea name="settings[player][description]">This is a description.</textarea>

      <input type="radio" name="settings[input]" value="mouse">
      <input type="radio" name="settings[input]" value="keyboard" checked>
      <input type="radio" name="settings[input]" value="touch">

      <select name="settings[video][resolution]">
        <option value="1280 x 720">1280 x 720</option>
        <option value="1920 x 1080" selected>1920 x 1080</option>
      </select>
      <input type="checkbox" name="settings[video][vertical_sync]" checked>`,
    expected: {
      settings: {
        player: { name: 'serbanghita', race: 'orc', description: 'This is a description.' },
        input: 'keyboard',
        video: { resolution: '1920 x 1080', vertical_sync: 'on' },
      },
    },
  },
];

for (const [section, examples] of [
  ['Example', example],
  ['Field names', fieldNames],
  ['Checkboxes and radio buttons', checkboxesAndRadios],
  ['Good to know', other],
] as const) {
  test.describe(`README: ${section}`, () => {
    for (const example of examples) {
      test(example.title, async ({ page }) => {
        await mountForm(page, `<form id="f">${example.html}</form>`);

        expect(await convert(page, '#f', example.options)).toEqual(example.expected);
      });
    }
  });
}
