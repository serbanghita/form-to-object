import {parseFieldName, KeyToken, DANGEROUS_KEYS, isDangerousKey} from "../../src/utils";

// Requirement change (4.0.0): convertFieldNameToArrayOfKeys was replaced by parseFieldName,
// which returns typed tokens (key, index, push) and parses dots and brackets with one grammar.
const key = (name: string): KeyToken => ({ kind: 'key', name });
const index = (i: number): KeyToken => ({ kind: 'index', index: i });
const push: KeyToken = { kind: 'push' };

describe('parseFieldName', () => {
  it('field name is just a simple word', () => {
    expect(parseFieldName('fieldName')).toEqual([key('fieldName')]);
  });

  it('field name contains dot "."', () => {
    expect(parseFieldName('a.b')).toEqual([key('a'), key('b')]);
  });

  it('field name contains brackets "[]"', () => {
    expect(parseFieldName('a[b][c][]')).toEqual([key('a'), key('b'), key('c'), push]);
  });

  it('returns empty array when field name contains dangerous keys (__proto__, constructor, prototype)', () => {
    expect(parseFieldName('__proto__')).toEqual([]);
    expect(parseFieldName('user.__proto__.name')).toEqual([]);
    expect(parseFieldName('user[constructor][name]')).toEqual([]);
    expect(parseFieldName('user[prototype][name]')).toEqual([]);
  });

  describe('one grammar for dots and brackets', () => {
    it('indexed dot path: items[0].name', () => {
      expect(parseFieldName('items[0].name')).toEqual([key('items'), index(0), key('name')]);
    });

    it("map key with quotes: attrs['color'] and attrs[\"color\"]", () => {
      expect(parseFieldName("attrs['color']")).toEqual([key('attrs'), key('color')]);
      expect(parseFieldName('attrs["color"]')).toEqual([key('attrs'), key('color')]);
    });

    it('bracket keys: user[address][zip]', () => {
      expect(parseFieldName('user[address][zip]')).toEqual([key('user'), key('address'), key('zip')]);
    });

    it('dot path: customer.address.zip', () => {
      expect(parseFieldName('customer.address.zip')).toEqual([key('customer'), key('address'), key('zip')]);
    });

    it('push: tags[]', () => {
      expect(parseFieldName('tags[]')).toEqual([key('tags'), push]);
    });

    it('a dot segment is always a key, also when numeric: a.0.b', () => {
      expect(parseFieldName('a.0.b')).toEqual([key('a'), key('0'), key('b')]);
    });

    it('a bracket segment that is a non-negative integer is an index', () => {
      expect(parseFieldName('a[10]')).toEqual([key('a'), index(10)]);
      expect(parseFieldName('a[01]')).toEqual([key('a'), key('01')]);
      expect(parseFieldName('a[-1]')).toEqual([key('a'), key('-1')]);
      expect(parseFieldName('a[1.5]')).toEqual([key('a'), key('1.5')]);
    });

    it('dots and brackets mixed in any order', () => {
      expect(parseFieldName('a.b[c].d[]')).toEqual([key('a'), key('b'), key('c'), key('d'), push]);
    });
  });

  describe('malformed names are one literal key', () => {
    it('unbalanced bracket', () => {
      expect(parseFieldName('a[b')).toEqual([key('a[b')]);
      expect(parseFieldName('a]b')).toEqual([key('a]b')]);
      expect(parseFieldName('a[b[c]')).toEqual([key('a[b[c]')]);
    });

    it('empty segment', () => {
      expect(parseFieldName('a..b')).toEqual([key('a..b')]);
      expect(parseFieldName('a.')).toEqual([key('a.')]);
      expect(parseFieldName('.a')).toEqual([key('.a')]);
      expect(parseFieldName('[a]')).toEqual([key('[a]')]);
    });

    it('text right after a closing bracket', () => {
      expect(parseFieldName('a[b]c')).toEqual([key('a[b]c')]);
    });

    it('a malformed name that is a dangerous key is still rejected', () => {
      expect(parseFieldName('__proto__')).toEqual([]);
    });
  });
});

describe('parseFieldName with dotNotation: false', () => {
  it('a dot is an ordinary character of a key', () => {
    expect(parseFieldName('v1.2', {dotNotation: false})).toEqual([key('v1.2')]);
    expect(parseFieldName('customer.address.zip', {dotNotation: false})).toEqual([key('customer.address.zip')]);
  });

  it('brackets are still parsed', () => {
    expect(parseFieldName('v1.2[x]', {dotNotation: false})).toEqual([key('v1.2'), key('x')]);
    expect(parseFieldName('v1.2[]', {dotNotation: false})).toEqual([key('v1.2'), push]);
    expect(parseFieldName('a[0][b.c]', {dotNotation: false})).toEqual([key('a'), index(0), key('b.c')]);
  });

  it('a dot right after a closing bracket makes the name one literal key', () => {
    expect(parseFieldName('a[b].c', {dotNotation: false})).toEqual([key('a[b].c')]);
  });

  it('dangerous keys are still rejected', () => {
    expect(parseFieldName('__proto__', {dotNotation: false})).toEqual([]);
    expect(parseFieldName('a[constructor]', {dotNotation: false})).toEqual([]);
  });

  it('dotNotation: true and no options behave the same', () => {
    expect(parseFieldName('a.b', {dotNotation: true})).toEqual(parseFieldName('a.b'));
    expect(parseFieldName('a.b', {})).toEqual(parseFieldName('a.b'));
  });
});

describe('dangerous keys', () => {
  it('DANGEROUS_KEYS is immutable and frozen at runtime', () => {
    expect(Object.isFrozen(DANGEROUS_KEYS)).toBe(true);
    expect(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (DANGEROUS_KEYS as any).push('evil');
    }).toThrow(TypeError);
  });

  it('isDangerousKey correctly identifies dangerous keys and handles edge cases', () => {
    expect(isDangerousKey('__proto__')).toBe(true);
    expect(isDangerousKey('constructor')).toBe(true);
    expect(isDangerousKey('prototype')).toBe(true);
    expect(isDangerousKey('normalKey')).toBe(false);
    expect(isDangerousKey('')).toBe(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(isDangerousKey(123 as any)).toBe(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(isDangerousKey(null as any)).toBe(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(isDangerousKey(undefined as any)).toBe(false);
  });
});

