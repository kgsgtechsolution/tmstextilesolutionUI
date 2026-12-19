// Post-export step: make the static site portable.
// 1. Rewrites the marker asset prefix to relative paths (works from any sub-path).
// 2. Moves Next's "_next" folder to "assets" (some hosts reserve names starting with "_").
import { existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const OUT = new URL('../out/', import.meta.url).pathname;
const MARK = '/__TMS_PREFIX__';
let n = 0;
function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (['.html', '.js', '.css', '.txt', '.json'].includes(extname(p))) {
      const s = readFileSync(p, 'utf8');
      if (!s.includes(MARK)) continue;
      const out =
        extname(p) === '.css'
          ? s.replaceAll(`${MARK}/_next/static/media/`, '../media/').replaceAll(`${MARK}/_next/`, '../../')
          : s.replaceAll(`${MARK}/_next/`, './assets/').replaceAll(MARK, '.');
      writeFileSync(p, out);
      n++;
    }
  }
}
walk(OUT);
if (existsSync(join(OUT, '_next'))) renameSync(join(OUT, '_next'), join(OUT, 'assets'));
console.log(`relativize: rewrote ${n} files, _next → assets`);
