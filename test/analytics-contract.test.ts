import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contractProblems, EVENT_CONTRACT } from '@/lib/analytics/contract';

/** Every `track('event', { ... })` call site in src, with its literal props text. */
function callSites(): { file: string; event: string; props: string }[] {
  const out: { file: string; event: string; props: string }[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) {
        const src = readFileSync(p, 'utf8');
        const re = /\btrack\(\s*(?:kind === 'answered' \? )?'([a-z_]+)'/g;
        let m: RegExpExecArray | null;
        while ((m = re.exec(src))) {
          // Props object: from the first '{' after the event to its matching '}'.
          let i = src.indexOf('(', m.index) + 1;
          let depth = 0;
          let start = -1;
          let end = -1;
          for (; i < src.length; i++) {
            const c = src[i];
            if (c === '(' || c === '[') depth++;
            if (c === ')' || c === ']') {
              if (depth === 0) break;
              depth--;
            }
            if (c === '{') {
              if (start === -1) start = i;
              depth++;
            }
            if (c === '}') {
              depth--;
              if (depth === 0 && start !== -1) {
                end = i;
                break;
              }
            }
          }
          out.push({ file: p, event: m[1], props: start === -1 ? '' : src.slice(start, end + 1) });
        }
      }
    }
  };
  walk(join(__dirname, '..', 'src'));
  return out.filter((c) => !c.file.includes(join('lib', 'analytics')));
}

describe('analytics tracking plan (§15)', () => {
  const sites = callSites();

  it('finds the call sites', () => {
    expect(sites.length).toBeGreaterThan(15);
  });

  it('every call sends the props the plan requires', () => {
    const problems: string[] = [];
    for (const s of sites) {
      if (!(s.event in EVENT_CONTRACT)) {
        problems.push(`${s.file}: unknown event ${s.event}`);
        continue;
      }
      const required = EVENT_CONTRACT[s.event as keyof typeof EVENT_CONTRACT];
      const hasSpread = s.props.includes('...');
      for (const k of required) {
        const present = new RegExp(`(^|[\\s{,])${k}\\s*[:,}]|(^|[\\s{,])${k}\\s*$`, 'm').test(s.props);
        if (!present && !hasSpread) problems.push(`${s.file.split('src/')[1]}: ${s.event} missing ${k}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('never sends PII props', () => {
    expect(contractProblems('ob_completed', { email: 'x' })).toEqual(['forbidden "email"']);
    for (const s of sites) expect(s.props, s.file).not.toMatch(/\b(email|imageBase64|deviceId)\s*:/);
  });
});
