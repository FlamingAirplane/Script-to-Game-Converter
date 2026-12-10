import { emphasisSpans } from '../emphasis';
import { fileBase, type StoryProject } from '../isr';
import { log } from '../log';
import { scriptParts } from './fountainScript';

// The story as a Word (.docx) screenplay: the same script parts as the Fountain and Final Draft downloads
// (fountainScript.ts), as Word paragraphs in named screenplay styles (Scene Heading, Action, Character,
// Parenthetical, Dialogue, Transition) in Courier at the usual indents. Pen to Ink's notes (@passage, choices,
// @give…) and writers' notes ([[…]]) are "General" paragraphs, which Pen to Ink reads back as notes. Opened in Word,
// Pages or Google Docs it's an ordinary script; imported here again it gives the same story
// (tests/fountain-script.test.ts). The title page is Fountain's "Title:" and "Author:" lines, which the import reads.

export function docxFileName(project: StoryProject): string {
  return `${fileBase(project)}.docx`;
}

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Runs for a text: its bold, italic and underlined stretches, and its line breaks. */
function runs(text: string): string {
  return emphasisSpans(text)
    .filter((s) => s.text)
    .map((s) => {
      const props = `${s.b ? '<w:b/>' : ''}${s.i ? '<w:i/>' : ''}${s.u ? '<w:u w:val="single"/>' : ''}`;
      const body = s.text
        .split('\n')
        .map((l) => `<w:t xml:space="preserve">${xml(l)}</w:t>`)
        .join('<w:br/>');
      return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}${body}</w:r>`;
    })
    .join('');
}

const para = (style: string, body: string) => `<w:p><w:pPr><w:pStyle w:val="${style}"/></w:pPr>${body}</w:p>`;
const plain = (text: string) => runs(text.replace(/</g, '\u0001')).replace(/\u0001/g, '&lt;');

/** The screenplay styles: [id, name, paragraph properties, run properties]. Indents in twentieths of a point. */
const STYLES: [string, string, string, string][] = [
  ['SceneHeading', 'Scene Heading', '<w:keepNext/><w:spacing w:before="240" w:after="240"/>', '<w:b/><w:caps/>'],
  ['Action', 'Action', '<w:spacing w:after="240"/>', ''],
  ['Character', 'Character', '<w:keepNext/><w:ind w:left="3168"/>', '<w:caps/>'],
  ['Parenthetical', 'Parenthetical', '<w:keepNext/><w:ind w:left="2304" w:right="2304"/>', ''],
  ['Dialogue', 'Dialogue', '<w:spacing w:after="240"/><w:ind w:left="1440" w:right="2160"/>', ''],
  ['Transition', 'Transition', '<w:spacing w:after="240"/><w:jc w:val="right"/>', '<w:caps/>'],
  ['General', 'General', '<w:spacing w:after="120"/>', '<w:color w:val="7F6A3F"/>'],
];

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/><w:sz w:val="24"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
${STYLES.map(([id, name, pPr, rPr]) => `<w:style w:type="paragraph" w:customStyle="1" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:pPr>${pPr}</w:pPr>${rPr ? `<w:rPr>${rPr}</w:rPr>` : ''}</w:style>`).join('\n')}
</w:styles>`;

const CONTENT_TYPES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`;

const ROOT_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;

const DOC_RELS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;

/** The document's body paragraphs (word/document.xml's <w:body>), in order. Exported for tests. */
export function docxBody(project: StoryProject): string[] {
  const body: string[] = [];
  for (const part of scriptParts(project))
    switch (part.kind) {
      case 'title':
        // Fountain's title page, which the import reads: one paragraph, a line each.
        body.push(para('General', plain(`Title: ${part.title}${part.author ? `\nAuthor: ${part.author}` : ''}`)));
        break;
      case 'note-line':
        body.push(para('General', plain(part.text)));
        break;
      case 'comment':
        body.push(para('General', plain(`[[${part.text}]]`)));
        break;
      case 'heading':
        body.push(para('SceneHeading', plain(part.text)));
        break;
      case 'action':
        body.push(para('Action', runs(part.text)));
        break;
      case 'dialogue':
        body.push(para('Character', plain(`${part.name}${part.extension ? ` (${part.extension})` : ''}`)));
        if (part.parenthetical) body.push(para('Parenthetical', plain(`(${part.parenthetical})`)));
        body.push(para('Dialogue', runs(part.text)));
        break;
      case 'transition':
        body.push(para('Transition', plain(part.text)));
        break;
      case 'gap':
        break;
    }
  return body;
}

/** Writes the story as a Word document (the bytes of a .docx file). */
export async function buildDocxScript(project: StoryProject): Promise<Uint8Array> {
  const body = docxBody(project);
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
${body.join('\n')}
<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="2160" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>
</w:body></w:document>`;
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES);
  zip.file('_rels/.rels', ROOT_RELS);
  zip.file('word/_rels/document.xml.rels', DOC_RELS);
  zip.file('word/document.xml', document);
  zip.file('word/styles.xml', STYLES_XML);
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  log('export').info('Built the script', { format: 'docx', paragraphs: body.length, bytes: bytes.length });
  return bytes;
}
