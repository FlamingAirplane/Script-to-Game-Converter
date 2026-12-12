# What's new in Narrative Bridge

## Unreleased

- **Keep your script file up to date.** In Chrome and Edge, Export → *Your script*: choose your own script file in the Save
  window (Fountain, Final Draft or Word) and an **Update “name”** button appears, writing your latest changes into that
  same file with one click, no more Save windows. In other browsers the files still download.

## 0.5.0 — 2026-12-10

- **Your edits, marked in the contents.** In Review, a scene you added since bringing your script in is marked *new*,
  and one you changed is marked *edited*. An empty scene says it has no lines yet (not *no narrative content*).
- **What changed since you brought it in.** Export → *Your script* says what you've changed since the script came in
  (*2 scenes changed · 1 new scene · 1 new character*), or that it's your script as it was; *See what changed* shows each
  scene's lines and choices, old and new, the way comparing a draft does. Worked out from the script the project keeps.
- **Your script as Word.** Export → *Your script* also downloads a Word (.docx) file: the same script in screenplay
  styles (Scene Heading, Action, Character, Parenthetical, Dialogue, Transition, in Courier at the usual indents), with
  Pen to Ink's notes as General paragraphs and bold, italic and underline kept. Word, Pages and Google Docs open it;
  importing it again gives the same story. Notes typed into a Word script (`@passage`, `+ [Choice] -> scene`…) are now
  read too, and a Word script without dialogue, written in an *Action* style, is read as a screenplay.
- **No more big gaps around the tabs.** A banner shown between the top bar and the tabs (an older save reminder, a
  new-edition notice) moved the tabs into the row meant for the page, leaving large empty bands above and below them.
  The page is now laid out as a column, so a banner only takes its own height.
- **Conversations that stand on their own.** For a game where the player talks to anyone in any order: Story settings →
  *Each conversation stands on its own* (or `@standalone` in a script). The game starts each conversation itself, so
  none has to be reached from the start, opened by another, or lead to an ending, and *Things to check* stops asking for
  that (something only the game gives becomes a note). The whole game's dialogue stays in the one file the game gets.
  Test any conversation by itself: Playtest's new *Play* list (next to Voices), and on the playable page's title page.
  The playable page's large first letter no longer lands on a speaker's name.
- **Your script as Final Draft.** Export → *Your script* now also downloads a Final Draft (.fdx) file: the same script as
  the Fountain download, in Final Draft's own elements (scene headings, action, characters, parentheticals, dialogue,
  transitions, bold and italic), with Pen to Ink's notes as General paragraphs. Importing it again gives the same
  story. Notes typed into Final Draft as General paragraphs (`@passage`, `+ [Choice] -> scene`…) are now read too.
- **Download your script.** Export → *Your script* gives the story back as a screenplay (a Fountain file: Final Draft,
  Highland, Fade In, WriterSolo and Beat open it) with every change made in Pen to Ink: edited lines, new scenes,
  characters and choices, written as Pen to Ink's short notes. Bringing it back in gives the same story (tested for
  every sample). Suggestions still waiting for your OK aren't included; pictures, voices and recordings stay in the project.
- **Two ways in, at the top of the first page.** *Bring in your script…* and *Start writing from scratch* sit right
  under the introduction, so neither needs a scroll to find. After starting over a story with the same name, the note
  says the earlier one is kept (not *“Untitled story” was replaced by “Untitled story”*), and *Group from here…* waits
  until a story has more than three scenes.
- **Long scene titles fit.** Where a choice leads shows the whole title (the box grows with it, and hovering shows it
  in full), and *Turn this line into a choice* lists scenes like the other scene lists: grouped in a long story.
- **Scene lists that work in a long story.** Wherever you pick a scene (where a choice leads, *After this scene*, where
  the story starts, a new scene's place), a story of more than a dozen scenes lists them under their conversation or
  act, and each by its own title: no more *Continue to* in front of every one, so typing a title's first letters in an
  open list jumps to it.
- **Questions asked in the page.** Naming a new character, item, act, group or conversation, and confirming a delete,
  now happen in a small card in Pen to Ink's own style (Enter answers, Esc cancels) instead of the browser's box with the
  site's address on it.
- **Start writing from scratch.** No script needed: on Import, *start writing from scratch* (beside the sample) opens
  a story with one empty scene in Review, the cursor in its first line. A scene with no choices now says what comes
  after it (*the story ends after this scene*, *goes straight on*, or *nothing comes after this scene yet*).
- **The reminder to save a copy no longer moves the page.** It floats at the bottom of the window instead of pushing
  the tabs and everything under them down when it appears.
- **Fixes from a pass over every page.** On a phone, Playtest showed no story text (the toolbar squeezed it out) and its
  choices spilled over the side panel: the story now has room, with the panel below it. The *Conversations* map listed
  each conversation's scenes as things it "gives" (and called a scene by an item's name when they shared an id); the
  *Outline* of a story with conversations listed them under *Not reached from the start*; it now shows each conversation
  in turn. Conditions read in full, with a stat's own name (*Charm is at least 30*, and *Charm is below 30* rather than
  *not charm at least 30*). In the writer's view: the tab shortcuts follow the tabs shown (⌘1–5), *Story settings* drops
  developer details (and its variables can be told apart), the once-only marker is *1×* / *↻* rather than Ink's `*` / `+`,
  the first scene of a conversation says so (not *starts here*), and the last few *passages* are *scenes*. *Show what to
  check* and *Things to check* open the notes even after the Logbook was last shown. Plain links follow the theme, not
  the browser's blue. Pasted text converts with **Convert**, not *Convert 1 file*. Unlabelled fields in Story settings
  and Playtest have names for screen readers.
- **Readers' notes stand out in Review.** A note brought in from a play link shows as a margin note, *a reader said*,
  beside the line it's about, instead of faint grey text a writer could miss, and Review's contents mark each scene
  that has some (*✎ 2 from readers*).
- **Read, play, fix.** Playtest has **✎ Edit this scene**, which opens the scene you're reading in Review. Review says
  **After this scene** (or *If none of its choices can be picked*) instead of *Then* and *Fallback*, and the map's scene
  panel says **+ Pause here**, like Review's **+ Pause**.
- **Writing in Review without detours.** New lines start empty with the cursor in them (dialogue goes to whoever is
  likely to speak next); **+** beside a line adds one just below it; *+ New character…* in the speaker list; new choices
  have their words selected; *the player has / gets something new…* make an item and use it at once; numbers in
  conditions and changes are edited in place; and *Things to check* explains problems in scenes and choices, not
  passages and diverts.
- **A writer's view, by default.** Pen to Ink now opens with only what a writer needs, in a writer's words. Everything a
  game developer needs (the Ink tab, ids and line numbers, voice and recording tools, exits to the game and cues,
  simulated game state and test runs, the Logbook, and the Twine, Ren'Py, Unity and Unreal exports) is one switch away:
  **Menu → Tools for game developers**, remembered in this browser. For writers: the first screen asks for *Your script*
  and *How should it be read?* (*As I wrote it* or *Suggest choices for me*), with *Add to your script* buttons in words
  instead of `@passage`; passages are *scenes* throughout; *Diagnostics* is *Things to check*, with every note worded
  plainly; after a conversion, **▶ Play it now**; Playtest shows *What the reader has*; toggles say what they do
  (*Dialogue only*, *Show locked choices*); the map saves *as a picture*; and Export says how to hand the story to a
  developer. The user guide and the writers' guide follow.
- **Fold groups of passages, in Review and on the story map.** A story's conversations (or, in a story without them, its
  acts) fold to one line in Review's contents and to one card on the story map, with *Fold all* / *Unfold all*; a group
  folded on one page is folded on the other. For a long story with no groups yet, *Group from here…* in the contents
  starts a named group at the selected passage (an act, so the story plays the same), taking the passages after it up
  to the next group; use it again further down to split it.
- **Review, reorganised.** In a story with conversations, the contents list is grouped under each conversation, with
  what opens it, and a conversation's passages start with a banner saying what opens it, what it gives and whether it
  ends the story (*Change…* opens its settings). Choices are compact: the choice and where it goes on one line (long
  text wraps instead of being cut off), its conditions and effects on a quieter line below; the `+`/`*` marker toggles
  once only, and *forced* appears only once a choice has a condition. On phones the editor uses the full width, the
  Contents button stays at the top, and a choice takes about a third of the height it did. Also: ids show only for the
  selected passage, *Show source* is hidden where the source can't be shown, the label key moved below the editor, and
  a fallback that can never be needed says so instead of warning the player may get stuck.
- **Stats, costs, lines under a condition, and `seen`.** `@stat charm "Charm" = 10` is a number the player sees: the
  playable page shows the stats under its running head and notes each change (*+10 Charm*), Playtest lists them, and
  Unity and Unreal get them. `@cost money 5` on a choice needs the money and takes it. `@if {…}` … `@else` … `@endif`
  shows lines only while a condition holds, and `seen bartender` is true once the player has been through that passage,
  so someone can greet them differently the second time. All of it comes back from Pen to Ink's own Ink and Twine. In
  Fountain, a marker line right after dialogue (`@else`, `@endif`, `@end`) is now read as a marker, not as part of the
  speech. Twine exports of stories that start in the world no longer get NaN positions.
- **Conversations in Unity and Unreal.** *Game Is The World* on the story hands back to the game whenever a conversation
  ends (`WorldReached`), and the panel steps aside; `StartConversation(id)` starts one when it's open, and
  `OpenConversations`, `ConversationNeeds` and `KnownClues` tell the game who has something to say and what the player
  knows. A new **Conversation Trigger** starts a character's conversation when the player walks up, and shows an
  optional "!" only while it's open. A new sample, *Last Call*, shows conversations, a clue and an item working together.
- **Graph → Conversations, and dead ends.** A new view on the Graph tab lays the conversations out in the order they can
  open, with arrows labelled by what connects them (an item, a clue, a value) and what each needs and gives. The same
  reckoning warns about a conversation that can never open in any order of play (*it needs Member's Card, which only
  this conversation itself gives*) and a finale that never opens.
- **What the player learns.** `@learn back_room "The back room runs a card game."` gives the player a clue, and
  `{knows back_room}` tests it, in a choice or a conversation's `@opens`. Clues are items underneath, so every check
  works on them, but players see them in a **Journal** (Playtest's side panel, and a *Journal* button on the playable
  page). Story settings marks any item as a clue; Review says "the player learns…" and "knowing…".
- **Conversations: a story in chunks, connected by what the player finds.** `@conversation bartender The Bartender`
  starts a conversation the player picks from the world (in a game, by walking up to someone); `@opens {has card}`
  keeps it closed until the player has what it needs; `-> LEAVE` ends it, back to the world, while `-> END` still ends
  the story. Pen to Ink adds the world itself: in Playtest, the playable page, Twine and Ren'Py it's a *Where to next?*
  page listing the open conversations (locked ones show what they need), and the story map draws it as the hub. Review
  has **💬 Conversation** in Passage settings and *Back to the world* wherever a choice or passage says where it goes.
  A story without conversations is exactly as before. In Fountain, a character cue can now follow a marker line
  directly (`@passage` then `GUARD`), and the Ink importer no longer mistakes `has_card` for a visit count when a
  passage is called `card`.
- **Review says why a passage goes where it does.** A script flows from one passage to the next, while in Ink and Twine a
  passage that says nowhere to go is an ending. When the conversion applied either rule, the passage now says so under
  "Then" (and the project remembers it, as `flowDefault`), until you set "Then" yourself.
- **Two conversion modes, not three.** Faithful conversion and Structured import converted a script exactly alike (a
  script without markers converts scene by scene, nothing invented, in both), so they are now one: **Structured import**.
  Interactive adaptation is unchanged. Projects, files and `--mode faithful` that say "faithful" still work and are read
  as structured.
- **Unreal: use the plugin in a game you already have.** *Tools → Narrative Bridge → Import Pen to Ink Story…* brings an
  exported folder into an existing project (`NarrativeBridge.ImportFolder <folder>` does it from the console): it copies
  the story's files in and imports them again, replacing the assets in place so Blueprints that use them keep working,
  and warns when the export was made with another plugin version. Exports now include `[CoreRedirects]` in
  `Config/DefaultEngine.ini`, so Blueprints saved against an earlier export (`/Script/<ProjectName>.…`) find their types
  in the plugin. `narrative-bridge export --engine unreal --plugin <NarrativeBridge-…-UE….zip>` puts a prebuilt plugin
  into the export (warning if its version or engine doesn't match), so the project opens without a C++ toolchain.
- **Unreal: a script that builds the plugin's binaries.** `npm run build:unreal-plugin` runs `RunUAT BuildPlugin` for the
  machine's platform (Win64 or Mac) for each engine version and writes `NarrativeBridge-<version>-UE<engine>.zip`
  holding the binaries of every platform built, so a Mac and a Windows machine can each add theirs. A manual
  workflow (`.github/workflows/unreal-plugin.yml`) runs it on two self-hosted runners and merges the zips. The plugin
  carries the generator's version as its own. Not run in CI: it needs Unreal Engine installed.
- **Unreal: the export is a Blueprint-only project plus one plugin.** All the C++ now lives in
  `Plugins/NarrativeBridge/` (`NarrativeBridge.uplugin`, with a runtime and an editor module), the same for every story;
  the project itself has no `Source/` or target files. The story is data and content in the project. The demo game
  mode moved into the plugin (the project's config only switches it on), so the plugin never depends on the export
  options. The project still needs a C++ toolchain once, to build the plugin, until prebuilt binaries ship.
- **Unreal: one runtime for every story.** The export's C++ no longer changes from story to story: the story's passages,
  lines, cues and locked-choice conditions are read from `StoryInfo.json` at run time, so `NarrativeBridgeStoryInfo.h`,
  the per-story routes header and the generated tests are gone. The runtime and editor modules are now called
  `NarrativeBridge` and `NarrativeBridgeEditor` for every project (your own project keeps a small module of its name,
  with the demo game mode), and two different stories export byte-identical code in them. Blueprint users get
  `GetPassages`, `GetLines`, `GetActs`, `GetExits`, `GetActOf` and `GetActTitle` to fill dropdowns. **This breaks
  projects that used the old exports:** C++ that includes `NarrativeBridgeStoryInfo.h` and Blueprints that reference
  classes as `/Script/<ProjectName>` need updating (a legacy layout and redirects are planned for the plugin step).
- **Unreal: the story's info is data too.** The export now writes `StorySource/StoryInfo.json` (passages, lines, acts,
  items, cues and the conditions of locked choices; described by `schemas/unreal-story-info.schema.json`) and the editor
  imports it as a `UNarrativeStoryData` asset. A small condition evaluator in the runtime walks the same condition trees
  Narrative Bridge uses, and `npm run test:unreal` builds it and checks it against the TypeScript evaluator. The
  generated `NarrativeBridgeStoryInfo.h` is unchanged for now; the runtime moves over to the data in the next step.
- **Unreal: the Ink runtime is behind one file.** Every call into Inkpot and InkPlusPlus now goes through a small
  class, `FNarrativeInk` (`NarrativeBridgeInk.h/.cpp`, about 20 functions), so an Inkpot upgrade, an engine patch or a
  runtime swap touches one file. The story component has its own value type, `FNarrativeValue`, and new typed
  functions (`GetBool`, `GetInt`, `GetFloat`, `GetString`, `GetStoryValue` and the matching setters). The old
  `GetVariable`, `SetVariable` and `GetInkpotStory` still work but are marked deprecated. `npm run test:unreal` now fails
  if any other generated file includes the runtime's headers.
- **Real page-turn sounds:** with book sounds on, turning a page (changing chapters in the app, or making a choice in
  the playable story) plays one of three recorded paper flips, picked at random and a touch faster or slower each time.
  They're tiny (about 9 KB each) and built into the playable story, so it still works offline as one file.
- **Narrative Bridge is now Pen to Ink, with a new look.** A new name and logo (a fountain-pen nib writing a stroke of
  ink), and a redesign of the whole app and website in the same colours: a clean sans-serif interface (Inter) with the
  story still set in EB Garamond, flat surfaces with soft shadows, chapter tabs as a segmented control, pill-shaped
  stages and badges, icons on every button (Lucide), and a new loading indicator. The design follows
  [Beautiful UI](https://www.beautifului.dev) (MIT). The app icons, the link preview card and the About and *How it was
  made* pages are redone too. The offline file is now `Pen-to-Ink.html` (the old address still works), and Ink written
  under the old name still opens as Pen to Ink's own. The Unity and Unreal packages keep their Narrative Bridge names, so
  games built with earlier exports keep working.
- **"How it was made" is easier to find:** the main page now links to it just under the introduction, and it is in the ☰ Menu too.
- **How it was made.** A new page on the website, *How Narrative Bridge was made*, gathers every file behind the tool
  in one place: the slide deck about the app, the design and planning notes, the guides, the story model schema, the
  build and test scripts, the automated checks and the release history, each with a line on what it is. It is linked
  from the Import page's footer and the About page, and opens offline like the rest of the site.
- **Acts.** Group passages into acts: **🎭 Act** in a passage's settings in Review (pick one, make a new one, rename or
  remove it), or `@act act_one The Storm` in a script before the act's first passage. Review's contents list shows the
  passages by act. Acts survive a round trip through Ink (a `// @act` comment) and Twine (an `act:<id>` tag), and the
  Unity and Unreal `StoryInfo` list them (`Acts`, `ActTitles`, `PassageActs`, `ActOf`) for chapter menus and save slots.
  A story without acts is unchanged.
- **The playable story as a small web game.** **For itch.io (.zip)** on the Export page packs it the way game sites
  take an HTML game. Readers see how many endings they've found (*Endings found: 1 of 2*), can make the text larger or
  smaller, and on a phone the top bar wraps instead of running off the screen.
- **Share a story for feedback.** On the Export page, **For feedback** gives the playable story a **✎ Note** button:
  readers jot down what they think as they read and download their notes for you. **Copy a play link** opens just the
  story, with notes on, in any browser (the story travels inside the link; nothing is uploaded). **Bring in readers' notes…**
  puts each note into the script right after the line it was written on, as a note line readers never see.
- **Interactive adaptation suggests decisions and more replies.** Besides pickups and the paths that need them, it now
  suggests a decision when a character weighs a step aloud (*Shall I open it now?*, *I don't know what to do*), is
  warned off (*Don't call out or you'll be shot*), is offered two ways (*Take it, or walk away. But decide now.*), or
  when a phone rings or someone knocks; and a reply to a demand (*Promise me…*) or to a question nobody answers before
  the scene ends. On the evaluation set it finds three times as many marked moments as before (12 of 36, was 4), with
  44% of its suggestions right. As before, nothing is added until you approve it.
- **Fixed:** "takes her playfully by the ear" was suggested as *Take the playfully by the*.
- **Enter Dialogue Trigger (Unity and Unreal):** start a conversation at any **line of dialogue**, not just at the top
  of a passage. Talk to the gardener about flowers, go and fetch some, come back, and the trigger picks up at "You found
  them!" instead of replaying the whole conversation. Pick the passage and the line from lists in the Inspector or the
  Details panel. It can wait until the player has an item, and it keeps what the story already knows. In code it's
  `StartAt("passage.line_…")` or `EnterAt(…)`, and the lines are listed in `StoryInfo.Lines`. The Unity Story Debugger
  can jump to a line, and the smoke test and Unreal automation tests start at every line.
- **Fixed:** an exit's note came back twice (as a note too) when Narrative Bridge's own Ink was brought back in.
- **Turn a line into a choice.** In Review, **⑂** beside a line of narration or dialogue makes it a choice: check the button's words and pick where it leads (a new scene with the lines that follow, a new empty scene, a passage that exists, or the end). Branching without learning a single marker.
- **Markers as you type.** With Structured import chosen, buttons above the paste box insert each marker on its own line, and a live **Preview** shows the passages, choices and problems the text makes, so writers learn the markers by seeing what they do.
- **Ren’Py export.** *Download for Ren’Py (.rpy)* on the Export page (and `--engine renpy` on the command line) writes the story as a Ren’Py visual novel: a character per speaker, menus for choices (a locked one appears only once its condition holds), items and variables as saved defaults, once-only choices, forced choices, cutscenes that play by themselves, and hooks for exits and cues. Checked against the story here; not yet opened in Ren’Py itself.
- **Share a small story as a link.** *Move to another browser* → *Copy a link to this story* puts the whole story in a link; opening it in any browser opens the story (the open one goes to Drafts). It lives after the `#`, which is never sent to a website, so nothing is uploaded. Pictures and recordings stay out, and stories too long for a link are told to use a file.
- **The first page loads faster.** The first download is down from 857 KB (262 KB compressed) to 376 KB (127 KB compressed): the Ink compiler, the export code and zip library no longer load until they're needed (Review had pulled them in through one small import), and Review, Graph and Ink load in the background once the page is idle.
- **The story map on phones** opens at a size you can read, on the start passage, when the whole map would shrink its cards past reading; drag to move around, or *Fit* to see it all. Two fingers pinch to zoom.
- **Send feedback** in the Menu opens the project's GitHub issue forms. There are still no usage statistics; nothing is sent from the app.

- **The upload box is first.** The Import page now opens on the drop box and the conversion modes; the sample, the engine list and the offline notes come after. A one-line promise is used everywhere: *Turn a script into a playable story, then hand it to a game developer.*
- **Review shows your words first.** A passage's id, picture, cutscene setting, order and Delete fold into one *Passage settings* row. Conditions and effects read as words (*the player gets Archive Key*), with the Ink in the tooltip; the *transformed* badge is now *from your script*.
- **A slimmer top bar.** Undo, Redo and Save stay; everything else (theme, sounds, shortcuts, open, move to another browser, new) is behind one Menu. The ribbon bookmark tucks away while a page is scrolled, so it no longer covers a line's buttons.
- **Prose reads better.** Quoted speech with a tag (*“Take it,” said Mira*) becomes a character speaking; *he/she said* and untagged replies are guessed and flagged for review. Section breaks (* * *) and chapter lines start new scenes.
- **A decision rule** for adaptation suggestions: *Take it, or walk away. But decide now.* becomes a pending choice pair.
- **Unity:** the TextMeshPro essentials are imported when the project opens, so the story panel is no longer blank on first Play; a locked choice that needs the player to be without an item reads *Needs to be without …*.
- **Unreal:** the story panel keeps the newest line in view. The export, the Export page and the About page name the tested version (5.7) and the one-line Inkpot fix 5.9 needs.
- **About page** now agrees with the app that Structured is the recommended mode; added a sitemap.


- **Reading on after a choice.** In Playtest and the playable story, a choice now scrolls to the first line of the
  text it led to (not the end of it), and that text fades in gently (not at all if the reader's system asks for less
  motion). Choices show the number key that takes them; Enter or Space goes on at a *Continue*, an exit or a cutscene.
  The playable story learns the keys too (1–9, Enter, Backspace to undo), keeps keyboard focus on the choices, shows
  the choices again after an undo, and *Continue* reopens at the reader's last choice rather than the top of the page.
- **Fixed:** Undo choice in Playtest could bring back the text from before the choice but the choices from after it.

- **Suggestions as data, and an on-device model on the command line.** Interactive adaptation's rules now return
  *proposals* (a group of choices for one passage, pointing at the line that prompted it) that pass six checks before
  they're written: shape, references, evidence, fit, one group per passage, and the story still completable with
  everything approved. What's set aside shows in Diagnostics as a note (*A suggestion was set aside because it wouldn't
  fit the story*); what passes arrives pending, exactly as before, and now says who suggested it and which line. Two
  cheap rules join the heuristics (a question another character answers becomes a reply; more ways of picking
  something up), and `--suggest model` on the command line adds a small language model that runs on your machine and
  suggests replies, decisions and pickups the rules miss. `--approve-all` leaves a model's suggestions pending unless
  you also pass `--approve-model`. `npm run eval:adapt` scores every suggester against hand-marked scripts
  (`tests/adaptation-eval/`); the model comes to the web app only once it beats the heuristics there.
- **A larger evaluation set for suggestions:** sixteen scene-length excerpts from public-domain plays (Ibsen, Wilde,
  Shaw, Chekhov, Synge, Glaspell, Shakespeare, and Molière in French) join the samples, with their choice moments
  marked; five are held out. `node scripts/play-excerpts.mjs` rebuilds them from Project Gutenberg's texts.

- **Choices you've taken before are greyed out:** coming back to a choice, on a later read or a passage you loop
  back to, players see which ways they've already tried (still clickable, with a ✓). It's remembered through Restart,
  in Playtest, the playable story, and the Unity and Unreal story panels. Playtest's **Forget chosen** clears it.
- **Rename a story from the top bar:** click its title, type, and press Enter (Escape keeps the old one).
- **Structured import is now the default.** The Import page starts on *Structured import* (marked recommended), and the
  command line uses `--mode structured` unless told otherwise. Markers you type into the script (`@passage`, choices like
  `+ [Open the door] -> vault`, `@item`, `@exit`…) build the story as you mark it, and a script without any markers still
  converts scene by scene, exactly as before. Faithful conversion and Interactive adaptation are one click away.
- **A full guide to the markers:** [docs/STRUCTURED_MARKERS.md](docs/STRUCTURED_MARKERS.md) covers every marker with an
  example, how passages end and flow on, conditions, `@cue` (which wasn't documented before), a worked example with the
  exact Ink it becomes, and what each export does with each marker. Diagrams show the path from script to Ink to Unity,
  Unreal and Twine, how passages, choices and exits connect, and how items unlock choices. The README and the user
  guide now lead with the markers.
- **Cutscenes:** tick **🎬 Cutscene** on a passage in Review, or put `@cutscene` in it in a script. Players then see
  only its dialogue, one line at a time and centred like subtitles, with each line moving on by itself once there's
  been time to read it. **Skip** shows the rest at once, and the passage's choices come after. It works in Playtest,
  the playable story, Twine (SugarCube), and the Unity and Unreal story panels.
- **The Unreal export catches up with Unity:** the Unreal project now has a themed **story panel** (the Story UI look
  on the Export page, with typing, portraits, scene pictures, locked choices greyed out, and Settings and save-slot
  menus). It also gets **save slots and an autosave** that carry over to a revised story, **translations** from the
  translation sheet, a **cue player** that plays the sounds you attached, starting at any passage, going on elsewhere
  after an exit (`ResumeAt`), story variables, and a game-owned inventory. Opened in Unreal, the project brings the story
  in by itself; press Play to see it. **Automation tests** replay every ending.
- **Fixed:** the Unreal export didn't build against the real Inkpot plugin (a wrong `SetBool` call). It's now built and
  tested with Unreal Engine 5.7 and Inkpot (`npm run test:unreal:build`).
- **Players see only the dialogue:** a new box in Story settings (and on the Export page). When it's ticked, players
  get only the spoken lines and the choices. Narration, transitions, scene headings and parentheticals are left out of
  Playtest, the playable story, Twine, Unity, Unreal and the translation sheet, and the Ink keeps them as comments.
  Your script itself is unchanged.
- **Forced choices:** tick **forced** on a choice with a condition (or add `@forced` to the choice line in a script),
  and once the condition holds it's the only choice in its passage. For example, a player who has the brass key must
  use it. It works in plain Ink (the other choices get an extra condition), so Playtest, the playable story, Twine,
  Unity and Unreal all follow it. Locked choices aren't shown while a forced choice applies, the Graph marks forced
  routes with **!**, and Diagnostics warns about a forced choice with no condition.
- **Large story maps are easier to follow:**
  - Passages are placed after everything that leads into them, so routes read left to right. On a 58-passage test
    story, crossings went from 77 to 25, and no route runs backwards.
  - Routes that skip columns thread through the gaps between cards. Loops back to an earlier passage are short
    *↩ name* stubs you can click.
  - **◎ Focus** dims everything but the selected passage's routes. **Trace the ways to…** lights every route to an
    ending. **Faint straight-on routes** lets the choices stand out.
  - **Scenes** can be folded into one card each.
- **Outline view** on the Graph tab: the story as an indented, branching list, with branches meeting again at the same
  level and "joins" links to passages already listed.
- **Add scenes from the story map:** **+ New scene** on the Graph (or N, or double-click the map) adds a scene to a
  converted script, straight after a passage, as a new choice in one, or on its own to connect later. A passage's panel
  has **+ Scene after this** and **+ Choice to a new scene**. The same form is in Review (**+ New scene**, and
  **+ A new scene…** as a choice's destination or a passage's Then), Playtest (**+ New scene after it**, and **+ Add a
  scene here** at the end), and Diagnostics: a choice leading to a passage that doesn't exist offers to create it (also
  by clicking *⚠ Missing* on the Graph), and a dead end offers a scene after it.
- **Italics, bold and underlining are kept** from Fountain, Final Draft, Word, Markdown and Twine scripts. They show in
  Playtest, the playable story and the Unity panel (which types them out letter by letter); in Review they're written as
  `<i>…</i>`, `<b>…</b>` and `<u>…</u>`, which you can type too. Recording scripts mark them the Fountain way.
- **Compare a draft with now:** in Story settings, *Compare* lists the passages added, removed or renamed since a draft,
  and every line and choice that changed.
- **Unreal export catches up:** cues (`OnCue`), exits to the game (`OnExit` and `Resume`), the locked choices with what
  they need, the cue sounds, and helpers for showing italics.
- **Unity checks on GitHub:** a workflow that runs the Unity package's tests for every sample, once a Unity licence is
  added as a repository secret (`npm run test:unity -- --export-only` writes the projects it tests). Without one, the
  Unity jobs show as skipped, not passed.
- **Unreal C++ checked on every pull request:** `npm run test:unreal` compiles the generated component against
  stand-in Unreal and Inkpot headers, so mistakes in the generated code fail CI.
- **Fixed: lines starting with VAR, CONST, LIST, EXTERNAL or INCLUDE** stopped the story building and every export.
  They're now shown as written. When the story can't be built, the message says what's wrong in plain words and quotes
  the line.
- **V.O., O.S. and O.C. are kept:** "PORTER (V.O.)" stays in the Ink (with an `#ext:V.O.` tag), Playtest, the playable
  story, Unity, the recording script's Direction column and Twine. Review has a picker for it.
- **Fixed: "THE END" twice.** A script's own THE END at the end of the story is the ending (kept as a note), so readers
  see the ending mark once.
- **Names:** underscores inside words (not_a_knot) are kept in titles; accented titles (Café) keep their letters in
  package and project names; titles in other scripts (東京の夜) get a short code instead of a blank.
- **One naming pattern for downloads:** the-last-train.html, the-last-train-recording-script.csv, the-last-train.twee,
  the-last-train.ink, the-last-train-unity.zip, the-last-train-unreal.zip, the-last-train.nbproj.json.
- **Recording script clips are numbered without gaps** (hall_001, hall_002…); files named from an older script still match.
- **Export:** after building a package, the page goes to the download and says what was built. "Package verified" is now
  "files checked", next to "not yet opened in Unity/Unreal", with what was and wasn't checked. The Unreal description no
  longer claims variables and saves.
- **Interactive adaptation says when it found nothing to suggest**, and what makes it suggest a choice.
- **Privacy wording** now says that a project leaves the browser only if you choose cloud sync, and that the app asks
  GitHub about new versions and the site's look (with none of your writing). A live design can no longer load files
  from other sites.
- **For contributors:** CONTRIBUTING.md, SECURITY.md, issue forms and weekly Dependabot updates.

## 0.4.0 — 2026-11-06

- **Translations back in:** bring a filled-in translation sheet back on the Export page and see how much of each
  language is done. Playtest and the playable story then have a language picker, and the Unity and Unreal exports include
  the translations.
- **Locked choices in the playable story:** greyed out, with what they need, as in Playtest and Unity.
- **Cue warnings:** cues with no sound attached, and cue names that look like a typo of another.
- **Unreal export:** the translation sheet and playthrough routes for the game's own tests.
- **Unity Play Mode tests** in the package, and `npm run test:unity` to check the Unity export in a local Unity.
- **Easier first visit:** try a sample story first, a picture of a finished game, shorter getting-started steps,
  and advice on which conversion mode to pick.
- **What was understood:** after converting, a summary of passages, characters, choices and endings, plus what to check.
- **Saving you can see:** the toolbar says when you last saved a copy to a file, and a gentle reminder appears
  after a while of unsaved work.
- **Clearer labels:** the toolbar and tabs say what they do; book sounds are off until you turn them on.
- **What your developer gets:** the Export page lists what's in the package, what's left for them, and the versions it needs.
- **Install as an app** where the browser supports it, a known-limits note on the Import page, and an About & FAQ page.
- **Projects across browsers:** save a complete project file, or keep projects in your own private GitHub Gists.
- **Live design publishing** for the site owner, without a rebuild.
- **Audio regions and clip edits** (trim, fade, gain) kept in the browser without changing the original recording.
- **Word and PDF originals** are kept with the story.
- **Unity 6.3 and TextMeshPro** support in the Unity package.
- **Exits to gameplay:** a story can hand control to the game and resume afterwards.
- **Cues:** add music, sounds, ambience or a camera shake in Review (+ Cue); the Unity package plays them without code.
- **Cue sounds:** attach a sound file to a cue in Review. Every cue with the same name and value plays it: in Playtest
  (which also marks where each cue fires), in the playable web page, and in the Unity package with nothing to set up.
- **Unity package additions:**
  - **Locked choices:** shown greyed out with what they need.
  - **A Settings menu for players:** text size, typing speed, auto-advance, high contrast, voice volume and language.
  - **Saves:** save slots with an autosave.
  - **Story Debugger:** an editor window.
  - **Playthrough tests:** for the Test Runner, or run headless.
  - **Loading on demand:** voice clips and pictures can load with Addressables.
  - **Translations:** a translation sheet (also from the Export page), with Unity Localization tables built from it.

## 0.3.0 — 2026-11-03

- Unity export as a package that drops into an existing game, with portraits for the speaking character
  and many more settings (each with a reset to its default).
- Voice sessions: link lines to timestamps in one long recording.
- Files added to a story can be downloaded again.
- Tidier graph arrows that avoid overlapping.
- Import from Twine and Ink, real files on disk, keyboard shortcuts.

## 0.2.0

- The book-style edition, dark mode, logging, a user guide and fit-to-screen graph.

## 0.1.0 — 2026-10-26

- First release: screenplays and prose into Ink, a story graph, a playtest and Unity/Unreal export.
