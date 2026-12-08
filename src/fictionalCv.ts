export function fictionalCv(name: string, lines: string[]) {
  const text = [`Fictional candidate: ${name}`, ...lines].map(line => `(${line.replace(/[()\\]/g, '\\$&')}) Tj T*`).join('\n');
  const stream = `BT /F1 14 Tf 19 TL 55 780 Td\n${text}\nET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new File([pdf], name.toLowerCase().replaceAll(' ', '-') + '.pdf', { type: 'application/pdf' });
}

export function sampleCvs() {
  return [
    fictionalCv('Rowan Vale', ['Product design experience: 6 years', 'Figma: Designed checkout prototypes and component variants.', 'Design systems: Maintained tokens and component documentation.', 'Synthetic sample for portfolio review.']),
    fictionalCv('Morgan Reed', ['Product design experience: 3 years', 'React: Built an interactive prototype for user research.', 'Synthetic sample for portfolio review.']),
    fictionalCv('Drew Hale', ['Synthetic sample for portfolio review.']),
  ];
}
