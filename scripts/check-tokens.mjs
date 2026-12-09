import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import ts from 'typescript';
import { findHexColors, validateCss } from '../src/board/token-validation.mjs';

const { values } = parseArgs({ options: { root: { type: 'string', default: '.' } } });
const files = [
  'src/board/board.css',
  'src/board/design-system.css',
  'src/board/components.tsx',
  'src/board/design-system.tsx',
  'src/board/showcase-examples.tsx',
  'src/pipeline.tsx',
];
const violations = [];

for (const file of files) {
  const source = readFileSync(resolve(values.root, file), 'utf8');
  if (file.endsWith('.css')) {
    violations.push(...validateCss(source).map(violation => ({ file, ...violation })));
    continue;
  }

  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function visit(node) {
    if (ts.isJsxAttribute(node) && ['style', 'className', 'fill', 'stroke', 'color'].includes(node.name.getText(tree)) && node.initializer) {
      function checkLiteral(literal) {
        if (ts.isStringLiteral(literal) || ts.isTemplateLiteralToken(literal)) {
          violations.push(...findHexColors(source, literal.getText(tree), literal.getStart(tree)).map(violation => ({ file, ...violation })));
        }
        ts.forEachChild(literal, checkLiteral);
      }
      checkLiteral(node.initializer);
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}

if (violations.length) {
  console.error('Design token validation failed.');
  for (const { file, line, value } of violations) {
    console.error(`${file}:${line}  Hard-coded color: ${value}. Use an approved semantic design token instead.`);
  }
  console.error(`${violations.length} ${violations.length === 1 ? 'violation' : 'violations'} found.`);
  process.exitCode = 1;
} else {
  console.log('Design token validation passed.\nNo hard-coded board color violations found.');
}
