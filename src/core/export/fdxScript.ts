import { emphasisSpans } from '../emphasis';
import { fileBase, type StoryProject } from '../isr';
import { log } from '../log';
import { scriptParts } from './fountainScript';

// The story as a Final Draft (.fdx) screenplay: the same script parts as Download your script's Fountain file
// (fountainScript.ts), as Final Draft paragraphs. Scene headings, action, characters, parentheticals, dialogue and
// transitions are Final Draft's own elements; Pen to Ink's notes (@passage, choices, @give…) and writers' notes ([[…]])
// are General paragraphs, which Pen to Ink reads back as notes. Opened in Final Draft it's an ordinary script;
// imported here again it gives the same story (tests/fountain-script.test.ts).

export function fdxFileName(project: StoryProject): string {
  return `${fileBase(project)}.fdx`;
}

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Text as Final Draft runs: bold, italic and underlined stretches get their Style. */
function runs(text: string): string {
  return emphasisSpans(text)
    .filter((s) => s.text)
    .map((s) => {
      const style = [s.b && 'Bold', s.i && 'Italic', s.u && 'Underline'].filter(Boolean).join('+');
      return `<Text${style ? ` Style="${style}"` : ''}>${xml(s.text)}</Text>`;
    })
    .join('');
}

const paragraph = (type: string, body: string) => `    <Paragraph Type="${type}">${body}</Paragraph>`;

/** Writes the story as a Final Draft document. */
export function buildFdxScript(project: StoryProject): string {
  const body: string[] = [];
  const title: string[] = [];
  for (const part of scriptParts(project))
    switch (part.kind) {
      case 'title':
        title.push(`    <Paragraph Alignment="Center" Type="Title"><Text>${xml(part.title)}</Text></Paragraph>`);
        if (part.author) title.push(`    <Paragraph Alignment="Center"><Text>Written by</Text></Paragraph>`, `    <Paragraph Alignment="Center"><Text>${xml(part.author)}</Text></Paragraph>`);
        break;
      case 'note-line':
        body.push(paragraph('General', `<Text>${xml(part.text)}</Text>`));
        break;
      case 'comment':
        body.push(paragraph('General', `<Text>${xml(`[[${part.text}]]`)}</Text>`));
        break;
      case 'heading':
        body.push(paragraph('Scene Heading', `<Text>${xml(part.text)}</Text>`));
        break;
      case 'action':
        body.push(paragraph('Action', runs(part.text)));
        break;
      case 'dialogue':
        body.push(paragraph('Character', `<Text>${xml(`${part.name}${part.extension ? ` (${part.extension})` : ''}`)}</Text>`));
        if (part.parenthetical) body.push(paragraph('Parenthetical', `<Text>${xml(`(${part.parenthetical})`)}</Text>`));
        body.push(paragraph('Dialogue', runs(part.text)));
        break;
      case 'transition':
        body.push(paragraph('Transition', `<Text>${xml(part.text)}</Text>`));
        break;
      case 'gap':
        break;
    }
  const doc = [
    '<?xml version="1.0" encoding="UTF-8" standalone="no" ?>',
    '<FinalDraft DocumentType="Script" Template="No" Version="5">',
    '  <Content>',
    ...body,
    '  </Content>',
    '  <TitlePage>',
    '   <Content>',
    ...title,
    '   </Content>',
    '  </TitlePage>',
    '</FinalDraft>',
    '',
  ].join('\n');
  log('export').info('Built the script', { format: 'fdx', paragraphs: body.length });
  return doc;
}
