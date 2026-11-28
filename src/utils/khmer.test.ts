import { describe, expect, it } from 'vitest';
import { toKhmerDigits } from './khmer';

describe('toKhmerDigits', () => {
  it('converts numbers into Khmer numerals', () => {
    expect(toKhmerDigits(1)).toBe('១');
    expect(toKhmerDigits(2)).toBe('២');
    expect(toKhmerDigits(3)).toBe('៣');
    expect(toKhmerDigits(10)).toBe('១០');
  });
});
