import {convertIndexedObjectsToArrays, isContainer} from "../../src/utils";

// Containers are objects without a prototype, as the result builder creates them.
function container(entries: Record<string, unknown>): Record<string, unknown> {
  const o: Record<string, unknown> = Object.create(null);
  for (const key of Object.keys(entries)) {
    o[key] = entries[key];
  }
  return o;
}

describe('isContainer', () => {
  it('is true for an object without a prototype', () => {
    expect(isContainer(Object.create(null))).toBe(true);
  });

  it('is false for field values and plain objects', () => {
    expect(isContainer('a')).toBe(false);
    expect(isContainer(['a'])).toBe(false);
    expect(isContainer({})).toBe(false);
    expect(isContainer(null)).toBe(false);
    expect(isContainer(undefined)).toBe(false);
    expect(isContainer(false)).toBe(false);
  });
});

describe('convertIndexedObjectsToArrays', () => {
  it('keys 0..n-1 become an array', () => {
    expect(convertIndexedObjectsToArrays(container({0: 'a', 1: 'b'}))).toEqual(['a', 'b']);
  });

  it('keys 0..n-1 in any insertion order become an array in index order', () => {
    const c = container({});
    c['1'] = 'second';
    c['0'] = 'first';
    expect(convertIndexedObjectsToArrays(c)).toEqual(['first', 'second']);
  });

  it('sparse keys stay an object', () => {
    const result = convertIndexedObjectsToArrays(container({0: 'a', 2: 'c'}));
    expect(Array.isArray(result)).toBe(false);
    expect(result).toEqual({0: 'a', 2: 'c'});
  });

  it('a single high index stays an object', () => {
    expect(Array.isArray(convertIndexedObjectsToArrays(container({1042: 'x'})))).toBe(false);
  });

  it('keys mixed with names stay an object', () => {
    expect(Array.isArray(convertIndexedObjectsToArrays(container({0: 'a', x: 'b'})))).toBe(false);
  });

  it('a key that is not the canonical form of an index stays an object', () => {
    expect(Array.isArray(convertIndexedObjectsToArrays(container({'00': 'a'})))).toBe(false);
  });

  it('an empty container becomes an empty array', () => {
    expect(convertIndexedObjectsToArrays(container({}))).toEqual([]);
  });

  it('converts nested containers', () => {
    const tree = container({
      items: container({0: container({name: 'a'}), 1: container({name: 'b'})}),
      matrix: container({0: container({0: '00'}), 1: container({0: '10'})}),
    });
    expect(convertIndexedObjectsToArrays(tree)).toEqual({
      items: [{name: 'a'}, {name: 'b'}],
      matrix: [['00'], ['10']],
    });
  });

  it('leaves values that are not containers untouched', () => {
    const values = ['a', 'b'];
    expect(convertIndexedObjectsToArrays(values)).toBe(values);
    expect(convertIndexedObjectsToArrays('a')).toBe('a');
    const plain = {0: 'a'};
    expect(convertIndexedObjectsToArrays(plain)).toBe(plain);
  });
});
