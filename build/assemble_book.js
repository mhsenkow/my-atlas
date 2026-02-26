import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Config
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const manuscriptDir = path.join(rootDir, 'manuscript');
const outMarkdown = path.join(__dirname, 'book.md');

// Explicit order to avoid glob drift
const filesInOrder = [
  'chapter_01.md',
  'chapter_02.md',
  'chapter_03.md',
  'chapter_04.md',
  'chapter_04b_interlude.md',
  'chapter_05.md',
  'chapter_06.md',
  'chapter_06b_interlude.md',
  'chapter_07.md',
  'chapter_08.md',
  'chapter_08b_interlude.md',
  'chapter_09.md',
  'chapter_09a.md',
  'chapter_10.md',
  'chapter_10b_interlude.md',
  'chapter_11.md',
  'chapter_11b_interlude.md',
  'chapter_12.md',
  'chapter_12a.md',
  'chapter_12b_interlude.md',
  'chapter_13.md',
  'chapter_13a.md',
  'chapter_14.md',
  'chapter_14a.md',
  'chapter_14b_interlude.md',
  'chapter_15.md',
  'chapter_15a.md',
  'chapter_16.md',
  'chapter_16b_interlude.md',
  'chapter_17.md',
  'chapter_17b_interlude.md',
  'chapter_18.md',
  'chapter_18b_interlude.md',
  'chapter_19.md',
  'chapter_19b_interlude.md',
  'chapter_20.md',
  'chapter_20b_interlude.md',
  'chapter_21.md',
  'chapter_22.md',
  'chapter_23.md',
  'epilogue.md',
];

function isInterlude(filename, firstHeading) {
  if (filename.includes('_interlude')) return true;
  if (!firstHeading) return false;
  return /Interlude/i.test(firstHeading);
}

function normalizeSectionTitle(rawHeading, interlude) {
  // Strip leading # and spaces
  const clean = rawHeading.replace(/^#+\s*/,'').trim();
  if (interlude) {
    // Ensure it is labeled clearly as Interlude
    // If already starts with Interlude, keep title; else prefix
    return clean.match(/^Interlude/i) ? clean : `Interlude: ${clean}`;
  }
  // If already looks like Chapter X, keep as is; else prefix Chapter
  return clean.match(/^Chapter\s+/i) ? clean : `Chapter: ${clean}`;
}

function readFirstHeading(text) {
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (/^#{1,6}\s+/.test(line)) return line.trim();
  }
  return '';
}

// Build content
let parts = [];

// Pandoc YAML metadata for book formatting (LaTeX engine)
parts.push(
  '---',
  'title: "My Atlas Who Carries Our Heaven"',
  'documentclass: book',
  'classoption: [openany]',
  'toc: true',
  'toc-depth: 2',
  'top-level-division: chapter',
  'geometry: [paperwidth=6in, paperheight=9in, margin=0.75in]',
  '---',
  '',
  '\\newpage'
);

for (let i = 0; i < filesInOrder.length; i++) {
  const filename = filesInOrder[i];
  const full = path.join(manuscriptDir, filename);
  if (!fs.existsSync(full)) {
    console.error('Missing file:', filename);
    process.exit(1);
  }
  let raw = fs.readFileSync(full, 'utf8');

  // Extract and remove first heading
  const firstHeading = readFirstHeading(raw);
  const interlude = isInterlude(filename, firstHeading);
  let body = raw;
  if (firstHeading) {
    // remove the first heading line only
    body = raw.replace(firstHeading, '').replace(/^\s*\n/, '');
  }

  const sectionTitle = normalizeSectionTitle(firstHeading || path.basename(filename, '.md'), interlude);

  // Insert LaTeX page break before every section
  parts.push('\\newpage');

  // Section heading
  parts.push(`# ${sectionTitle}`);

  // If interlude, add a small label for clarity
  if (interlude) {
    parts.push('', '> Interlude', '');
  }

  // Append body as-is to preserve author formatting
  parts.push(body.trimEnd());
}

const out = parts.join('\n\n') + '\n';
fs.writeFileSync(outMarkdown, out, 'utf8');
console.log('Wrote', outMarkdown);


