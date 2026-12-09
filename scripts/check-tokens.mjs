import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import ts from 'typescript';

const { values } = parseArgs({ options: { root: { type: 'string', default: '.' } } });
const files = [
  'src/board/board.css',
  'src/board/design-system.css',
  'src/board/components.tsx',
  'src/board/design-system.tsx',
  'src/pipeline.tsx',
];
const hexColor = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\da-f\w-])/gi;
const violations = [];

for (const file of files) {
  const source = readFileSync(resolve(values.root, file), 'utf8');
  function reportMatches(value, offset) {
    for (const match of value.matchAll(hexColor)) {
      const line = source.slice(0, offset + match.index).split('\n').length;
      violations.push({ file, line, value: match[0] });
    }
  }

  if (file.endsWith('.css')) {
    // Preserve offsets when blanking comments. Scan declaration values rather than selectors.
    const css = source.replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, ' '));
    for (const match of css.matchAll(/(?:^|[;{])\s*(?:--)?[\w-]+\s*:\s*([^{};]+)/g)) {
      const value = match[1];
      reportMatches(value, match.index + match[0].length - value.length);
    }
    continue;
  }

  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function visit(node) {
    if (ts.isJsxAttribute(node) && ['style', 'className', 'fill', 'stroke', 'color'].includes(node.name.getText(tree)) && node.initializer) {
      function checkLiteral(literal) {
        if (ts.isStringLiteral(literal) || ts.isTemplateLiteralToken(literal)) {
          reportMatches(literal.getText(tree), literal.getStart(tree));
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
