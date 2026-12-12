# Pen to Ink for writers

Turn your script into a playable, interactive story, with nothing to install.

This page is the short version. The [full user guide](https://github.com/FlamingAirplane/Script-to-Game-Converter/blob/main/docs/USER_GUIDE.md) explains every screen, with pictures.

## Getting started

1. Get the file **`Pen-to-Ink.html`** from whoever sent you this, and save it somewhere easy, such as your Documents folder.
2. **Double-click it.** It opens in your web browser (Safari, Chrome, Edge or Firefox).
3. Follow the four steps on the first screen.

That's it. It works without an internet connection, and your scripts are never uploaded anywhere.

No script yet? Choose **Start writing from scratch** (at the top of the first page): you get one empty scene in Review with
the cursor ready, and write the story there, scene by scene.

## What to bring

- A **Final Draft** script (`.fdx`), or
- A **Word** document (`.docx`). Screenplays that use Word's screenplay styles keep their scene headings, characters and
  dialogue; other documents become one scene per heading, or
- A **PDF** (`.pdf`). A screenplay in standard layout keeps its scene headings, characters, dialogue and transitions
  (page numbers and MORE / CONT'D are tidied away); a novel or story becomes one scene per chapter heading, or
- A **Fountain** screenplay (`.fountain`) or a **plain-text** export (`.txt`), or
- A **Markdown** file (`.md`), or just paste your text in, or
- A story you started in **Twine** (`.twee`, or the `.html` from *Publish to File*) or **Ink** (`.ink`), to keep working
  on it here.

Scanned PDFs (pictures of pages) and old `.doc` files can't be read. Export the script from your writing app, or save as
`.docx`, instead. If you have both, an `.fdx` or `.docx` is more exact than a PDF. Italics, bold and underlining are
kept (PDFs excepted), and show in Playtest, the playable story and Unity. In Review they appear as `<i>…</i>`, `<b>…</b>`
and `<u>…</u>`, which you can type too. Fonts aren't kept; all of your words are.

**Comparing drafts:** in Story settings, *Compare* next to a draft shows what changed since: scenes added, removed or
renamed, and every line and choice that changed.

## Hearing your dialogue

- **Voices:** in *Review → Story settings*, give each character a voice, speed and pitch, then press ▷ to hear it. In
  *Playtest*, switch **Voices on** to have every line read aloud as you play.
- **Recordings:** next to any line of dialogue, press **●** to record it with your microphone, or **♪** to attach an
  audio file (WAV, MP3, OGG; other formats are converted). Press ▶ to play it back. A line with a recording uses the
  recording instead of the voice.
- Recordings go along with every export: the playable story and the Unity and Unreal
  packages. **Save project** keeps them inside the project file too.

## Keeping your work

Your project is remembered in the browser you used. To keep a copy you can reopen on another computer or send to someone,
click **Save project** (top right). This saves a `.nbproj.json` file. Use **Open project** to load it again.

In **Chrome or Edge**, that's a real file: after the first save, ⌘S (Ctrl+S) saves straight back to it, **Save as…**
makes a copy, and the Import page lists your recent project files. In **Safari**, choose *File → Add to Dock* and use
Pen to Ink from the Dock, so Safari doesn't clear your work after a week away. The offline file shows its version at
the bottom of the first page, with a button to check for a newer one.

If you clear your browser history or use a private window, the remembered copy is lost, so save a project file you want to keep.
The top of the page says *kept in this browser* while autosave works, and warns you if the browser runs out of room.

**Drafts.** Before a big rewrite, open **Story settings** (top of the Review list), name a draft and click **Keep a draft**.
**Restore** brings it back, and the undo button takes you back again if you change your mind. Converting a new script
keeps the old story as a draft automatically; find it on the Import page under *Or pick up earlier work*.

**At a glance** (also in Story settings) shows the word count, reading time, choices, endings, and how many lines each
character speaks, which helps when you plan a voice recording session.

**Using the website offline.** After you have opened the website once, it also opens without an internet connection.
Your browser may offer to install it as an app (in Chrome or Edge, the install icon in the address bar; on iPhone or iPad,
Share → *Add to Home Screen*).

**A game where the player talks to anyone, in any order.** In Story settings, tick **Each conversation stands on its
own**. Each conversation is then its own piece of dialogue that the game starts when it likes, all of them in one story
file. In Playtest, the **Play** list next to *Voices* plays any one of them by itself.

## Sharing your story

In the **Export** tab, under *Share your story*:

- **Download playable story** gives you one web page. Anyone can open it on a computer or phone to read and play your
  story, with no installs. Email it, or put it on any website. If you fix something and send a new copy, readers keep
  their place: the page finds where they were in the new version (or the nearest point, if you cut that choice).
- **Recording script** and **Translation sheet** are spreadsheets of every line, for voice actors and translators.


**Your script, with your changes.** On *Export*, **Your script** gives you the story as a screenplay again, with every change you made
here: as a Final Draft file (`.fdx`), a Word file (`.docx`, in screenplay styles; Pages and Google Docs open it
too), or a Fountain file (`.fountain`) for Highland, Fade In, WriterSolo or Beat.
Your choices are written as short notes; bring the file back in any time and you get the same story.
In Chrome or Edge, pick your own script file in the Save window and an **Update** button keeps it current as you write.

## Handing off to a developer

The simplest way: click **Save project** (top right) and send the file to whoever is building the game. They open it in
Pen to Ink and make the package for their game engine.

To make the package yourself, open **Menu → Tools for game developers** (it adds the parts of Pen to Ink only a developer
needs). Then in the **Export** tab, choose Unity or Unreal, click **Build package**, then **Download .zip**, and send that
one zip file to whoever is building the game. It includes your story, your original script and instructions for them. For Unity it's a package they
add to the game they already have (nothing in their project is replaced); choose *A complete new Unity project* instead to
try the story on its own.

For Unity, **Story UI** on the same page sets how the story looks and behaves in the game (about 70 settings: colours,
where the panel sits, text, speakers, typing and pacing, buttons, pictures and character portraits), with a preview as
you change them. Give each character a portrait in Review → Story settings → Characters, and it shows while they speak.

Your voice actors can work from the **recording script** (Export page): it names the file for every line. Click
**Add recordings…** and pick all their files at once to attach each to its line. If they recorded one long session
instead, click **Link a whole session…**: it finds the takes, gives them to the lines in order, and you drag or type to
adjust each line's start and end; it's saved as you go. ✎ beside any recording trims it, fades it and changes its volume without touching the recording.

To get any of your files back (scripts, recordings, pictures, portraits), open **Review → Story settings → Files**:
download one, or **Download all (.zip)**.

To show a picture when a scene begins, open the scene in **Review** and click **+ Add a picture** under *Scene
picture*, or drop an image there.

To make the player click **Continue** before the rest of a scene appears, open the scene in **Review** and click
**+ Pause**, then move it up between the two lines; or on the **Graph**, click the scene and click **+ Pause here**
between two of its lines.

If your story is part of a game with more than dialogue (exploring, fights, puzzles), turn on **Menu → Tools for game
developers** and add **+ Exit to game** in Review
where the dialogue should stop and the game take over. Name it (the game sees the name) and say what happens; the game
picks the story up again afterwards, where it left off or at another scene.

## Shortcuts

Press **?** anywhere to see every keyboard shortcut. The handy ones: ⌘S (Ctrl+S on Windows) saves your project,
⌘F finds text, and in Playtest the number keys pick a choice and Backspace undoes it. Press G in Playtest or on the Graph to show or hide
choices that need an item or value.

## Troubleshooting

- **The file opens as text or code instead of the app.** Right-click it → *Open With* → your web browser.
- **Nothing appears.** Try a different browser, and make sure the whole file downloaded (it's about 3 MB).
- **Reporting a problem:** press ⌘L (Ctrl+L on Windows) to open the **Logbook**, click **download**, and attach
  the file to your report. It records what the app did, never your story's text.
- **Something in Things to check is red.** Click it. It takes you to the scene that needs fixing and explains what to do. Red
  items stop the export; yellow and purple ones are suggestions.
