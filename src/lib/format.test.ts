import { describe, expect, it } from 'vitest';
import { plural, safeNext } from './format';

describe('safeNext', () => {
  it.each([
    ['/checkout', '/checkout'],
    ['/orders?x=1', '/orders?x=1'],
    [null, '/'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    ['/\\evil.example', '/'],
    ['javascript:alert(1)', '/'],
  ])('%s → %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });
});

describe('plural', () => {
  it('handles one and many', () => {
    expect(plural(1, 'item')).toBe('1 item');
    expect(plural(3, 'item')).toBe('3 items');
  });
});
