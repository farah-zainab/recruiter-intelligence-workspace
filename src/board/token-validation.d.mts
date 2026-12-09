export type ColorViolation = { value: string; index: number; line: number };
export function findHexColors(source: string, value: string, offset: number): ColorViolation[];
export function validateCss(source: string): ColorViolation[];
