import { describe, expect, it } from 'vitest';
import { isEmail, suggestEmail } from './email-suggest';

describe('suggestEmail', () => {
  it.each([
    ['ayse@gmial.com', 'ayse@gmail.com'],
    ['ayse@hotmial.com', 'ayse@hotmail.com'],
    ['ayse@outlok.com', 'ayse@outlook.com'],
    ['ayse@yaho.com', 'ayse@yahoo.com'],
  ])('%s → %s', (input, out) => expect(suggestEmail(input)).toBe(out));
  it('leaves correct and unrelated domains alone', () => {
    expect(suggestEmail('ayse@gmail.com')).toBeNull();
    expect(suggestEmail('ayse@company.com.tr')).toBeNull();
    expect(suggestEmail('nope')).toBeNull();
  });
  it('validates the shape', () => {
    expect(isEmail('a@b.co')).toBe(true);
    expect(isEmail('a@b')).toBe(false);
    expect(isEmail('a b@c.com')).toBe(false);
  });
});
