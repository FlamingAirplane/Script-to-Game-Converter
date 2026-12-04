import type { ProcessedStory } from '../pipeline';
import { audioFileName, bytesToBase64, referencedAudio, type AudioAssets } from '../audio';
import { imageFileName, portraitFiles, referencedImages } from '../images';
import { log } from '../log';
import { conversationsOf } from '../conversations';
import { EXIT_PREFIX, fileBase } from '../isr';
import { cueSounds } from '../cues';
import { translationEntries } from './translations';
import { assertExportable, storyVersion } from './common';
import { forPlayers } from '../players';
import { PAGE_FLIPS } from '../pageFlips';
import { READER_CORE_JS } from '../readerCore.generated';

export { endingKey } from '../readerCore';
import { endingKey } from '../readerCore';

/**
 * The story's endings, for the "Endings found" tally: each ending passage, known by the last line a player reads in it.
 * Passages that share a last line count as one ending.
 */
export function endingLines(story: ProcessedStory): { total: number; byLine: Record<string, string> } {
  const project = forPlayers(story.project);
  const byLine: Record<string, string> = {};
  for (const id of story.analysis.endings) {
    if (!story.analysis.reachable.has(id)) continue;
    const p = project.passages.find((x) => x.id === id);
    const last = [...(p?.content ?? [])].reverse().find((b) => b.type === 'action' || b.type === 'dialogue' || b.type === 'transition');
    const key = last && 'text' in last ? endingKey(last.text) : '';
    if (key && !byLine[key]) byLine[key] = id;
  }
  return { total: new Set(Object.values(byLine)).size, byLine };
}

// "Playable story" export: one self-contained HTML file (Ink runtime + compiled story + a small
// book-style reader) that anyone can open in a browser to read and play the story. No game engine.
// The Ink runtime source is passed in so this module stays free of bundler- or Node-specific imports:
// the web app imports it with Vite's ?raw, the CLI reads it from node_modules.

/** Makes JavaScript source safe to place inside an inline <script> element. */
function scriptSafe(s: string): string {
  return s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
}

/** Makes JSON safe inside an inline <script>: in JSON, "<" can only occur inside strings, where \u003c is equivalent. */
function jsonSafe(s: string): string {
  return s.replace(/</g, '\\u003c');
}

function htmlText(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function playableFileName(story: ProcessedStory): string {
  return `${fileBase(story.project)}.html`;
}

/** How a playable story is built. */
export interface PlayableOptions {
  /**
   * A copy shared for feedback: readers get a Note button to jot down what they think of what's on the page, kept in
   * their browser and downloaded as a file for the writer (see readerNotes.ts, which brings them back into Review).
   */
  feedback?: boolean;
}

export function buildPlayableHtml(story: ProcessedStory, inkRuntimeJs: string, audio: AudioAssets = {}, images: AudioAssets = {}, options: PlayableOptions = {}): string {
  assertExportable(story);
  const { title, author, id } = story.project.project;
  const runtime = scriptSafe(inkRuntimeJs.replace(/\/\/# sourceMappingURL=.*$/m, ''));
  // Recorded clips are embedded as data URIs keyed by the file name used in #audio tags.
  const clips: Record<string, string> = {};
  for (const ref of referencedAudio(story.project)) {
    const a = audio[ref.id];
    if (a) clips[audioFileName(ref)] = `data:${a.mime};base64,${bytesToBase64(a.bytes)}`;
  }
  // Scene pictures likewise, keyed by the file name used in #image tags, with their descriptions.
  const pictures: Record<string, { src: string; alt: string }> = {};
  for (const ref of referencedImages(story.project)) {
    const a = images[ref.id];
    if (a) pictures[imageFileName(ref)] = { src: `data:${a.mime};base64,${bytesToBase64(a.bytes)}`, alt: ref.alt ?? '' };
  }
  const voices = Object.fromEntries(story.project.characters.filter((c) => c.voice).map((c) => [c.id, c.voice]));
  // The sounds writers attached to cues: cue tag (music:calm) → clip file, for the clips that made it in.
  const cueFiles = Object.fromEntries([...cueSounds(story.project)].map(([tag, ref]) => [tag, audioFileName(ref)]).filter(([, f]) => clips[f]));
  // Translations brought in on the Export page, only for text the story has: language → key → text.
  const t = story.project.translations;
  const keys = new Set(translationEntries(story.project).map((e) => e.key));
  const translations = t
    ? { languages: t.languages, strings: Object.fromEntries(Object.entries(t.strings).filter(([k]) => keys.has(k))) }
    : { languages: [] as string[], strings: {} };
  // Choices that need something, to show greyed out with what they need while the reader lacks it.
  const gated = story.generated.info.gated.map((g) => ({ p: g.passage, i: g.choiceId, t: g.text, needs: g.requirements.map((r) => ({ w: r.words, c: r.condition })), ...(g.forced ? { f: 1 } : {}) }));
  const hasVoiceClips = story.project.passages.some((p) => p.content.some((b) => b.type === 'dialogue' && b.audio && clips[audioFileName(b.audio)]));
  const meta = jsonSafe(
    JSON.stringify({
      title,
      author: author ?? '',
      saveKey: `narrative-bridge.play.${id}`,
      id,
      feedback: !!options.feedback,
      notesKey: `narrative-bridge.notes.${id}`,
      notesFile: `${fileBase(story.project)}-reader-notes.json`,
      endings: endingLines(story),
      endingsKey: `narrative-bridge.endings.${id}`,
      chosenKey: `narrative-bridge.chosen.${id}`,
      pageFlips: PAGE_FLIPS,
      version: storyVersion(story),
      voices,
      hasClips: hasVoiceClips,
      cueSounds: cueFiles,
      translations,
      gated,
      // Clues (@learn): the Journal lists the ones the reader has found out.
      journal: story.generated.info.journal,
      // Stats (@stat): shown under the running head, and each change noted on the page.
      stats: story.generated.info.stats,
      // Conversations that stand on their own: the title page offers each one to play by itself.
      one: story.project.standaloneConversations
        ? conversationsOf(story.project)
            .filter((c) => story.project.passages.some((x) => x.id === c.id))
            .map((c) => ({ id: c.id, t: c.title }))
        : [],
    }),
  );
  const clipJson = jsonSafe(JSON.stringify(clips));
  const pictureJson = jsonSafe(JSON.stringify(pictures));
  // Character portraits: speaker id (the #speaker tag) → picture file, for characters that have one.
  const portraitJson = jsonSafe(JSON.stringify(Object.fromEntries(Object.entries(portraitFiles(story.project)).filter(([, f]) => pictures[f]))));
  log('export').info('Built playable story', { cueSounds: Object.keys(cueFiles).length, clips: Object.keys(clips).length, pictures: Object.keys(pictures).length, voices: Object.keys(voices).length, storyBytes: story.compile.json!.length });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="generator" content="Pen to Ink">
<title>${htmlText(title)}</title>
<style>${PLAYER_CSS}</style>
</head>
<body>
<main class="book">
  <section id="cover" class="cover">
    <div class="orn">❦</div>
    <h1 id="title"></h1>
    <p id="author" class="author"></p>
    <div class="rule"></div>
    <div class="cover-actions">
      <button id="resume" class="btn primary" hidden>Continue reading</button>
      <button id="begin" class="btn">Begin</button>
    </div>
    <div id="one" class="cover-one" hidden><p class="colophon">Or play one conversation by itself:</p><div id="one-list" class="one-list"></div></div>
    <p id="endings-found" class="colophon" hidden></p>
    <p class="colophon">An interactive story. Your progress is saved in this browser.</p>
  </section>
  <section id="reader" class="reader" hidden>
    <header class="running-head"><span id="rh-title"></span><span class="tools"><select id="language" aria-label="Language" hidden></select><button id="sounds" class="link" aria-pressed="true">Sounds on</button><button id="voice" class="link" aria-pressed="false">Voices off</button><button id="undo" class="link" disabled>Undo</button><button id="restart" class="link">Start over</button><span class="text-size" role="group" aria-label="Text size"><button id="smaller" class="link" aria-label="Smaller text">A−</button><button id="larger" class="link" aria-label="Larger text">A+</button></span><button id="journal" class="link" aria-expanded="false" hidden></button><button id="note" class="link" hidden>✎ Note</button><button id="notes" class="link" hidden></button></span></header>
    <p id="stats" class="stats" aria-label="Stats" hidden></p>
    <p id="notice" class="notice" role="status" hidden></p>
    <div id="text" class="text" aria-live="polite"></div>
    <form id="note-box" class="note-box" hidden><p class="note-on"></p><textarea id="note-text" rows="3" aria-label="Your note" placeholder="What did you think of this part?"></textarea><span class="note-actions"><button type="submit" class="btn primary">Save note</button><button type="button" id="note-cancel" class="link">Cancel</button></span></form>
    <section id="journal-box" class="note-box" hidden aria-label="Journal"><h2>Journal</h2><ul id="journal-list"></ul><p id="journal-empty" class="note-help">Nothing yet: what you find out is kept here.</p><span class="note-actions"><button type="button" id="journal-close" class="link">Close</button></span></section>
    <section id="notes-box" class="note-box" hidden aria-label="Your notes"><h2>Your notes</h2><ol id="notes-list"></ol><p class="note-help">Notes stay in this browser until you download them. Send the file to the writer: they can bring your notes into their script.</p><span class="note-actions"><button type="button" id="notes-download" class="btn primary">Download notes for the writer</button><button type="button" id="notes-close" class="link">Close</button></span></section>
    <nav id="choices" class="choices"></nav>
  </section>
</main>
<script>${runtime}</script>
<script id="story-json" type="application/json">${jsonSafe(story.compile.json!)}</script>
<script id="story-meta" type="application/json">${meta}</script>
<script id="story-audio" type="application/json">${clipJson}</script>
<script id="story-pictures" type="application/json">${pictureJson}</script>
<script id="story-portraits" type="application/json">${portraitJson}</script>
<script>${PLAYER_JS}</script>
</body>
</html>
`;
}

const PLAYER_CSS = `
:root{--paper:#fefae0;--ink:#283618;--ink2:#3d4a24;--faded:#5d6440;--rule:#c9b97f;--rubric:#8f4f16;--pen:#606c38;
--serif:'Iowan Old Style','Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif}
*{box-sizing:border-box}html,body{margin:0;min-height:100%}
body{background:radial-gradient(ellipse at 50% 0%,#2d3c1a,#1d270f 70%);color:var(--ink);font:18px/1.7 var(--serif);padding:28px 16px;
-webkit-font-smoothing:antialiased;font-variant-numeric:oldstyle-nums}
.book{max-width:720px;margin:0 auto;background:var(--paper);min-height:calc(100vh - 56px);padding:56px 64px 48px;border-radius:2px 4px 4px 2px;
box-shadow:1px 1px 0 #f3ecc9,2px 2px 0 #ddd1a0,3px 3px 0 #f3ecc9,4px 4px 0 #cbbd84,0 18px 40px rgba(0,0,0,.5)}
.cover{text-align:center;padding-top:12vh}.orn{color:var(--rubric);font-size:30px}
h1{font-weight:400;font-size:42px;line-height:1.15;margin:10px 0 6px}.author{font-style:italic;color:var(--ink2);margin:0}
.rule{width:120px;border-top:1px solid var(--rule);margin:30px auto}
.cover-actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.colophon{margin-top:40px;font-size:14px;color:var(--faded);font-style:italic}
.btn{font:inherit;font-size:17px;font-variant:small-caps;text-transform:lowercase;letter-spacing:.08em;padding:8px 22px;border:1px solid var(--ink2);
background:transparent;color:var(--ink);border-radius:3px;cursor:pointer}.btn:hover{background:#fffdf1}
.btn.primary{background:var(--ink);color:var(--paper)}.btn.primary:hover{background:var(--rubric);border-color:var(--rubric)}
.running-head{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid var(--rule);padding-bottom:8px;margin-bottom:22px;
font-size:13px;font-variant:small-caps;text-transform:lowercase;letter-spacing:.2em;color:var(--faded)}
.tools{display:flex;gap:14px;letter-spacing:.06em}
.link{background:none;border:0;padding:0;font:inherit;color:var(--pen);cursor:pointer}.link:disabled{color:var(--rule);cursor:default}
.text p{margin:0 0 4px;text-indent:1.4em;text-align:justify;hyphens:auto}
.text>p:first-child{text-indent:0}.text>p:first-child:not(.dialogue)::first-letter{float:left;font-size:3.3em;line-height:.9;padding:4px 8px 0 0;color:var(--rubric)}
.scene{display:block;text-align:center;text-indent:0;font-size:13px;font-variant:small-caps;text-transform:lowercase;letter-spacing:.2em;color:var(--faded);margin:24px 0 10px}
.picture{margin:18px 0 22px;text-align:center}.game-exit{border:1px dashed #2f6458;border-radius:3px;padding:12px 16px;text-align:center}.game-exit p{margin:0 0 10px;font-style:italic}.game-played{text-align:center;color:#2f6458}.dialogue.with-portrait{display:flow-root}.portrait{float:left;width:64px;height:64px;object-fit:cover;border-radius:50%;margin:2px 14px 4px 0;box-shadow:0 1px 4px rgba(40,54,24,.25)}.picture img{max-width:100%;max-height:60vh;border-radius:2px;box-shadow:0 2px 10px rgba(40,54,24,.18)}
.scene:before{content:'❧';display:block;color:var(--rubric);font-size:18px;letter-spacing:0}
.text p.dialogue{text-indent:0;text-align:left;margin:10px 0 10px 2.2em}
.speaker{display:block;font-size:13px;font-variant:small-caps;text-transform:lowercase;letter-spacing:.16em;font-weight:600;color:var(--ink2)}
.paren{display:block;font-style:italic;color:var(--faded);font-size:16px}
.stats{margin:-6px 0 14px;text-align:center;font-size:14px;letter-spacing:.04em;color:var(--pen)}.text p.stat-change{text-indent:0;text-align:center;font-size:14px;color:var(--rubric);margin:6px 0}
.text p.chosen{text-indent:0;text-align:center;font-style:italic;color:var(--pen);margin:14px 0;font-size:16px}
.text p.dialogue.cut{text-align:center;margin:0;padding:10px 1.5em;background:rgba(40,54,24,.06);border-top:1px solid var(--rule)}.text p.dialogue.cut+p.dialogue.cut{border-top:0}.text p.cut.now{animation:cutin .45s ease-out}@keyframes cutin{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.text p.cut.now{animation:none}}
.text p.transition{text-indent:0;text-align:right;font-size:13px;font-variant:small-caps;text-transform:lowercase;letter-spacing:.14em;color:var(--faded)}
.choices{margin-top:22px;border-top:1px solid var(--rule);padding-top:12px;display:flex;flex-direction:column}
.choice{position:relative;text-align:left;font:italic 18px var(--serif);color:var(--ink);background:none;border:0;border-bottom:1px dotted var(--rule);
padding:10px 8px 10px 30px;cursor:pointer}.choice:before{content:'❧';position:absolute;left:4px;color:var(--rubric);font-style:normal}
.choice:hover,.choice:focus-visible{color:var(--pen);background:rgba(96,108,56,.1);outline:none}
.choice.continue{align-self:center;text-align:center;border:0;padding:8px 20px;font-style:normal;font-variant:small-caps;text-transform:lowercase;letter-spacing:.14em;color:var(--pen)}
.choice.continue:before{content:none}.choice.continue:after{content:' ›'}
.choice.chosen{color:var(--faded,#8a8a6a)}.choice.chosen:before{content:'✓';color:var(--faded,#8a8a6a);font-size:13px;top:12px}
.choice.locked{cursor:default;color:var(--faded,#8a8a6a);opacity:.75}.choice.locked:hover{background:none;color:var(--faded,#8a8a6a)}.choice.locked:before{content:'🔒';font-size:13px;top:12px}
.choice .needs{display:block;font-size:13px;font-style:normal;letter-spacing:.03em}
.choice .key{position:absolute;right:8px;top:50%;transform:translateY(-50%);font:600 11px ui-monospace,monospace;font-style:normal;color:var(--faded);border:1px solid var(--rule);border-radius:3px;padding:0 5px;line-height:16px;opacity:.75}.choice:has(.key){padding-right:36px}@media (hover:none){.choice .key{display:none}.choice:has(.key){padding-right:8px}}
.text [data-at]{scroll-margin-top:24px}.text .fresh{animation:fresh .5s ease-out both}@keyframes fresh{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.text .fresh{animation:none}}
#language{font:inherit;font-size:inherit;background:none;border:0;color:inherit;letter-spacing:inherit;cursor:pointer}
.end{text-align:center;color:var(--rubric);font-style:italic;font-size:22px;margin:30px 0 10px;letter-spacing:.1em}
.end-actions{text-align:center}.cover-one{margin-top:18px}.one-list{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.endings{text-align:center;font-size:15px;font-style:italic;color:var(--faded);margin:0 0 14px}
.text-size{display:inline-flex;gap:8px}.text-size .link{font-variant:normal;text-transform:none;letter-spacing:0}body{font-size:calc(18px * var(--size,1))}
.notice{font-size:15px;font-style:italic;color:var(--ink2);background:rgba(221,161,94,.16);border-left:2px solid var(--rubric);padding:8px 12px;margin:0 0 18px}
.note-box{margin:22px 0 0;padding:12px 14px;border:1px dashed var(--rule);border-radius:3px;background:rgba(255,253,241,.6)}
.note-box h2{font-weight:400;font-size:20px;margin:0 0 8px}.note-on{margin:0 0 8px;font-size:15px;font-style:italic;color:var(--ink2)}
.note-box textarea{width:100%;font:16px/1.5 var(--serif);padding:8px;border:1px solid var(--rule);border-radius:3px;background:#fffdf1;color:var(--ink)}
.note-actions{display:flex;gap:14px;align-items:center;margin-top:8px}.note-help{font-size:14px;color:var(--faded);font-style:italic}
#notes-list{padding-left:20px;margin:0}#notes-list li{margin:0 0 10px}#notes-list q{display:block;font-size:14px;color:var(--faded);font-style:italic}
@media (max-width:600px){body{padding:0;font-size:calc(17px * var(--size,1))}.book{padding:34px 22px;min-height:100vh;border-radius:0}h1{font-size:32px}
.running-head{flex-direction:column;gap:6px}.tools{flex-wrap:wrap;gap:4px 14px}}
.tools .link,.tools select{white-space:nowrap}
`;

const PLAYER_JS = `
(function () {
  // The reader's rules (cueKind, cuesIn, exitOf, chosenKey, cutsceneSeconds, endingKey…), compiled from core/readerCore.ts.
  ${READER_CORE_JS}
  var meta = JSON.parse(document.getElementById('story-meta').textContent);
  var json = document.getElementById('story-json').textContent;
  var $ = function (id) { return document.getElementById(id); };
  var story, lines = [], history = [];
  // Where the text the last choice led to begins (an index into lines): the next render fades it in and the page
  // scrolls to it, so the reader goes on from its first line rather than landing at its end.
  var freshFrom = null;
  function reducedMotion() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  // The first shown element of the text from line number at on.
  function shownFrom(at) {
    var all = $('text').querySelectorAll('[data-at]');
    for (var i = 0; i < all.length; i++) if (+all[i].getAttribute('data-at') >= at) return all[i];
    return null;
  }
  // A cutscene (lines tagged #cutscene) plays one line at a time, going on by itself: how many lines show so far
  // (null: all of them), and the timer for the next. Times as in players.ts: 1.2 s + 0.055 s a letter, 2 to 9 s.
  var reveal = null, cutTimer = null;
  function nextShown(n) {
    var i = n;
    while (i < lines.length && lines[i].cue) i++;
    return i < lines.length && lines[i].cut ? i + 1 : null;
  }
  function stopCutscene() { clearTimeout(cutTimer); cutTimer = null; reveal = null; }
  function playCutscene() {
    clearTimeout(cutTimer);
    if (reveal === null) return;
    cutTimer = setTimeout(function () { reveal = nextShown(reveal); render(); playCutscene(); }, cutsceneSeconds(String(lines[reveal - 1].text)) * 1000);
  }
  document.title = meta.title;
  $('title').textContent = meta.title;
  $('rh-title').textContent = meta.title;
  $('author').textContent = meta.author ? 'by ' + meta.author : '';

  // One save per story (not per version), so a revised edition of the story finds the reader's
  // place. Editions before this kept one key per version: "<saveKey>.<version>".
  function store(get, value) {
    try {
      if (get) {
        var s = JSON.parse(localStorage.getItem(meta.saveKey) || 'null');
        if (s) return s;
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(meta.saveKey + '.') === 0) {
            s = JSON.parse(localStorage.getItem(k) || 'null');
            if (s) { s.version = k.slice(meta.saveKey.length + 1); return s; }
          }
        }
        return null;
      }
      for (var j = localStorage.length - 1; j >= 0; j--) {
        var old = localStorage.key(j);
        if (old && old.indexOf(meta.saveKey + '.') === 0) localStorage.removeItem(old);
      }
      if (value === null) localStorage.removeItem(meta.saveKey);
      else localStorage.setItem(meta.saveKey, JSON.stringify(value));
    } catch (e) { return null; }
  }

  // ---- Choices taken before (in this read or an earlier one): greyed out, still clickable. A choice is known by
  // its passage and its text as written (see core/chosen.ts); Read again keeps them. ----
  var chosenBefore = {};
  try { (JSON.parse(localStorage.getItem(meta.chosenKey) || '[]') || []).forEach(function (k) { chosenBefore[k] = 1; }); } catch (e) {}
  function choiceId(c) { return idOf(c.tags || []); }
  function choiceKey(c) { return chosenId(choiceId(c), String(c.sourcePath || ''), String(c.text)); }
  function wasTaken(c) { return wasChosen(chosenBefore, choiceId(c), String(c.sourcePath || ''), String(c.text)); }
  function rememberChosen(c) {
    var k = choiceKey(c);
    if (wasTaken(c)) return;
    chosenBefore[k] = 1;
    try { localStorage.setItem(meta.chosenKey, JSON.stringify(Object.keys(chosenBefore))); } catch (e) {}
  }

  function newStory() {
    story = new inkjs.Story(json);
    story.onError = function (m) { console.error(m); };
    statValues = readStats();
  }

  // Stats (@stat): their values now, to notice what a passage or choice changed.
  var statValues = {};
  function readStats() {
    var out = {};
    meta.stats.forEach(function (s) { out[s.variable] = story.variablesState.$(s.variable); });
    return out;
  }
  function noteStats() {
    if (!meta.stats.length) return;
    var now = readStats();
    meta.stats.forEach(function (s) {
      var d = now[s.variable] - statValues[s.variable];
      if (d) lines.push({ stat: (d > 0 ? '+' : '−') + Math.abs(d) + ' ' + s.label });
    });
    statValues = now;
  }
  function showStats() {
    if (!meta.stats.length) return;
    var bar = $('stats');
    bar.hidden = false;
    bar.textContent = meta.stats.map(function (s) { return tr(s.label) + ' ' + (story ? story.variablesState.$(s.variable) : ''); }).join(' · ');
  }

  var tag = tagValue;

  // ---- Translations: a text's key is its words with spaces tidied, hashed (as in the translation sheet) ----
  var language = '';
  try { language = localStorage.getItem('narrative-bridge.play.language') || ''; } catch (e) {}
  if (meta.translations.languages.indexOf(language) < 0) language = '';
  function textKey(text) {
    var t = String(text).trim().replace(/\\s+/g, ' '), h = 0x811c9dc5;
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return 'nb_' + ('0000000' + h.toString(16)).slice(-8);
  }
  function tr(text) {
    if (!language || !text) return text;
    var row = meta.translations.strings[textKey(text)];
    return (row && row[language]) || text;
  }
  function languageLabel(code) {
    try { var n = new Intl.DisplayNames([code], { type: 'language' }).of(code); return n.charAt(0).toUpperCase() + n.slice(1); } catch (e) { return code; }
  }

  // ---- Locked choices: shown greyed out, with what they need, while the reader lacks it ----
  function holds(c) {
    switch (c.type) {
      case 'has_item': return story.variablesState.$('has_' + c.itemId) === true;
      case 'not': return !holds(c.condition);
      case 'and': return c.conditions.every(holds);
      case 'or': return c.conditions.some(holds);
      case 'compare':
        var v = story.variablesState.$(c.variableId), w = c.value;
        switch (c.op) { case '==': return v === w; case '!=': return v !== w; case '<': return v < w; case '<=': return v <= w; case '>': return v > w; case '>=': return v >= w; }
    }
    return false;
  }
  function lockedNow() {
    var c = story.currentChoices;
    if (!c.length || isPause() || exitName()) return [];
    var knot = (c[0].sourcePath || '').split('.')[0];
    var offered = c.map(function (x) { return x.text; });
    var offeredIds = c.map(function (x) { return choiceId(x); });
    var isOffered = function (g) { return offeredIds.indexOf(g.i) >= 0 || offered.indexOf(g.t) >= 0; };
    // While a forced choice is on offer, it's the only way on: nothing is shown as locked.
    if (meta.gated.some(function (g) { return g.p === knot && g.f && isOffered(g); })) return [];
    return meta.gated.filter(function (g) { return g.p === knot && !isOffered(g); }).map(function (g) {
      return { text: g.t, needs: g.needs.filter(function (n) { try { return !holds(n.c); } catch (e) { return false; } }).map(function (n) { return n.w; }) };
    }).filter(function (g) { return g.needs.length; });
  }

  // ---- Voices: recorded clips, else the browser's speech voice set for the character ----
  var clips = JSON.parse(document.getElementById('story-audio').textContent);
  var pictures = JSON.parse(document.getElementById('story-pictures').textContent);
  var portraits = JSON.parse(document.getElementById('story-portraits').textContent);
  var voiceOn = meta.hasClips;
  try { var pref = localStorage.getItem('narrative-bridge.play.voices'); if (pref) voiceOn = pref === 'on'; } catch (e) {}
  var queue = [], playing = null;
  function voiceLabel() { $('voice').textContent = voiceOn ? 'Voices on' : 'Voices off'; $('voice').setAttribute('aria-pressed', String(voiceOn)); }
  function stopVoices() {
    queue = [];
    if (playing && playing.pause) playing.pause();
    playing = null;
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  function nextVoice() {
    playing = null;
    var item = queue.shift();
    if (!item) return;
    if (item.audio && clips[item.audio]) {
      var a = new Audio(clips[item.audio]);
      playing = a;
      a.onended = a.onerror = nextVoice;
      a.play().catch(nextVoice);
    } else if (window.speechSynthesis && item.who) {
      var u = new SpeechSynthesisUtterance(plain(item.text)), v = meta.voices[item.who] || {};
      if (v.voiceName) u.voice = speechSynthesis.getVoices().filter(function (x) { return x.name === v.voiceName; })[0] || null;
      if (v.rate) u.rate = v.rate;
      if (v.pitch) u.pitch = v.pitch;
      u.onend = u.onerror = nextVoice;
      playing = u;
      speechSynthesis.speak(u);
    } else nextVoice();
  }
  var replaying = false;
  function speak(newLines) {
    if (!voiceOn || replaying) return;
    newLines.forEach(function (l) { if (l.speaker) queue.push(l); });
    if (!playing) nextVoice();
  }

  // ---- Cue sounds: music and ambience loop (one track each, faded), any other cue with a sound plays once ----
  var tracks = { music: null, ambience: null };
  function fadeTo(a, to, done) {
    var from = a.volume, start = Date.now();
    var timer = setInterval(function () {
      var t = Math.min(1, (Date.now() - start) / 700);
      a.volume = Math.max(0, Math.min(1, from + (to - from) * t));
      if (t >= 1) { clearInterval(timer); if (done) done(); }
    }, 30);
  }
  function setTrack(which, tag) {
    var cur = tracks[which];
    if (cur && cur.tag === tag) { if (cur.audio.paused) cur.audio.play().catch(function () {}); return; }
    if (cur) { var old = cur.audio; fadeTo(old, 0, function () { old.pause(); }); }
    tracks[which] = null;
    if (!tag || !meta.cueSounds[tag]) return;
    var a = new Audio(clips[meta.cueSounds[tag]]);
    a.loop = true;
    a.volume = 0;
    tracks[which] = { tag: tag, audio: a };
    a.play().then(function () { fadeTo(a, 0.7); }).catch(function () {}); // tried again at the next click
  }
  // The music and ambience follow the story: where they stand after every cue read so far (after an undo too).
  function syncBackground() {
    var music = null, ambience = null;
    if (soundsOn) lines.forEach(function (l) {
      if (!l.cue) return;
      cuesIn([l.cue]).forEach(function (c) {
        var k = cueKind(c.name);
        if (k === 'stop_music' || (k === 'music' && !c.value)) music = null;
        else if (k === 'stop_ambience' || (k === 'ambience' && !c.value)) ambience = null;
        else if (k === 'music' && meta.cueSounds[c.tag]) music = c.tag;
        else if (k === 'ambience' && meta.cueSounds[c.tag]) ambience = c.tag;
      });
    });
    setTrack('music', music);
    setTrack('ambience', ambience);
  }
  function playSounds(newLines) {
    if (!soundsOn) return;
    newLines.forEach(function (l) {
      if (!l.cue) return;
      cuesIn([l.cue]).forEach(function (c) {
        if (cueKind(c.name) === 'sound' && meta.cueSounds[c.tag]) new Audio(clips[meta.cueSounds[c.tag]]).play().catch(function () {});
      });
    });
  }

  // ---- Book sounds: a page turn on a choice (recorded paper flips, CC0, embedded; the synthesised turn until
  // they're decoded or if they can't be), a bell at the end ----
  var soundsOn = true, actx = null;
  try { soundsOn = localStorage.getItem('narrative-bridge.play.sounds') !== 'off'; } catch (e) {}
  function ac() {
    if (!soundsOn || !window.AudioContext) return null;
    try { actx = actx || new AudioContext(); if (actx.state === 'suspended') actx.resume(); return actx; } catch (e) { return null; }
  }
  function env(c, peak, a, d) { var g = c.createGain(), t = c.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); return g; }
  var flips = null;
  function loadFlips(c) {
    if (flips) return;
    flips = [];
    meta.pageFlips.forEach(function (uri) {
      fetch(uri).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return c.decodeAudioData(b); })
        .then(function (buf) { flips.push(buf); }).catch(function () {});
    });
  }
  function pageTurn() {
    var c = ac(); if (!c) return;
    loadFlips(c);
    if (flips.length) {
      var s = c.createBufferSource(); s.buffer = flips[Math.floor(Math.random() * flips.length)];
      s.playbackRate.value = 0.94 + Math.random() * 0.12;
      var g = c.createGain(); g.gain.value = 0.5;
      s.connect(g).connect(c.destination); s.start();
      return;
    }
    var buf = c.createBuffer(1, Math.ceil(c.sampleRate * 0.45), c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource(); src.buffer = buf;
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(900, c.currentTime); bp.frequency.exponentialRampToValueAtTime(3800, c.currentTime + 0.32);
    src.connect(bp).connect(env(c, 0.13, 0.06, 0.32)).connect(c.destination); src.start(); src.stop(c.currentTime + 0.45);
  }
  function chime() {
    var c = ac(); if (!c) return;
    [[660, 0.07], [1320, 0.035], [1980, 0.02], [2640, 0.012]].forEach(function (p) {
      var o = c.createOscillator(); o.frequency.value = p[0];
      o.connect(env(c, p[1], 0.01, 1.8)).connect(c.destination); o.start(); o.stop(c.currentTime + 2);
    });
  }
  function soundsLabel() { $('sounds').textContent = soundsOn ? 'Sounds on' : 'Sounds off'; $('sounds').setAttribute('aria-pressed', String(soundsOn)); }

  function continueStory() {
    var from = lines.length;
    stopCutscene();
    while (story.canContinue) {
      var raw = (story.Continue() || '').trim();
      noteStats(); // what changed before this line, noted before it
      var tags = story.currentTags || [];
      // One conversation by itself: back in the world, it's over (in the game, the player walks on).
      if (only && tags.indexOf('world') >= 0) { worldReached = true; break; }
      // Cues for the game (#music:calm) come before the line they're on, or alone at the end of a passage.
      cuesIn(tags).forEach(function (c) { lines.push({ cue: c.tag }); });
      if (!raw) continue;
      var read = readLine(raw, tags);
      var line = { text: read.text, scene: tag(tags, 'scene'), transition: tags.indexOf('transition') >= 0, audio: tag(tags, 'audio'), image: tag(tags, 'image'), who: read.who, cut: tags.indexOf('cutscene') >= 0 };
      if (read.who !== null) {
        if (read.speaker) line.speaker = read.speaker;
        line.paren = tag(tags, 'paren');
      }
      lines.push(line);
    }
    noteStats();
    speak(lines.slice(from));
    if (!replaying) playSounds(lines.slice(from));
    if (!replaying) for (var c = from; c < lines.length; c++) if (lines[c].cut) { reveal = c + 1; playCutscene(); break; }
  }

  // Story text with its emphasis (<i>, <b>, <u>) as italics, bold and underline; everything else stays text.
  function appendRich(parent, text) {
    var on = { i: 0, b: 0, u: 0 }, last = 0, re = /<([/]?)([ibu])>/g, m;
    function push(s) {
      if (!s) return;
      var node = document.createTextNode(s);
      if (on.u) { var u = document.createElement('u'); u.appendChild(node); node = u; }
      if (on.b) { var b = document.createElement('strong'); b.appendChild(node); node = b; }
      if (on.i) { var i = document.createElement('em'); i.appendChild(node); node = i; }
      parent.appendChild(node);
    }
    while ((m = re.exec(text))) {
      push(text.slice(last, m.index));
      on[m[2]] = Math.max(0, on[m[2]] + (m[1] ? -1 : 1));
      last = re.lastIndex;
    }
    push(text.slice(last));
  }
  function plain(text) { return String(text).replace(/<[/]?[ibu]>/g, ''); }

  function el(tagName, cls, text) {
    var e = document.createElement(tagName);
    if (cls) e.className = cls;
    if (text != null) appendRich(e, String(text));
    return e;
  }

  // The Journal: the clues (@learn) the reader knows now.
  function journal() {
    if (!meta.journal.length) return;
    var known = meta.journal.filter(function (j) { return story && story.variablesState.$(j.variable) === true; });
    $('journal').hidden = false;
    $('journal').textContent = 'Journal (' + known.length + ')';
    var list = $('journal-list');
    list.textContent = '';
    known.forEach(function (j) { list.appendChild(el('li', '', tr(j.text))); });
    $('journal-empty').hidden = known.length > 0;
  }
  $('journal').onclick = function () {
    var box = $('journal-box');
    box.hidden = !box.hidden;
    $('journal').setAttribute('aria-expanded', String(!box.hidden));
  };
  $('journal-close').onclick = function () { $('journal-box').hidden = true; $('journal').setAttribute('aria-expanded', 'false'); };

  function render() {
    journal();
    showStats();
    var box = $('text');
    box.textContent = '';
    syncBackground();
    var fresh = freshFrom;
    freshFrom = null; // once: a later render (a cutscene's next line, a language change) doesn't fade it in again
    var put = box.appendChild.bind(box), add = function (e, at) {
      e.setAttribute('data-at', at);
      if (fresh !== null && at >= fresh && !reducedMotion()) e.classList.add('fresh');
      return put(e);
    };
    lines.forEach(function (l, at) {
      var box = { appendChild: function (e) { return add(e, at); } };
      if (reveal !== null && at >= reveal) return; // a cutscene line still to come
      if (l.pause || l.cue) return; // a Continue break: the page simply goes on; a cue plays, it isn't read
      if (l.stat) { box.appendChild(el('p', 'stat-change', l.stat)); return; }
      if (l.chosen && l.chosen.indexOf('${EXIT_PREFIX}') === 0) { box.appendChild(el('p', 'chosen game-played', '⇥ the game played here ⇤')); return; }
      if (l.chosen) { box.appendChild(el('p', 'chosen', tr(l.chosen))); return; }
      if (l.scene) box.appendChild(el('span', 'scene', tr(l.scene)));
      var pic = l.image && pictures[l.image];
      if (pic) {
        var fig = el('figure', 'picture'), img = el('img');
        img.src = pic.src;
        img.alt = pic.alt;
        fig.appendChild(img);
        box.appendChild(fig);
      }
      if (l.speaker) {
        var face = l.who && portraits[l.who] && pictures[portraits[l.who]];
        var p = el('p', (face ? 'dialogue with-portrait' : 'dialogue') + (l.cut ? ' cut' : '') + (l.cut && reveal !== null && at === reveal - 1 ? ' now' : ''));
        if (face) {
          var img = el('img', 'portrait');
          img.src = face.src;
          img.alt = '';
          p.appendChild(img);
        }
        p.appendChild(el('span', 'speaker', tr(l.speaker)));
        if (l.paren) p.appendChild(el('span', 'paren', '(' + tr(l.paren) + ')'));
        appendRich(p, tr(l.text));
        box.appendChild(p);
      } else box.appendChild(el('p', l.transition ? 'transition' : '', tr(l.text)));
    });
    var nav = $('choices');
    nav.textContent = '';
    if (reveal !== null) {
      // A cutscene is playing: the choices come once it's over.
      var skip = el('button', 'choice continue', 'Skip the cutscene');
      skip.onclick = function () { stopCutscene(); render(); };
      nav.appendChild(skip);
      $('undo').disabled = !history.length;
      return;
    }
    if (only && worldReached) {
      nav.appendChild(el('p', 'end', '— End of the conversation —'));
      nav.appendChild(el('p', 'endings', 'In the game, the player is back in the world now, free to talk to someone else.'));
      var acts = el('div', 'end-actions');
      var again1 = el('button', 'btn', 'Play it again');
      again1.onclick = function () { beginOne(only); };
      var cover = el('button', 'btn', 'Back to the title page');
      cover.onclick = toCover;
      acts.appendChild(again1);
      acts.appendChild(cover);
      nav.appendChild(acts);
      $('undo').disabled = !history.length;
      return;
    }
    var choices = story.currentChoices;
    if (!choices.length) {
      if (lines.length) chime();
      nav.appendChild(el('p', 'end', '❦ The End ❦'));
      var found = foundEnding();
      if (found) nav.appendChild(el('p', 'endings', found));
      var again = el('div', 'end-actions');
      var b = el('button', 'btn', 'Read again');
      b.onclick = startOver;
      again.appendChild(b);
      nav.appendChild(again);
    }
    var pause = isPause();
    var exit = exitName();
    if (exit) {
      // An exit to the game: in a game, gameplay happens here until the game resumes the story.
      var box2 = el('div', 'game-exit');
      box2.appendChild(el('p', '', 'The game takes over here (' + exit + '). In the game, the player plays until it resumes the story.'));
      var r = el('button', 'choice continue', 'Resume the story');
      r.onclick = function (e) { choose(choices[0].index, choices[0].text, e && e.detail === 0); };
      box2.appendChild(r);
      nav.appendChild(box2);
      $('undo').disabled = !history.length;
      return;
    }
    choices.forEach(function (c, n) {
      var before = !pause && wasTaken(c);
      var b = el('button', pause ? 'choice continue' : before ? 'choice chosen' : 'choice', tr(c.text));
      if (before) { b.title = 'You’ve chosen this before'; b.setAttribute('aria-label', tr(c.text) + ' (chosen before)'); }
      if (!pause && choices.length > 1 && n < 9) { var k = el('span', 'key', String(n + 1)); k.setAttribute('aria-hidden', 'true'); b.appendChild(k); }
      b.onclick = function (e) { choose(c.index, c.text, e && e.detail === 0); };
      nav.appendChild(b);
    });
    lockedNow().forEach(function (g) {
      var b = el('button', 'choice locked', tr(g.text));
      b.disabled = true;
      b.appendChild(el('span', 'needs', 'needs ' + g.needs.map(tr).join(', ')));
      nav.appendChild(b);
    });
    $('undo').disabled = !history.length;
  }

  function save() { if (only) return; store(false, { version: meta.version, state: story.state.toJson(), lines: lines, history: history }); }

  // A save from another version of the story: read it again from the start, making the same
  // choices, so the new version's text and variables apply. Stops at the first choice the new
  // version no longer offers. Returns true if every choice was found.
  function replay(saved) {
    var chosen = (saved.lines || []).filter(function (l) { return l.chosen; }); // each with its text and, when the story had ids, the choice's id (cid)
    newStory(); lines = []; history = [];
    replaying = true;
    var take = function (c) {
      history.push({ state: story.state.toJson(), lines: lines.slice() });
      if (history.length > 50) history.shift();
      var pause = isPause();
      story.ChooseChoiceIndex(c.index);
      var taken = { chosen: c.text }; if (choiceId(c)) taken.cid = choiceId(c); if (pause) taken.pause = true;
      lines.push(taken);
      continueStory();
    };
    try {
      continueStory();
      for (var i = 0, steps = 0; i < chosen.length && steps < 10000; steps++) {
        var want = chosen[i];
        var match = (want.cid && story.currentChoices.filter(function (c) { return choiceId(c) === want.cid; })[0]) || story.currentChoices.filter(function (c) { return c.text === want.chosen; })[0];
        if (match) { take(match); i++; }
        else if (isPause()) take(story.currentChoices[0]); // a Continue break added since the save
        else if (want.chosen === 'Continue') i++; // a Continue break removed since the save
        else return false;
      }
      return true;
    } finally { replaying = false; }
  }

  // An exit to the game (see inkgen.ts): its name, or null.
  function exitName() {
    var c = story.currentChoices;
    return c.length === 1 ? exitOf(c[0].text) : null;
  }

  // A Continue break: the only thing to do is go on (see inkgen.ts).
  function isPause() {
    return isContinueOnly(story.currentChoices.map(function (c) { return c.text; }));
  }

  function notice(text) {
    $('notice').textContent = text || '';
    $('notice').hidden = !text;
  }

  // byKey: chosen from the keyboard, so the keyboard focus moves on to the next choices.
  function choose(index, text, byKey) {
    history.push({ state: story.state.toJson(), lines: lines.slice() });
    if (history.length > 50) history.shift();
    stopVoices();
    notice('');
    pageTurn();
    var pause = isPause();
    if (!pause && !exitName()) story.currentChoices.forEach(function (c) { if (c.index === index) rememberChosen(c); });
    var cid = null; story.currentChoices.forEach(function (c) { if (c.index === index) cid = choiceId(c); });
    story.ChooseChoiceIndex(index);
    var from = lines.length;
    var taken = { chosen: text }; if (cid) taken.cid = cid; if (pause) taken.pause = true;
    lines.push(taken);
    freshFrom = from;
    continueStory();
    render();
    save();
    // The start of what the choice led to, at the top of the page, to read on from its first line.
    var first = shownFrom(from);
    if (first) first.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    if (byKey) { var next = $('choices').querySelector('button'); if (next) next.focus({ preventScroll: true }); }
  }

  function undo() {
    var h = history.pop();
    if (!h) return;
    story.state.LoadJson(h.state);
    lines = h.lines;
    worldReached = false;
    stopCutscene();
    render();
    save();
    // Back at the choice: the choices, with the text just before them.
    $('choices').scrollIntoView({ block: 'end' });
  }

  function open() { $('cover').hidden = true; $('reader').hidden = false; window.scrollTo(0, 0); }

  function begin() {
    stopVoices();
    notice('');
    only = null; worldReached = false;
    newStory(); lines = []; history = [];
    continueStory(); render(); save(); open();
  }

  // One conversation by itself, as when the game starts it: not saved, and over when it goes back to the world.
  var only = null, worldReached = false;
  function beginOne(id) {
    stopVoices();
    notice('');
    only = id; worldReached = false;
    newStory(); lines = []; history = [];
    try { story.ChoosePathString(id); } catch (e) {}
    continueStory(); render(); open();
  }

  function toCover() { stopVoices(); only = null; $('reader').hidden = true; $('cover').hidden = false; window.scrollTo(0, 0); }

  if (meta.one && meta.one.length) {
    $('one').hidden = false;
    meta.one.forEach(function (c) {
      var b = el('button', 'btn', '💬 ' + c.t);
      b.onclick = function () { beginOne(c.id); };
      $('one-list').appendChild(b);
    });
  }

  function startOver() {
    if (only) { beginOne(only); return; }
    if (history.length && !confirm('Start the story again from the beginning?')) return;
    store(false, null);
    begin();
  }

  var saved = store(true);
  if (saved && saved.state) {
    $('resume').hidden = false;
    $('begin').textContent = 'Start over';
    $('resume').onclick = function () {
      try {
        if (saved.version === meta.version) {
          newStory();
          story.state.LoadJson(saved.state);
          lines = saved.lines || []; history = saved.history || [];
        } else {
          notice(replay(saved)
            ? 'This story has been revised since you last read it. You are back where you left off.'
            : 'This story has been revised since you last read it. Some of your earlier choices are no longer in it, so you pick up from the last part that still matches.');
          save();
        }
        render(); open();
        // Back where the reader left off: their last choice, and the text it led to.
        for (var at = lines.length - 1; at >= 0; at--) if (lines[at].chosen) { var mark = shownFrom(at); if (mark) mark.scrollIntoView({ block: 'start' }); break; }
      } catch (e) { begin(); }
    };
  }
  // Keys: 1–9 take a choice; Enter or Space goes on at a Continue (or skips a cutscene); Backspace undoes.
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || !story || $('reader').hidden) return;
    var t = e.target, tagName = t && t.tagName;
    if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT' || (t && t.isContentEditable)) return;
    var buttons = $('choices').querySelectorAll('button.choice:not([disabled])');
    if (/^[1-9]$/.test(e.key) && buttons[+e.key - 1]) { e.preventDefault(); buttons[+e.key - 1].click(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && tagName !== 'BUTTON' && buttons.length === 1) { e.preventDefault(); buttons[0].click(); return; }
    if (e.key === 'Backspace' && !$('undo').disabled) { e.preventDefault(); undo(); }
  });
  $('begin').onclick = begin;
  $('undo').onclick = undo;
  $('restart').onclick = startOver;
  voiceLabel();
  soundsLabel();
  $('sounds').onclick = function () {
    soundsOn = !soundsOn;
    try { localStorage.setItem('narrative-bridge.play.sounds', soundsOn ? 'on' : 'off'); } catch (e) {}
    soundsLabel();
    syncBackground();
  };
  if (meta.translations.languages.length) {
    var pick = $('language');
    [''].concat(meta.translations.languages).forEach(function (code) {
      var o = el('option', '', code ? languageLabel(code) : 'As written');
      o.value = code;
      pick.appendChild(o);
    });
    pick.value = language;
    pick.hidden = false;
    pick.onchange = function () {
      language = pick.value;
      try { localStorage.setItem('narrative-bridge.play.language', language); } catch (e) {}
      if (story) render();
    };
  }
  // Reader notes, in a copy shared for feedback: a note on what's on the page (the last line shown is its anchor,
  // which readerNotes.ts matches back to the script), kept in this browser and downloaded as a file for the writer.
  if (meta.feedback) {
    var notes = [];
    try { notes = JSON.parse(localStorage.getItem(meta.notesKey) || '[]') || []; } catch (e) {}
    var plain = function (t) { return String(t || '').replace(/<[^>]+>/g, ''); };
    var notesLabel = function () { $('notes').textContent = 'Notes (' + notes.length + ')'; $('notes').hidden = !notes.length; };
    var keepNotes = function () { try { localStorage.setItem(meta.notesKey, JSON.stringify(notes)); } catch (e) {} notesLabel(); };
    var anchor = function () {
      for (var i = lines.length - 1; i >= 0; i--) if (lines[i].text && !lines[i].chosen && (reveal === null || i < reveal)) return lines[i];
      return null;
    };
    var drawNotes = function () {
      var list = $('notes-list');
      list.textContent = '';
      notes.forEach(function (n, i) {
        var li = document.createElement('li');
        if (n.quote) { var q = document.createElement('q'); q.textContent = (n.speaker ? n.speaker + ': ' : '') + n.quote; li.appendChild(q); }
        li.appendChild(document.createTextNode(n.note + ' '));
        var del = el('button', 'link', 'remove');
        del.onclick = function () { notes.splice(i, 1); keepNotes(); drawNotes(); };
        li.appendChild(del);
        list.appendChild(li);
      });
    };
    $('note').hidden = false;
    notesLabel();
    $('note').onclick = function () {
      var a = anchor();
      $('notes-box').hidden = true;
      $('note-box').querySelector('.note-on').textContent = a ? 'On: “' + plain(a.text).slice(0, 140) + '”' : 'On the start of the story';
      $('note-box').hidden = false;
      $('note-text').focus();
    };
    $('note-cancel').onclick = function () { $('note-box').hidden = true; };
    $('note-box').onsubmit = function (e) {
      e.preventDefault();
      var text = $('note-text').value.trim();
      if (!text) return;
      var a = anchor();
      notes.push({ quote: a ? plain(a.text) : '', speaker: a && a.speaker ? a.speaker : undefined, note: text, at: new Date().toISOString() });
      $('note-text').value = '';
      $('note-box').hidden = true;
      keepNotes();
      notice('Note saved. Notes (' + notes.length + ') shows them, ready to send to the writer.');
    };
    $('notes').onclick = function () { $('note-box').hidden = true; drawNotes(); $('notes-box').hidden = false; };
    $('notes-close').onclick = function () { $('notes-box').hidden = true; };
    $('notes-download').onclick = function () {
      var data = JSON.stringify({ format: 'narrative-bridge-reader-notes', version: 1, story: meta.title, storyId: meta.id, notes: notes }, null, 2);
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.download = meta.notesFile;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    };
  }
  // Endings found: which of the story's endings this reader has reached, known by the last line read before The End.
  var endingsFound = {};
  try { (JSON.parse(localStorage.getItem(meta.endingsKey) || '[]') || []).forEach(function (k) { endingsFound[k] = 1; }); } catch (e) {}
  function endingsLabel() {
    var n = Object.keys(endingsFound).length;
    return meta.endings.total > 1 && n ? 'Endings found: ' + Math.min(n, meta.endings.total) + ' of ' + meta.endings.total : '';
  }
  function foundEnding() {
    for (var i = lines.length - 1; i >= 0; i--) {
      if (lines[i].chosen || !lines[i].text) continue;
      var key = endingKey(lines[i].text);
      var id = meta.endings.byLine[key];
      if (id && !endingsFound[id]) {
        endingsFound[id] = 1;
        try { localStorage.setItem(meta.endingsKey, JSON.stringify(Object.keys(endingsFound))); } catch (e) {}
      }
      break;
    }
    return endingsLabel();
  }
  if (endingsLabel()) { $('endings-found').textContent = endingsLabel(); $('endings-found').hidden = false; }
  // Text size, remembered for every story in this browser.
  var size = 1;
  try { size = +localStorage.getItem('narrative-bridge.play.size') || 1; } catch (e) {}
  function applySize() {
    document.documentElement.style.setProperty('--size', String(size));
    $('smaller').disabled = size <= 0.85;
    $('larger').disabled = size >= 1.5;
    try { localStorage.setItem('narrative-bridge.play.size', String(size)); } catch (e) {}
  }
  $('smaller').onclick = function () { size = Math.max(0.85, Math.round((size - 0.1) * 100) / 100); applySize(); };
  $('larger').onclick = function () { size = Math.min(1.5, Math.round((size + 0.1) * 100) / 100); applySize(); };
  applySize();
  $('voice').onclick = function () {
    voiceOn = !voiceOn;
    try { localStorage.setItem('narrative-bridge.play.voices', voiceOn ? 'on' : 'off'); } catch (e) {}
    if (!voiceOn) stopVoices();
    voiceLabel();
  };
})();
`;
