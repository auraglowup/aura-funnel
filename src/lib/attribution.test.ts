import { describe, expect, it } from 'vitest';
import { parseAttribution } from './attribution';

describe('parseAttribution', () => {
  it('keeps campaign params and the referrer host only', () => {
    expect(
      parseAttribution('?utm_source=meta&utm_campaign=c1&fbclid=abc&email=x@y.z', 'https://l.instagram.com/path?q=1'),
    ).toEqual({ utm_source: 'meta', utm_campaign: 'c1', fbclid: 'abc', referrer_host: 'l.instagram.com' });
  });
  it('ignores malformed referrers', () => {
    expect(parseAttribution('', 'not a url')).toEqual({});
  });
});
