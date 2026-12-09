const hexColor = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\da-f\w-])/gi;

export function findHexColors(source, value, offset) {
  return Array.from(value.matchAll(hexColor), match => {
    const index = offset + match.index;
    return { value: match[0], index, line: source.slice(0, index).split('\n').length };
  });
}

export function validateCss(source) {
  // Blank comments without shifting offsets. Match declaration values, not selectors.
  const css = source.replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, ' '));
  return Array.from(css.matchAll(/(?:^|[;{])\s*(?:--)?[\w-]+\s*:\s*([^{};]+)/g)).flatMap(match => {
    const value = match[1];
    return findHexColors(source, value, match.index + match[0].length - value.length);
  });
}
