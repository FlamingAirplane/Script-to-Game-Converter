# Pen to Ink user guide

Pen to Ink turns a screenplay or a piece of prose into an interactive story. You bring a script, check what the app
understood, add choices, play it, and then share it as a web page or hand it to a game developer as a Unity or Unreal
project.

Everything happens in your browser. Your scripts are never uploaded.

**Contents**

1. [Opening the app](#1-opening-the-app)
2. [A tour of the screen](#2-a-tour-of-the-screen)
3. [Import: bring your script](#3-import-bring-your-script)
4. [Review: check and edit the story](#4-review-check-and-edit-the-story)
5. [Graph: the story map](#5-graph-the-story-map)
6. [Ink: the generated story file](#6-ink-the-generated-story-file)
7. [Playtest: play it as a player would](#7-playtest-play-it-as-a-player-would)
8. [Export: share it or send it to a developer](#8-export-share-it-or-send-it-to-a-developer)
9. [Things to check and the Logbook](#9-diagnostics-and-the-logbook)
10. [Saving, drafts and working offline](#10-saving-drafts-and-working-offline)
11. [Voices and recorded dialogue](#11-voices-and-recorded-dialogue)
12. [Keyboard shortcuts](#12-keyboard-shortcuts)
13. [Structured markers](#13-structured-markers-notes-you-can-add-to-your-script)
14. [Troubleshooting](#14-troubleshooting)

---

## 1. Opening the app

There are two ways to use Pen to Ink, and both work the same:

- **Online:** open https://flamingairplane.github.io/Script-to-Game-Converter/. After your first visit it also works
  without an internet connection, and your browser may offer to install it as an app (in Chrome or Edge, the install
  icon in the address bar; on iPhone or iPad, Share → *Add to Home Screen*).
- **Offline file:** download **Pen to Ink (double-click to open)** from the
  [latest release](https://github.com/FlamingAirplane/Script-to-Game-Converter/releases/latest), save it somewhere easy
  to find, and double-click it. It opens in Safari, Chrome, Edge or Firefox. Nothing is installed.

The first screen shows a short *New here? Four steps* card. Click **Got it** to hide it; **How it works** brings it back.

![The Import page with the four-step welcome card](images/import.jpg)

## 2. A tour of the screen

- **The cover band** (the dark green bar at the top) shows the story's title and its progress (for example
  *Needs review* or *Ready*). *✓ kept in this browser* means your work is being saved automatically. It also holds
  undo ↶ and redo ↷, **keys** (the shortcut card), the theme switch (**auto**, **light** or **dark**), **sounds**,
  **Open project**, **Save project** and **New**.
- **The chapter tabs** (I Import to VI Export) follow the order you'll usually work in. The copper ribbon marks the open
  chapter. A number on the Review tab counts suggestions waiting for your OK.
- **The side panel** on the right lists **Things to check** (anything in the story that needs a look). Close it with ×, and
  bring it back with the *Things to check* button beside the tabs.
- **The writer's view.** Pen to Ink opens with only what a writer needs. Whoever puts the story into a game can turn on
  **Menu → Tools for game developers**: that adds the **Ink** tab, scene ids and line numbers, voice and recording tools,
  exits to the game and cues, simulated game state and test runs in Playtest, the **Logbook**, and the Twine, Ren'Py,
  Unity and Unreal exports. It's remembered in this browser; turn it off again the same way.

## 3. Import: bring your script

![Choosing your script and how it should be read](images/import-mode.jpg)

### Step 1: Your script

Drop files onto the box, click it to choose files, or paste your script into the box below it. (With the tools for game
developers on, a name next to *…or paste your script here* tells the app what kind of text it is, for example
`script.fountain` or `notes.md`.)

| You have | What happens |
| --- | --- |
| **Final Draft** (`.fdx`) | Scene headings, characters, dialogue, parentheticals, transitions and the title page are kept. |
| **Word** (`.docx`) | A screenplay using Word's screenplay styles keeps its structure. Other documents become one scene per heading. |
| **PDF** (`.pdf`) | A screenplay in standard layout keeps its structure; page numbers and (MORE) / (CONT'D) are removed. A novel becomes one scene per chapter heading. |
| **Fountain** (`.fountain`) or plain text (`.txt`) | Read as a screenplay. |
| **Markdown** (`.md`) | Each heading becomes a scene. |
| **Twine** (`.twee`, `.tw`, or `.html` from *Publish to File*) | Scenes, links, and the common SugarCube and Harlowe logic (conditions on links, variables being set) come in ready to edit. Other code is kept as notes. |
| **Ink** (`.ink`) | Becomes an editable story when it uses only what the editor can show. Otherwise it is kept exactly as written (see below). |

**Ink files** get a choice on their row: **Edit in Pen to Ink** or **Keep the Ink exactly as written**. If the Ink
uses things the editor can't show (such as tunnels, gathers or `{inline|alternatives}`), the row lists them with their line
numbers and starts on *Keep exactly as written*: the story then plays and exports as before, but edits in Review don't
change it. Choosing *Edit* anyway keeps those lines as notes, which stop working in play.

You can add several files; they become one story in the order listed. Old `.doc` files and scanned PDFs (pictures of
pages) can't be read. Save as `.docx`, or export from your writing app, instead. If you have both an `.fdx` and a PDF,
the `.fdx` is more exact.

Not ready to use your own script? Scroll down to **Or start from a sample**.

### Step 2: How should it be read?

- **As I wrote it** (the default, marked *recommended*) keeps your story exactly as written, scene by scene: nothing is
  added. To give the player choices, add short notes to the script, like `+ [Open the door] -> vault` for a choice or
  `@item key "Key"` for something they can carry. See [Notes you can add to your script](#13-structured-markers-notes-you-can-add-to-your-script). A script
  without any notes still converts, so you can start without them and add them as you plan the branches.
- **Suggest choices for me** also reads your story for places a player could choose: picking up an item and a later path
  that needs it; a decision when a character weighs a step aloud ("Shall I open it now?"), is warned off ("Don't call out
  or you'll be shot") or is offered two ways ("Take it, or walk away. But decide now."), or when a phone rings or someone
  knocks; and a reply to a demand ("Promise me…") or to a question left unanswered at the end of a scene. Suggestions are
  marked *pending*, and **nothing is added until you approve it**.

The notes work in both.

With **As I wrote it** chosen, a row of buttons above the paste box (**New scene**, **Choice**, **Go on to…**, **Item**,
**They get it**, **Locked choice**, **The end**) puts a note on its own line where the cursor is, and a **Preview** under
the box shows the story the text makes as you type: each scene, its choices and where they lead (🔒 for one that needs an
item), and anything that needs fixing, such as a choice leading to a scene that isn't written yet.

Optionally type a **Story title** (otherwise it comes from the title page), then click **Convert**.

## 4. Review: check and edit the story

![Review, with the contents on the left, a scene in the middle and Things to check on the right](images/review.jpg)

**The contents list** (left) shows every scene in order, with *start*, *ending* and *unreachable* tags and a count of
suggestions to review. Type in *Filter scenes…* to narrow it down. Press **[** and **]** to step through scenes.

**Writing as you go.** **+ Narration** and **+ Dialogue** add an empty line at the end of the scene with the cursor
already in it; dialogue goes to whoever is likely to speak next (the other person in the conversation). The **+** beside
any line adds one just below it. The speaker list ends with **+ New character…**. A new choice has its words selected,
ready to type over. On a choice, **+ if…** and **+ then…** end with *the player has something new…* and *the player gets
something new…*, which make the item and use it in one go, and a number in a condition or a change (*Charm is at least
30*, *Charm changes by 10*) is typed over in place.

**A scene** (middle) has:

- **Its title and id.** The id is how choices refer to it; renaming it updates every reference.
- **Buttons:** **All content / Dialogue only** (hide everything except spoken lines), **Hide source** (the original
  script beside the scene), ↑ ↓ to reorder, **Make start**, and **Delete**.
- **Scene picture:** **+ Add a picture** (or drop an image on it) to show a picture when this scene begins: in
  Playtest, the playable story, and the game. PNG, JPEG, WebP and GIF work; very large pictures are scaled down.
  **Describe it** for players who use a screen reader. **Replace…** and **Remove** change it; Undo brings one back.
- **Content:** each block is *action* (narration), *dialogue*, a *transition*, a *note* (kept as a comment) or an
  *effect* (such as giving an item). Click text to edit it. The **L12** link on each block jumps to that line of the
  original script. Add lines with **+ Narration**, **+ Dialogue**, **+ Change** and **+ Pause** (and, with the tools for game developers on, **+ Exit to game** and **+ Cue**).
- **Continue breaks:** a *break* line means the player clicks **Continue** before the next lines appear, so a long
  scene can be read a little at a time. Add them here or, more easily, from the Graph (section 5).
- **Exits to the game:** for games with more than dialogue (exploring, fights, puzzles), an *Exit to game* block is
  where the dialogue stops and the game takes over. Give it a **name** the game will see (like `wolf_fight`) and a note
  of what happens in the game. In Unity, the story panel steps aside there; when the gameplay is done, the game resumes
  the dialogue from the exit, or at another scene (say, one for winning and one for losing), and it can set the
  story's variables and items first, so what happened in the game changes what's said next. Playtest and the playable
  story show *The game takes over here* with a **Resume** button in its place. In Twine, an exit becomes a Continue link.
- **Choices:** each has its wording, where it leads (→, with ↗ to jump there), conditions (**+ condition**, for example
  *has the brass key*), effects (**+ effect**), and **once only** (the choice disappears after it is picked). Add one with
  **+ Add choice**. **After this scene** sets where the story goes when there are no choices, or **End the story here** (with choices it's **If none of its choices can be picked**).
- **Turning a line into a choice (⑂):** the quickest way to branch, with no markers to learn. Press **⑂** beside a line
  of narration or dialogue, check the words on the button, and pick where it leads: **a new scene with the lines after
  this one** (the scene then stops at the choice, and what followed, with any choices it had, moves into the new
  scene), **a new, empty scene**, a scene that already exists, or the end of the story. The line leaves the text and
  becomes the button the player clicks; add a second choice the same way to give the player a real decision. Undo
  puts it back.
- **Forced choices:** tick **forced** on a choice that has a condition, and once that condition is true the choice is
  the only one in its scene, so the player has to take it. For example, *Use the brass key* with the condition *has
  the brass key*: a player who picked up the key earlier must use it here, while one who didn't gets the other
  choices. If two forced choices could apply at once, the first one wins. It works in Playtest, the playable story,
  Twine (SugarCube), Unity and Unreal; on the Graph a forced route is marked **!**. In a script, add `@forced` to the
  choice line.
- **Cutscenes:** tick **🎬 Cutscene** under a scene's title to play it as a cutscene. Players see only its
  dialogue (narration, transitions, the scene heading and parentheticals are left out), one line at a time, centred
  like subtitles. Each line stays long enough to read (about 1.2 seconds plus a little for every letter, 2 to 9
  seconds), then the next appears by itself. **Skip** shows the rest straight away, and the scene's choices come
  once the cutscene is over. Continue breaks inside a cutscene are dropped, since it goes on by itself. In a script,
  put `@cutscene` on its own line in the scene. It works in Playtest, the playable story, Twine (SugarCube, with
  `<<timed>>`), and the Unity and Unreal story panels, where the player's *Go on by itself: Off* setting makes each
  line wait for a click.
- **Acts:** group scenes into acts with **🎭 Act** in a scene's settings: pick an act, or **New act…** to make one.
  Give it a title there, put the scenes after it in the same act with **Also the scenes after it**, or **Remove
  act** (its scenes stay, in no act). The contents list then shows the scenes under their act's title. Acts only
  group scenes: the story plays the same. In a script, put `@act act_one The Storm` before the act's first scene;
  every scene after it is in that act until the next `@act` (a bare `@act` ends it). Twine scenes are tagged
  `act:<id>`, and Unity and Unreal get the list of acts and each scene's act in `StoryInfo`, for a chapter menu or
  save slots.
- **New scenes:** **+ New scene** under the contents adds one after the selected scene, as a new choice in it, or on
  its own (the same form as on the Graph, section 5). A choice's destination and **After this scene** also offer **+ A new
  scene…**, which creates the scene and points that choice (or what comes after the scene) at it.

### Approving suggestions

![A suggested choice with Approve and Reject](images/review-proposal.jpg)

In Interactive adaptation, suggested choices are marked *generated* and *pending*. Click **Approve** or **Reject** on
each one, or use **Approve all** / **Reject all** at the top of the contents. Pending suggestions are left out of every
export until approved.

### Story settings

Click **Story settings** at the top of the contents.

![Story settings: the bookplate, At a glance and lines per character](images/story-settings.jpg)

- **Title, Author, Start scene.** (You can also rename the story by clicking its title in the top bar.)
- **Players see only the dialogue:** tick it and players get just the spoken lines, plus the choices. Narration,
  transitions, scene headings and parentheticals are left out of Playtest, the playable story, Twine, Unity, Unreal
  and the translation sheet. Pictures, music, sounds and portraits stay. Your script isn't changed: untick it and
  everything comes back. The Ink keeps the hidden lines as comments (`// Players don’t see this: …`) so a developer
  can still read them. The same box is on the Export page. (The **Dialogue only** button, D, only changes what *you*
  see in Review and Playtest.)
- **At a glance:** words, reading time, choices, endings, minutes of spoken dialogue, and a table of lines, words and
  recorded clips per character. Useful when planning a voice session.
- **Drafts:** see [Saving, drafts and working offline](#10-saving-drafts-and-working-offline).
- **Characters:** display names, aliases found in the script, a voice for each, a **portrait** (click **+ Portrait**
  or drop a picture on it), and **merge into…** for duplicates (such as "MIRA" and "MIRA (V.O.)"). A portrait shows
  beside the character's lines in Playtest and the playable story, and in Unity's story panel while they speak.
- **Files:** everything you've put into the story, to download again: the scripts it was made from (a Word, PDF or
  Final Draft file comes back both as the original file and as the text taken from it; the original is kept in your
  browser and in saved project files, and goes into engine exports too), voice recordings (with the line each belongs to), scene
  pictures and character portraits. **Download** saves one; **Download all (.zip)** saves them all, in a folder for
  each kind.
- **Items** (things the player can carry, like a key) and **Variables** (numbers, true/false values or text the story
  tracks).

### Find & replace

Open **Find & replace** in the contents column (⌘F / Ctrl+F). It searches titles, text, parentheticals and choices, lists
every match, and **Replace all** changes them in one step. Undo ↶ reverses it.

## 5. Graph: the story map

![The story map with scenes, routes, the key below, a minimap and a compass](images/graph.jpg)

Every scene is a card and every choice a route between cards. Each route leaves and enters its cards by whichever
sides keep the map tidiest: around other cards rather than through them, crossing as few other routes as it can, with
routes that share a side spread out in the order of where they go. The **key** under the map explains the marks:

| Mark | Means |
| --- | --- |
| **Start** tag | The story begins here. |
| **Ending** tag | The story can end here. |
| **Can't be reached** tag (dashed) | No route leads here yet. Add a choice to it, or delete it. |
| Solid route | A choice the player can make. |
| Dashed route with a padlock | A choice that needs an item or value, such as having the key. **🔒 Locked** in the toolbar (or **G**) hides or shows these routes. |
| Dotted route | The story continues on its own. |
| Dashed route with ◆ | A suggested choice, waiting for your OK in Review. |
| **Continue** pill on a card | The scene has Continue breaks; a number shows how many. |

Hover over a route to read its choice, and over a scene for a summary, including how many automated test plays ended
there. **Key** in the toolbar hides or shows the key; your choice is remembered.

- **Click** a scene to open its panel beside the map. It lists the scene's lines; click **+ Pause here**
  between two lines to make the player click Continue there, or **remove** to take a break out. **Edit in Review**
  opens the scene for everything else, and Esc closes the panel.
- **Double-click** a scene to open it in Review. **Drag** it to rearrange the map; your layout is saved with the
  project. **Reset layout** returns to automatic placement.
- **Add a scene** to a script you've already converted: **+ New scene** in the toolbar (or N), or **+ Scene after this**
  and **+ Choice to a new scene** in a scene's panel. Give it a title, and optionally a scene heading
  (`EXT. BOATHOUSE - NIGHT`) and its first line, then choose where it goes:
  - **Straight after** a scene: the story goes on into the new scene, then on to wherever that scene went before.
  - **As a new choice** in a scene: the reader can pick it as well as the ways the story already goes. If that
    scene went straight on, that way becomes a choice too, so it isn't lost; you choose its wording.
  - **On its own for now**: nothing leads to it yet (it's marked *Can't be reached*); connect it later with a choice in
    Review. Double-clicking an empty part of the map starts one here, at that spot.

  **Afterwards** says where the scene goes next: on to a scene, or the end. Write the rest of it in Review; Undo
  takes the new scene back.
- **Large stories:** the map places each scene after every scene that leads into it, so routes read left to
  right; a route that skips columns threads through the gaps between cards, and one that loops back to an earlier
  scene is a short **↩ name** stub (click it to go there). To follow the flow:
  - **◎ Focus** (on by default): when a scene's panel is open, everything except its routes in and out dims.
  - **Trace the ways to…**: pick an ending (or any scene) to light up every route from the start that can reach it.
  - **⋯ Faint straight-on routes**: draws routes that continue on their own (no choice) faintly, so choices stand out.
  - **Scenes**: scenes are grouped into scenes, starting at each scene heading (`INT.`/`EXT.`), shown by a coloured
    stripe on each card. Fold a scene to draw it as one card (click the card to unfold it), or **Fold all**.
- **Outline** (beside **Map**) shows the story as an indented list that reads like a branching script: each scene
  once, where a reader first reaches it, with its scene heading and first line. A choice's branches are indented and
  the story carries on below them where they meet again; a route to a scene already listed says **↪ joins** and
  links to it. Click a choice to fold its branch away, or a title to open it in Review.
- **Scroll** or **+ / −** to zoom (or pinch with two fingers), drag the background to move, **Fit** to see everything.
  Click the minimap to jump. On a phone, a map too big to read whole opens at a readable size on the start scene;
  drag to move around, or press **Fit** to see all of it.
- **Find a scene…** highlights matches; press Enter to go to the first.
- **Save map** downloads the whole map as an SVG image; **PNG** as a picture.

## 6. Ink: the generated story file

*This tab appears when Menu → **Tools for game developers** is on.*

![The generated Ink](images/ink.jpg)

This is the story in [Ink](https://www.inklestudios.com/ink/), the scripting language the game engines read. It is
regenerated whenever you edit, always the same way for the same story. The badge says whether it compiles. **Copy**,
**Download .ink** and **Download compiled .json** are there if a developer asks for them; otherwise you don't need this
chapter.

## 7. Playtest: play it as a player would

![Playtest, with the story on the left and the state panel on the right](images/playtest.jpg)

Click a choice (or press the number beside it, 1–9; Enter or Space goes on at a *Continue*) to play. After a choice the
text scrolls to where the new part begins, so you read on from its first line. **Undo choice** (Backspace) steps back;
**Restart** (R) begins again; **✎ Edit this scene** opens the scene you're reading in Review, to change it and come back.
**Voices**
(V) reads the dialogue aloud; **Dialogue only** (D) hides narration while you test. To hide it from players too, tick **Players see only
the dialogue** in Story settings; Playtest then shows *players see dialogue only*.

Choices you've taken before, in this read or an earlier one, are greyed out with a ✓ (you can still pick them), as
players see them in the playable story and the Unity and Unreal story panels. They're remembered through Restart;
**Forget chosen** makes every choice look new again.

**Show locked choices** (G) controls the choices you can't take yet because they need an item or value. When
shown, each sits greyed out under the real choices with a 🔒 and what it needs, such as *needs Archive Key*, so you can
see what the player is missing. Tick the item in the panel and it becomes a real choice. The same setting hides or shows
the padlock routes on the Graph.

The panel beside the story shows:

- In the writer's view the panel shows **What the reader has** (their items), and the **Stats** and **Journal** when the
  story has them. The rest of this list appears with Menu → **Tools for game developers** on.
- **Position:** the scene you are in, with **+ New scene after it**. When the story ends, **+ Add a scene here**
  carries it on from where it ended.
- **State:** every item and variable. Tick or change them to pretend the game gave or took something; the choices
  update straight away.
- **Save slot:** **Save** and **Load**. If you edit the story and then load, the save carries over the way a reader's
  would: your choices are replayed in the new version.
- **Automated playthroughs:** the app plays the story many times by itself and reports how many runs reached an ending,
  which scenes were visited, which endings were reached, and how often each conditional choice appeared.

## 8. Export: share it or send it to a developer

![Export: sharing options and the game-engine packages](images/export.jpg)

### Share your story

- **Download playable story (.html):** one web page that anyone can open on a computer or phone to read and play your
  story. Email it or put it on any website. It saves each reader's progress, offers undo and *Start over*, and plays your
  recordings or voices. If you send a revised copy, readers keep their place; if you cut a choice they made, they pick up
  just before it. After each choice the page scrolls to the start of the new text, which fades in, and *Continue* opens
  where they left off. On a computer, readers can press 1–9 to choose, Enter or Space to go on, and Backspace to undo.

  ![The playable story as a reader sees it](images/playable.jpg)

- **For itch.io (.zip):** the same playable story as a .zip with an `index.html`, the way itch.io and other game
  sites take an HTML game. On itch.io, make a new project, set its kind to *HTML*, upload the .zip and tick *This file
  will be played in the browser*. Readers see how many of the story's endings they've found (*Endings found: 1 of 2*,
  on the last page and the cover), and **A−** / **A+** change the text size, remembered in their browser.
- **Sharing for feedback:** tick **For feedback** under the download button and readers get a **✎ Note** button: they
  write what they think of what's on the page as they read, and **Notes** → **Download notes for the writer** gives
  them a small file to send you. **Share for feedback with a link** has two more things:
  - **Copy a play link** gives a link that opens just the story, with notes on, in any browser: nothing to download
    or install, and none of the writing app. The story is inside the link (after the `#`), so it isn't uploaded
    anywhere, but anyone with the link can read it. Pictures and recordings aren't included, and a long story is too
    big for a link (send the downloaded page instead).
  - **Bring in readers' notes…** takes a reader's notes file. Each note goes into the script as a note line, *Reader
    note: …*, right after the line the reader was looking at, so in Review you find it where it applies. Readers never
    see notes, and in the Ink they're comments. Notes on a line the script no longer has go at the start of the story,
    with the line they were about. Bringing the same file in twice adds nothing. Delete a note once you've dealt with it.

- **What changed since you brought it in:** above the script downloads, a line says what you've changed since the script
  came in; **See what changed** lists each scene's lines and choices, old and new.
- **Your script: Final Draft (.fdx), Word (.docx) or Fountain (.fountain):** the story as a screenplay again, with every change made in Pen to Ink (edited
  lines, new scenes, characters and choices; choices, items and conditions as the short notes on the Import page).
  The .fdx opens in Final Draft; the .docx in Word, Pages and Google Docs (in screenplay styles); the .fountain in
  Highland, Fade In, WriterSolo and Beat. Importing either again gives
  the same story. (In Final Draft, Pen to Ink's notes are General paragraphs; you can type new ones the same way.)
  In Chrome and Edge, choose your own script file in the Save window and an **Update** button writes later changes into it.
  Suggestions still waiting for your OK aren't included; pictures, voices and recordings stay in the project.
- **Download recording script (.csv):** every line of dialogue in story order, by character, with its direction
  (V.O., O.S. and the parenthetical) and the file name each recording should be saved as (`hall_001.wav`, `hall_002.wav`…
  for a scene's lines in order). Opens in Excel, Numbers or Google Sheets.
- **Download for Twine (.twee):** to keep editing in [Twine](https://twinery.org) (Library → Import). Scenes are
  laid out on Twine's map like your story map, and their text reads like your script. Choose what to include:
  - **Story and game logic:** choices that need items, effects and a book style, for Twine's SugarCube format.
  - **Story only:** just the scenes, their text and the links between them. Nothing is added, so it works in any
    Twine format (including the default, Harlowe); every choice is always shown.
- **Download for Ren’Py (.rpy):** the story as a visual novel for [Ren’Py](https://www.renpy.org), the free engine
  for dialogue-heavy games. Make a new project in the Ren’Py launcher, put the file in the project's `game` folder,
  delete the `script.rpy` the launcher made there, and launch. Each speaker becomes a character, choices become menus
  (a choice that needs an item only appears when the player has it), effects and once-only choices carry over, and a
  cutscene's lines go on by themselves. An exit to the game calls `nb_exit` and a cue calls `nb_cue`, which a
  developer fills in; pictures and sounds are added in Ren’Py. The file is checked against your story here, but hasn't
  been opened in Ren’Py by Pen to Ink itself.

### For a game engine

*These, and the Twine and Ren'Py downloads, appear when Menu → **Tools for game developers** is on. Without them, the
Export page says how to hand the story to a developer: save the project and send them the file.*

1. Choose **Unity** or **Unreal Engine**.
2. Check the **Package settings**. The defaults are fine unless your developer asked for a particular engine version or
   integration release.
3. The **Preflight** list must be all ticks: the story compiles, nothing blocks export, and the automated playthroughs
   reach an ending.
4. For Unity, choose **what to build**:
   - **A package for a game you already have** (the usual choice): your developer adds it to their game with Unity's
     Package Manager, and nothing in their project is replaced. **Story name** names the package; **Package version**
     goes up each time you send a new version (1.0.0, 1.1.0 …).
   - **A complete new Unity project**: the same package inside a project that opens straight to a demo scene, to try
     the story on its own.
5. Click **Build Unity package** (or Unreal). The app checks the package it built; *package verified* means it passed.
6. Click **Download .zip** and send that one file to your developer. (For Unity there's also **Download .tgz**, the same
   package as one file for Package Manager's *Install package from tarball*.)

![A verified Unity package ready to download](images/export-unity.jpg)

The zip contains your story, your original script, any voice recordings and pictures, a validation report, and setup
instructions for the developer. The Unity package installs the free Ink Unity Integration it runs on if the game doesn't
have it yet, and gives the developer ways to connect the story to the game: start it at any scene, react to its tags
and variables, and use the game's own inventory and save system.

The Unreal project gives the developer the same: a story panel, saves that survive a revised story, translations, cues,
locked choices, and tests that replay every ending. Opened in Unreal, it brings the story in by itself, and with the
runnable demo ticked, pressing Play shows the story.

**Conversations that stand on their own.** In a game where the player can talk to anyone in any order, tick **Each
conversation stands on its own** in Story settings (or write `@standalone` near the top of the script). The game starts
each conversation itself (a Conversation Trigger on each character, or `StartConversation`), so none has to be reached
from the start, opened by another, or lead to an ending, and *Things to check* stops asking for that; something only
the game gives (a pass, a key) becomes a note rather than a warning. Every conversation is still in the one story file
the game gets. To try one by itself, pick it in Playtest's **Play** list (next to *Voices*); the playable page's title
page lists them too. It plays from that conversation's first line and stops when it goes back to the world.

**Picking a conversation up partway.** Both packages come with an **Enter Dialogue Trigger**. The developer puts it on
a character or a spot in the level and picks a scene and the **line of dialogue** the player picks up on, from a list
of your lines as they read. For example, a gardener asks the player for flowers and the player goes off to find some.
When the player comes back with them, the trigger goes straight to "You found them!" instead of replaying the whole
conversation. It can wait until the player has an item, such as the flowers. The story remembers what happened before,
so items and choices still count. You don't need to mark anything in your script: every spoken line can be a starting
point.

**Story UI** (Unity and Unreal) sets how the story panel looks and behaves in the game: about 70 settings in groups you can
open and close, with a preview beside them. A setting you've changed is marked ● with a **↺** beside it that puts
just that one back to its default (the chosen look's); each group has **↺ Reset … to defaults**, and **Reset to
defaults** at the top puts everything back.

- **Look:** *Book*, *Night* or *Minimal* set the colours; changing any colour makes it *Custom*. Your other settings stay.
- **Colours:** panel, story text, speaker names, scene headings, notes, buttons, button text, highlights and the border.
- **Panel:** where it sits (bottom, centre, left, right, full screen, or *Custom* with its four edges), how see-through it
  is, padding and a border.
- **Text:** size, line spacing, space between lines, alignment, and **what stays on screen**: everything (scrolling),
  only the current scene, or only the latest line, one at a time, like a visual novel.
- **Speakers and scenes:** names above the line or before it (*NAME: …*), their size and capitals, stage directions,
  and scene headings with their size and capitals.
- **Typing and pacing:** the typewriter speed, a pause after each sentence, lines that fade in, whether a click finishes
  the line, and going on past Continue breaks by itself after a few seconds.
- **Choices and buttons:** numbers, alignment, text size, height, spacing, how solid the buttons are (and when pointed
  at), and the words on the Continue button (with or without its arrow) and at the ending.
- **Toolbar:** the Restart, Save and Load buttons each on or off with your own words, and the status messages.
- **Scene pictures:** on or off, filling the screen or shown whole, darkened behind the panel, and how fast they fade in.
- **Character portraits:** the speaking character's portrait on or off, standing on the panel or inside it beside the
  text, on the left, the right, or taking turns as a conversation goes back and forth, its height, mirrored on the
  right so characters face each other, its fade, and whether it stays during narration.
- **Screen and sound:** the screen size the panel is designed for, whether it scales with the width or height, and the
  volume of voice clips.

These settings are saved with your project. Your developer can change any of them later in Unity by selecting the
*NarrativeTheme* asset in *Assets/NarrativeBridge/(your story)*; changes show while the game runs.

## 9. Things to check, and the Logbook

**Things to check** lists anything worth your attention, in plain words, with what to do about it:

| Mark | Means |
| --- | --- |
| ● **must fix** | Stops export. For example, a choice leads to a scene that doesn't exist. |
| ◆ **needs your OK** | A suggestion waiting for approval. |
| ▲ **worth a look** | Probably fine, but check it. For example, a scene no choice leads to. |
| ○ **note** | Information only. |

Click an entry to jump to the scene it concerns. Some entries can be fixed with a new scene: a choice that leads
to a scene that doesn't exist offers **+ Create** it (under the name the choice uses), and a scene where the reader
gets stuck offers **+ Add a scene after it**. On the Graph, click *⚠ Missing* to do the same. Tick **details** to see technical codes. *Nothing to fix* means the
story is ready to export. ⌘. (Ctrl+.) shows or hides the panel.

![The Logbook](images/logbook.jpg)

The **Logbook** (⌘L / Ctrl+L) records what the app has done: imports, processing, exports and errors. It never contains
your story's text, so it is safe to attach to a bug report. Choose how much to show, search it, or **copy**,
**download** or **clear** it.

## 10. Saving, drafts and working offline

- **Another browser or computer:** click **⇅ other browsers** in the top bar.
  - **As a file (no account):** *Save the project file* gives you one file with everything (the story, recordings,
    recording sessions, pictures, portraits, the original scripts and the Unity settings); open it anywhere with
    **Open project**.
  - **As a link (small stories):** **Copy a link to this story** puts the whole story into a link. Open it in any
    browser and the story opens in Pen to Ink (the one that was open is kept in Drafts). The story is inside the
    part of the link after `#`, which browsers never send to a website, so it isn't uploaded anywhere, but anyone you
    give the link to can read it. Pictures and recordings aren't included, and a long story is too big for a link: use
    a file for those.
  - **In the cloud:** paste a GitHub token (classic, with only the `gist` scope; it stays in your browser and goes
    only to GitHub) and click **Save this project to the cloud**. It's kept as a *private* Gist in your GitHub
    account. In any other browser, open the same window, paste the token, click **Show my cloud projects** and
    **Open** the one you want. Save to the cloud again to update it.

- **Autosave:** your project is remembered in this browser, with room for large projects. *✓ kept in this browser*
  confirms it. If the browser's storage is almost full or stops working, a warning appears instead, and closing the page
  asks first: use **Save project** then.
- **Save project** (⌘S / Ctrl+S) saves a `.nbproj.json` file containing everything, including recordings. **Open
  project** (⌘O / Ctrl+O) loads one. Use this to move work to another computer, share it with a collaborator, or keep a
  backup. Clearing your browser's history, or using a private window, loses the remembered copy.
- **In Chrome and Edge** (computers and Chromebooks) these are real files:
  - The first Save asks where to save. After that, ⌘S saves to the same file, and the top of the page shows *✓ saved to
    your-file.nbproj.json*, or *edited · ⌘S saves to …* when there are unsaved changes.
  - **Save as…** (⇧⌘S) saves to a new file.
  - Exports open a Save dialog, and each kind of export remembers its folder.
  - The Import page lists **Recent project files** to reopen in one click.
  - Install the website as an app (the install icon in the address bar), and you can open scripts, stories and project
    files with it from your computer (*Open with → Pen to Ink*).
- **In Safari and Firefox,** saves and exports are downloads, as before. In Safari, choose *File → Add to Dock* and open
  Pen to Ink from the Dock; otherwise Safari clears a site's stored work after a week without a visit.
- **The offline file** shows its version at the bottom of the Import page. **Check for a newer version** asks GitHub
  (only when you click it).
- **Drafts** (in Story settings): type a name and click **Keep a draft** before a big change. **Restore** brings a draft
  back, and undo ↶ reverses the restore. A draft is also kept automatically before your story is replaced by a new
  conversion or an opened project file. On the Import page, *Or pick up earlier work* lists earlier stories.
- **Undo and redo** (⌘Z / ⇧⌘Z) cover every edit in Review and Graph.
- **New** returns to Import to start another story; the current one is kept as a draft when you convert.

## 11. Voices and recorded dialogue

- **Character voices:** in Story settings, pick a voice, speed and pitch for each character and press ▷ to hear it.
  These use your computer's built-in voices.
- **Recordings:** beside any line of dialogue in Review, press **●** to record it with your microphone, **♪** to attach
  an audio file (WAV, MP3 or OGG; other formats are converted), and ▶ to play it back. A line with a recording uses it
  instead of the voice.
- **Many recordings at once:** download the **recording script** on the Export page. It lists every line of dialogue
  with the file name to save each recording as (the *Clip* column). Once your actors send the files back, click
  **Add recordings…** (on the Export page under the recording script, or in Story settings under *Recordings*) and pick
  them all, or drop them there. Each file is attached to its line; a file named by its row number, like `12.wav`, works
  too, and one for a line that already has a recording replaces it. Files that match no line are listed, and one Undo
  takes the whole batch back off.
- **A whole recording session:** if your actor recorded everything in one long file, click **Link a whole session…**
  (next to *Add recordings…*) and load it. You see its waveform (the whole session, and a zoomed view you can scroll by
  clicking the whole one) and every line of dialogue. Mark where each line is:
  - pick a line, then **drag across the zoomed waveform** over its take;
  - or type its **start** and **end** (like `1:02.50`);
  - or play the session and press **I** at the start and **O** at the end (or the ⇤ ⇥ buttons).

  **Find takes** looks for the pauses between takes (adjust *Sensitivity* and *Pause between takes* if it finds too
  many or too few). Then pick the first line they belong to and **Give the takes to lines in order**. *Lines of* shows
  one character's lines, handy for a session with one actor. ▶ (or Enter) plays a line's stretch; ✕ unlinks it.
  Every change is **saved as you make it**, like regions in Pro Tools: a linked line plays its stretch of the session
  (nothing is copied), marked ✂ in Review, and Undo takes a change back. Open the session again any time to move a
  line's start or end. The session is kept in your browser and in saved project files; exports get each line as its
  own file.
- **Editing a clip:** ✎ beside any recording opens its edits: **trim** the start and end, **fade** in and out, and the
  **volume** (in decibels). They're saved as you change them and never alter the recording itself; ▶ plays the clip
  with its edits, **Undo all edits** clears them, and exports get the clip with its edits applied.
- Recordings and scene pictures travel with the playable story, the Unity and Unreal packages, and saved project
  files.

## 12. Keyboard shortcuts

Press **?** at any time to see them all. On Windows and Linux, use Ctrl instead of ⌘.

| Anywhere | |
| --- | --- |
| ⌘1 – ⌘6 | Go to chapter I – VI |
| ⌘S / ⌘O | Save / open project |
| ⌘Z / ⇧⌘Z | Undo / redo |
| ⌘F | Find |
| ⌘. | Show or hide Things to check |
| ⌘L | Open the Logbook |

| Review | | Playtest | | Graph | |
| --- | --- | --- | --- | --- | --- |
| [ / ] | Previous / next scene | 1 – 9 | Pick a choice | / | Find a scene |
| D | Dialogue only | Backspace | Undo a choice | F | Fit the map |
| | | R | Restart | + / − | Zoom |
| | | V | Voices on / off | Tab | Move between scenes |
| | | G | Locked choices on / off | G | Locked routes on / off |
| | | | | Space | Show a scene's lines |
| | | | | Enter | Open it in Review |
| | | | | Esc | Close the scene panel |

## 13. Structured markers: notes you can add to your script

Markers are short lines you write into any script (Fountain, plain text, Markdown, or a Final Draft, Word or PDF file) to
decide the structure yourself. They're what *As I wrote it*, the default, builds the story from, and they work with *Suggest choices for me* too. Each
marker goes on a line of its own; ids are letters, digits and underscores.

```text
@passage archive_entry Archive Entrance     start a passage (id + optional title)
@start archive_entry                         choose the start passage
@item archive_key "Archive Key" consumable   declare an item (consumable is a label for the game)
@var trust = 0                               declare a variable (true/false, a whole number or "text")
@give archive_key   @take archive_key        give or take an item
@set trust = 2      @add trust 1             change a variable
* [Choice text] -> target                    a choice that disappears once picked
+ [Choice text] -> target                    a choice that can be picked again
+ {has archive_key} [Open it] -> vault @take archive_key
+ {has archive_key} [Use the key] -> vault @forced    once they have the key, it's the only choice
+ {trust >= 2 and not has lamp} [Trust her] -> ally
- [Markdown link choice](#target)
-> target                                    continue to another passage
@pause                                       a Continue break: the player clicks Continue to read on
@cutscene                                    this passage is a cutscene: only its dialogue, playing by itself
@act act_one The Storm                       the passages after it are in this act (a bare @act ends it)
@exit wolf_fight The player fights wolves    an exit to the game: the dialogue stops while the game plays
@cue music calm                              a cue for the game: music, ambience, a sound or a screen shake
@end                                         end the story here
## Heading {#custom_id}                      a Markdown heading as a passage with a chosen id
```

A few rules worth knowing:

- Once a script has a `@passage`, only `@passage` lines start scenes; scene headings stay inside the scene they're in.
  Anything before the first `@passage` (other than `@item`, `@var` and `@start`) goes into a scene called *Opening*.
- A scene with no choices and no `-> target` goes on to the next scene in the script; the last one is an ending.
- A scene can have choices **and** a `-> target`: the target is taken only when none of the choices is open.
- Items and variables used by `@give`, `@take`, `@set` or `@add` are declared for you if you forget. An item that's only
  used in a `{condition}` must be declared with `@item`.

This is how the markers in a small script become a story map:

```mermaid
flowchart LR
    yard["@passage yard"] -->|"* [Ask about the key] -> stables"| stables["@passage stables"]
    stables -->|"@exit wolf_fight"| game[["The game plays"]]
    game -->|"resumes the story"| stables
    stables -->|"@give gate_key, then -> yard"| yard
    yard -->|"+ {has gate_key} [Unlock the gate] -> gate"| gate["@passage gate<br/>@cutscene"]
    yard -->|"+ [Walk away] -> END"| END(["END"])
    gate -->|"@end"| END
```

**[The structured marker reference](STRUCTURED_MARKERS.md)** has every marker in detail with examples, the full rules
for conditions, a worked example with the Ink it turns into, what each export does with each marker, and diagrams of the
whole pipeline and of how items unlock choices. The **Structured marker reference** at the bottom of the Import page has
the short list, and *The Locked Archive* sample uses markers throughout.

## 14. Troubleshooting

- **The offline file opens as text or code.** Right-click it → *Open With* → your web browser.
- **Nothing appears.** Try another browser, and check the whole file downloaded (it is about 3 MB).
- **A file won't import.** The message under the drop box says why. Scanned PDFs and old `.doc` files can't be read.
- **Export buttons are greyed out.** Fix the ● *must fix* items in Things to check. Buttons are also disabled for a moment
  while the app re-checks the story after an edit.
- **A choice I expected isn't in the game.** It may still be *pending*: approve it in Review.
- **The page offers "A new edition of Pen to Ink is ready".** Click **Reload**; your work is kept.
- **Reporting a problem:** open the Logbook (⌘L / Ctrl+L), click **download**, and attach the file to a
  [new issue](https://github.com/FlamingAirplane/Script-to-Game-Converter/issues). It contains no story text.
