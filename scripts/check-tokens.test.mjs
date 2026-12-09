import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateCss } from '../src/board/token-validation.mjs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('rejects raw colors and accepts tokens while excluding comments and unrelated files', () => {
  const root = mkdtempSync(join(tmpdir(), 'board-token-test-'));
  const check = () => spawnSync(process.execPath, [fileURLToPath(new URL('./check-tokens.mjs', import.meta.url)), '--root', root], { encoding: 'utf8' });
  const put = (file, value = '') => writeFileSync(join(root, file), value);
  try {
    mkdirSync(join(root, 'src/board'), { recursive: true });
    put('src/board/tokens.css', ':root { --board-card-surface: #fff; }');
    put('src/board/design-system.css');
    put('src/board/design-system.tsx', '<a href="#face">Section</a>');
    put('src/pipeline.tsx');
    put('src/board/showcase-examples.tsx');
    const css = '/* #ed1 */\n.pipeline-card { border: 1px solid #ffffff; }';
    put('src/board/board.css', css);
    put('src/board/components.tsx', '<div className="bg-[#abc]" style={{ color: "#1234" }} />');
    const failing = check();
    assert.equal(failing.status, 1);
    const [violation] = validateCss(css);
    assert.equal(violation.line, 2);
    assert.equal(violation.value, '#ffffff');
    assert.ok(failing.stderr.includes(`src/board/board.css:${violation.line}  Hard-coded color: ${violation.value}`));
    assert.match(failing.stderr, /src\/board\/components.tsx:1.*#abc/);
    assert.match(failing.stderr, /src\/board\/components.tsx:1.*#1234/);
    assert.match(failing.stderr, /3 violations found/);
    process.stdout.write(failing.stderr);

    put('src/board/board.css', '/* #ed1 */\n.pipeline-card { border: 1px solid var(--board-border); }');
    put('src/board/components.tsx', '<div className="bg-[var(--board-card-surface)]" style={{ color: "var(--board-text)" }} />');
    const passing = check();
    assert.equal(passing.status, 0);
    assert.match(passing.stdout, /No hard-coded board color violations found/);
    process.stdout.write(passing.stdout);
  } finally { rmSync(root, { force: true, recursive: true }); }
});
