const fs = require('fs');
const path = require('path');

/**
 * Builds a minimal valid PDF document buffer containing the paper metadata
 * so seeded submissions have real downloadable PDF manuscripts.
 */
const buildMinimalPdfBuffer = ({ submissionId, title, track, abstract }) => {
  const sanitize = (text) =>
    String(text || '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');

  const wrapLine = (text, maxLen = 78) => {
    const words = sanitize(text).split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
      if ((current + ' ' + word).trim().length > maxLen) {
        if (current) lines.push(current.trim());
        current = word;
      } else {
        current = (current + ' ' + word).trim();
      }
    }
    if (current) lines.push(current.trim());
    return lines.slice(0, 12);
  };

  const titleLines = wrapLine(title, 65);
  const abstractLines = wrapLine(abstract, 80);

  let streamContent = 'BT\n/F1 11 Tf\n50 760 Td\n';
  streamContent += `(Conference Publication System - Anonymous Review Manuscript) Tj\n0 -22 Td\n`;
  streamContent += `/F1 10 Tf\n(Submission ID: ${sanitize(submissionId)} | Track: ${sanitize(track)}) Tj\n0 -26 Td\n`;
  streamContent += `/F1 14 Tf\n`;
  for (const line of titleLines) {
    streamContent += `(${line}) Tj\n0 -18 Td\n`;
  }
  streamContent += `0 -14 Td\n/F1 11 Tf\n(Abstract) Tj\n0 -16 Td\n/F1 10 Tf\n`;
  for (const line of abstractLines) {
    streamContent += `(${line}) Tj\n0 -14 Td\n`;
  }
  streamContent += `0 -18 Td\n(Note: Author identities redacted for double-blind peer review.) Tj\nET`;

  const objects = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n'
  );
  objects.push(
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`
  );
  objects.push(
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  );

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
};

const ensureSamplePdfFile = (uploadsDir, filename, metadata) => {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  const filePath = path.join(uploadsDir, filename);
  const buffer = buildMinimalPdfBuffer(metadata);
  fs.writeFileSync(filePath, buffer);
  return buffer.length;
};

module.exports = {
  buildMinimalPdfBuffer,
  ensureSamplePdfFile,
};
