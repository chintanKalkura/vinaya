import { keepUnchanged } from './keepUnchanged';

describe('keepUnchanged', () => {
  it('should keep the old object for an unchanged item and take a changed one', () => {
    const previous = { a: { n: 1 }, b: { n: 2 } };
    const next = { a: { n: 1 }, b: { n: 3 } };

    const result = keepUnchanged(previous, next);

    expect([result.a === previous.a, result.b === next.b]).toEqual([
      true,
      true,
    ]);
  });

  it('should return the previous record when nothing changed', () => {
    const previous = { a: { n: 1 } };

    expect(keepUnchanged(previous, { a: { n: 1 } })).toBe(previous);
  });

  it('should drop a removed item and add a new one', () => {
    const previous = { a: { n: 1 }, b: { n: 2 } };

    expect(keepUnchanged(previous, { a: { n: 1 }, c: { n: 3 } })).toEqual({
      a: { n: 1 },
      c: { n: 3 },
    });
  });
});
