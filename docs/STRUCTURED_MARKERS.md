# Structured markers

**Structured import is the default way to use Pen to Ink.** You write your script as usual, and add short markers on
their own lines wherever you want to decide the structure yourself: where a passage starts, which choices the player gets,
what an item unlocks, where the game takes over. The app builds the story exactly as you mark it.

You don't have to mark everything. A script with no markers at all still converts, one passage per scene (or per Markdown
heading), and you can add markers a few at a time as you plan the branches.

Markers work in every script format the app reads: Fountain (`.fountain`), plain text (`.txt`) and Markdown (`.md`), and
Final Draft, Word and PDF files, which are converted to one of those first. They also work in the other two conversion
modes, *Faithful* and *Interactive adaptation*; the mode mostly decides what the app adds on its own (nothing, or
suggestions for you to approve).

Contents

1. [From script to game](#1-from-script-to-game)
2. [Quick reference](#2-quick-reference)
3. [Passages and flow](#3-passages-and-flow)
4. [Choices](#4-choices)
5. [Items and variables](#5-items-and-variables)
6. [Conditions](#6-conditions)
7. [Pacing and the game: pauses, cutscenes, exits and cues](#7-pacing-and-the-game-pauses-cutscenes-exits-and-cues)
8. [A worked example](#8-a-worked-example)
9. [What the exports do with markers](#9-what-the-exports-do-with-markers)
10. [Mistakes the app catches](#10-mistakes-the-app-catches)
11. [Conversations: a story in chunks](#11-conversations-a-story-in-chunks)

## 1. From script to game

Every format has its own parser, but they all share one marker grammar
([`src/core/parsing/markers.ts`](../src/core/parsing/markers.ts)). Markers become parts of the story model, the model becomes
one Ink story, and every export is made from that same Ink.

```mermaid
flowchart LR
    subgraph Write["You write"]
        S["Script with markers<br/>.fountain .txt .md<br/>.fdx .docx .pdf"]
    end
    subgraph Read["Pen to Ink reads"]
        P["Parser<br/>(Fountain, plain text, Markdown)"]
        M["Marker grammar<br/>markers.ts"]
        B["Story builder<br/>builder.ts"]
        ISR[("Story model<br/>passages, choices,<br/>items, variables")]
    end
    subgraph Make["…and makes"]
        V["Validation and<br/>Diagnostics"]
        INK["Ink story<br/>inkgen.ts"]
        C["Compiled with inkjs<br/>+ playthrough smoke test"]
    end
    subgraph Out["Exports"]
        PT["Playtest and<br/>playable web page"]
        TW["Twine (.twee)"]
        UN["Unity package"]
        UE["Unreal project"]
    end
    S --> P
    P <--> M
    P -->|"text, dialogue, markers"| B
    B --> ISR
    ISR --> V
    ISR --> INK
    INK --> C
    C --> PT
    C --> UN
    C --> UE
    ISR --> TW
```

The Review, Graph and Playtest tabs all work on the story model in the middle, so anything a marker sets up can also be
changed there afterwards (and the reverse: Review's *+ Exit to game*, *+ Continue break* and *🎬 Cutscene* make the same
things the markers do).

## 2. Quick reference

Write each marker on a line of its own. Ids (passage, item and variable names) are letters, digits and underscores, and
don't start with a digit: `archive_key`, `act2_finale`.

| Marker | What it does |
| --- | --- |
| `@passage id Optional Title` | Starts a passage. Everything up to the next `@passage` belongs to it. |
| `@start id` | Makes `id` the passage the story starts at (default: the first passage). |
| `@end` | This passage is an ending. |
| `@act id Optional Title` | The passages after it are in this act; a bare `@act` ends it. |
| `-> id` | When this passage is done, go on to `id`. `-> END` ends the story. |
| `* [Text] -> id` | A choice that disappears once picked. |
| `+ [Text] -> id` | A choice that can be picked every time the player comes back. |
| `+ {condition} [Text] -> id` | A choice shown only when the condition is true. |
| `… -> id @give x @take y @set v = 2 @add n 1` | A choice that changes items or variables when picked. |
| `… -> id @forced` | While its condition is true, the only choice in the passage. |
| `- [Text](#id)` | A choice written as a Markdown link. |
| `@item id "Display Name" consumable` | Declares an inventory item. |
| `@var id = value` | Declares a variable: `true`/`false`, a whole number, or `"text"`. |
| `@give id` / `@take id` | Gives or takes an item at this point in the passage. |
| `@stat id "Label" = n` | A number the player sees (a stat), noted when it changes. |
| `… -> id @cost money 5` | A choice that needs `money >= 5`, and takes 5 off when picked. |
| `@if {condition}` … `@else` … `@endif` | Lines shown only while the condition holds (or, after `@else`, while it doesn't). |
| `@learn id "What they found out"` | The player learns something: kept in the Journal, tested with `{knows id}`. |
| `@set id = value` / `@add id n` | Sets a variable, or adds to it (`n` can be negative). |
| `@pause` | A Continue break: what follows waits for the player. |
| `@cutscene` | This passage is a cutscene: only its dialogue, playing by itself. |
| `@conversation id Optional Title` | Starts a conversation, and its first passage (same id). A bare `@conversation` ends it. |
| `@opens {condition}` | The conversation is offered only while the condition is true. |
| `@standalone` | Each conversation stands on its own: the game starts each one, so none has to be reached from the start, opened by another, or lead to an ending. Put it near the top. (Story settings → *Each conversation stands on its own*.) |
| `-> LEAVE` | Ends the conversation: back to the world, where the player picks the next one. |
| `@exit name Note for the game` | An exit to the game: the dialogue stops until the game resumes it. |
| `@cue name value` | A cue for the game, such as music or a screen shake (an Ink tag `#name:value`). |
| `## Heading {#id}` | Markdown only: a heading that becomes a passage with the id you choose. |

The same list is at the bottom of the Import page, under **Structured marker reference**. *The Locked Archive* sample uses
most of them.

## 3. Passages and flow

### `@passage`

```text
@passage archive_entry Archive Entrance
```

Starts a passage with the id `archive_entry` and the title *Archive Entrance*. The id is what choices and diverts point
at; the title is what Review and the story map show. Without a title the id is used, tidied up (`archive_entry` →
*Archive Entry*).

As soon as a script has one `@passage`, **only** `@passage` lines start passages. Scene headings and Markdown headings
then stay inside the passage they're in (as text or a note), so you can split and join scenes freely. Without any
`@passage`, Markdown headings make the passages, otherwise scene headings do.

Anything written before the first `@passage` goes into a passage called *Opening*, except `@item`, `@var` and `@start`,
which are about the whole story and can sit at the top of the file without making one.

### `@start`

```text
@start cold_open
```

The story starts at `cold_open` instead of the first passage. Write it anywhere.

### `-> target` and `@end`

```text
-> vault          go on to the passage "vault"
-> END            end the story here
@end              end the story here
```

A passage ends in one of four ways, and the app checks them in this order:

```mermaid
flowchart TD
    A["End of a passage's text"] --> Q1{"Has choices?"}
    Q1 -->|yes| CH["Player picks a choice"]
    Q1 -->|no| Q2{"Has -> target?"}
    Q2 -->|yes| D["Goes on to target"]
    Q2 -->|no| Q3{"Marked @end<br/>or -> END?"}
    Q3 -->|yes| E(["Ending"])
    Q3 -->|no| Q4{"Another passage<br/>after it in the script?"}
    Q4 -->|yes| N["Goes on to the next passage"]
    Q4 -->|no| E
    CH -.->|"no choice is open<br/>and it has -> target"| D
```

So a script that's just passages one after another plays straight through, and the last passage is the ending. A passage
can have both choices and a `-> target`: the divert then becomes a hidden fallback, taken only when every choice is
closed (by its condition, or because it was a `*` choice already picked), so the player never gets stuck. A passage with
more than one `-> target` uses the last one (and Diagnostics says so).

### `@act`: group passages into acts

```text
@act act_one The Storm
@passage harbour Harbour
…
@passage lighthouse Lighthouse
…
@act act_two
@passage cliff Cliff
…
@act
@passage epilogue Epilogue
```

Every passage that starts after an `@act` line is in that act, until the next `@act`. `act_one` is the act's id (letters,
digits and underscores; the game uses it), and the words after it are its title; without them the title comes from the id
(*Act Two*). A bare `@act` ends the act: the passages after it are in none. Acts are optional and only group passages: the
story plays exactly the same. Review lists the passages by act, and *Passage settings → 🎭 Act* puts a passage in an act,
makes a new one, renames one or removes it.

## 4. Choices

```text
* [Ask about the key] -> stables
+ [Walk away] -> END
+ {has gate_key} [Unlock the gate] -> gate @take gate_key
```

- `*` makes a **once-only** choice: after it's been picked it's gone when the player returns to the passage.
- `+` makes a **sticky** choice that's offered every time.
- The text in `[…]` is what the player sees.
- `-> target` is where it goes. Leave it out, or write `-> END`, to end the story.
- `{…}` before the text is a [condition](#6-conditions): the choice is shown only when it's true. Several `{…}` must
  all be true: `+ {has lamp} {trust >= 2} [Go down] -> cellar`.
- After the target, any of `@give`, `@take`, `@set`, `@add` change the story's state when the choice is picked, in the
  order written: `+ [Pay the ferryman] -> river @take coin @add debt -1`.

### Forced choices: `@forced`

```text
+ {has archive_key} [Use the key] -> vault @forced
+ [Knock] -> vault
+ [Leave] -> END
```

While its condition is true, a forced choice is the **only** choice in the passage: once the player has the key, *Knock*
and *Leave* disappear. Without the key, the forced choice is hidden and the others are offered as usual. In the Ink this
becomes an extra `{not has_archive_key}` on each of the other choices.

### Markdown link choices

```markdown
- [Search the reading room](#find_key)
- [Leave](#outside) @give lantern
```

In Markdown, a `-` list item that's only a link to `#id` is a sticky choice to `id`. Effects and `@forced` can follow it.

### How passages, choices and exits connect

```mermaid
flowchart LR
    yard["yard<br/>(passage)"]
    stables["stables"]
    gate["gate<br/>🎬 cutscene"]
    game[["The game:<br/>wolf_fight"]]
    END(["END"])

    yard -->|"* Ask about the key<br/>(once only)"| stables
    yard -->|"+ {has gate_key and trust >= 1}<br/>Unlock the gate · @take gate_key"| gate
    yard -->|"+ Walk away"| END
    stables -->|"@exit wolf_fight"| game
    game -->|"Resume()"| stables
    stables -->|"-> yard<br/>after @give gate_key"| yard
    gate -->|"@end"| END
```

This is the story from the [worked example](#8-a-worked-example): passages are the boxes, choices and diverts the arrows,
and an exit hands the player to the game in the middle of a passage and back again.

## 5. Items and variables

### `@item`

```text
@item gate_key "Gate Key" consumable
```

Declares an item with the id `gate_key`, shown to players and in the game as *Gate Key* (without a name, the id is
tidied up). `consumable` is a label for the game, meaning the item is used up; it doesn't change how the story plays.

In Ink, every item is a true/false variable: `VAR has_gate_key = false`. The player starts without it.

### `@give` and `@take`

```text
@give gate_key
@take gate_key
```

On a line of their own they happen when the player reads that point of the passage; after a choice's target they happen
when the choice is picked. An item that's given or taken but never declared is declared for you (Diagnostics notes it),
but an item that's only used in a condition must be declared with `@item`.

### `@var`, `@set` and `@add`

```text
@var trust = 0            a number (whole numbers only)
@var met_rosa = false     true or false
@var mood = "calm"        text
@set trust = 2
@set met_rosa             with no value, sets it to true
@add trust 1
@add trust -1
```

`@var` declares a variable and its starting value, which also decides its type. `@set` gives it a new value; `@add`
adds a number (1 if you leave the number out). A variable that's set but never declared is declared for you, starting at
`0`, `false` or `""`.

### The item and condition flow

```mermaid
sequenceDiagram
    autonumber
    participant S as Script markers
    participant I as Ink story
    participant P as Player / reader
    participant G as Game inventory<br/>(Unity, Unreal)
    S->>I: @item gate_key → VAR has_gate_key = false
    S->>I: @give gate_key → ~ has_gate_key = true
    S->>I: + {has gate_key} [Unlock the gate] @take gate_key
    P->>I: reads the passage with @give
    I-->>G: has_gate_key changed to true (the game can mirror it)
    P->>I: comes back to the yard
    I->>P: "Unlock the gate" is now offered
    P->>I: picks it
    I->>I: ~ has_gate_key = false, -> gate
    I-->>G: has_gate_key changed to false
    Note over G,I: A game can also own the inventory (IInventoryAuthority in Unity,<br/>INarrativeInventoryAuthority in Unreal) and set has_ variables itself.
```

## 6. Conditions

A condition goes in `{…}` before a choice's text.

| Write | True when |
| --- | --- |
| `has gate_key` | the player has the item |
| `knows back_room` | the player has learned it (`@learn`); the same as `has` |
| `seen bartender` | the player has been through that passage before (and left it) |
| `gate_key` | the same, if `gate_key` is an item; if it's a true/false variable, when it's true |
| `not has lamp` or `!has lamp` | the player doesn't have it |
| `trust >= 2` | comparing a variable: `==`, `!=`, `>`, `>=`, `<`, `<=` |
| `mood == "calm"` | text compares with quotes |
| `has key and trust >= 1` | both are true (`and` or `&&`) |
| `has key or trust >= 3` | either is true (`or` or `\|\|`) |

`and` binds tighter than `or`, so `has a or has b and trust > 1` means *has a*, or else *has b with trust over 1*. There
are no brackets; use two `{…}` blocks when you need both parts to hold.

## 7. Pacing and the game: pauses, cutscenes, exits and cues

### `@pause`: a Continue break

```text
The door swings open.
@pause
Inside, a single ledger glows.
```

The player sees *Continue* and the rest of the passage waits for them. In Ink it's a lone `+ [Continue]` choice followed by
a gather `-`, so every Ink player shows it as a button.

### `@cutscene`

```text
@passage farewell The Farewell
@cutscene
```

The whole passage plays as a cutscene: only its dialogue is kept, each line tagged `#cutscene`, and readers show the lines
one at a time, going on by themselves (1.2 s plus 0.055 s a letter, between 2 and 9 s) with a Skip button. Narration and
other text become comments players don't see, and `@pause` breaks in it are dropped. It can go anywhere in the passage.

### `@exit`: hand over to the game

```text
@exit wolf_fight The player fights the wolves in the paddock.
```

The dialogue stops here and the game takes over: `wolf_fight` is the exit's name (made safe for code: letters, digits and
underscores), and anything after it is a note for the game's developer. When the game is done it resumes the story where
it stopped, or at another passage.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Dialogue
    Dialogue --> ExitReached: reaches @exit wolf_fight
    ExitReached --> GamePlays: game hears ExitReached("wolf_fight")
    GamePlays --> Dialogue: Resume() (carries on after the exit)
    GamePlays --> OtherPassage: ResumeAt("passage")
    OtherPassage --> Dialogue
    Dialogue --> [*]: an ending
```

In Ink it's a single choice `+ [Back to the game: wolf_fight] // note` and a gather. A player with no game (Playtest, the
playable web page) shows a *Resume* button there.

### `@cue`: tell the game something

```text
@cue music dusk
@cue shake
@cue stop_music
```

A cue is an Ink tag (`# music:dusk`) attached to the next line, for the game to act on. Its name decides what Playtest and
the exports do with it: names with `music` or `ambience` loop a track, `stop_music` and `stop_ambience` stop them, `shake`
shakes the screen, and anything else plays a sound. Attach the sound to a cue in Review; every cue with the same name and
value then plays it.

## 8. A worked example

A short Fountain script, `gatehouse.fountain`, using most of the markers:

```fountain
Title: The Gatehouse

@item gate_key "Gate Key" consumable
@var trust = 0

@passage yard The Yard
@cue music dusk

Rain hammers the cobbles. A GUARD blocks the gate.

GUARD
Nobody passes without a key.

* [Ask about the key] -> stables
+ {has gate_key and trust >= 1} [Unlock the gate] -> gate @take gate_key
+ [Walk away] -> END

@passage stables The Stables

A stable hand, ROSA, is brushing a horse.

ROSA
The key? Help me with the wolves first.

@exit wolf_fight The player fights the wolves in the paddock.

ROSA
You did it. Here.

@give gate_key
@add trust 1
-> yard

@passage gate The Gate
@cutscene

The gate groans open.

GUARD
Go on, then.

ROSA
Good luck out there.

@end
```

Converting it (on the Import page, or `npm run cli -- convert gatehouse.fountain --out gatehouse.ink`) gives this Ink, word
for word:

```ink
// The Gatehouse
// Generated by Pen to Ink 0.5.0 from ISR schema 1.0 (structured conversion).
// Edit the source document or the Pen to Ink project, not this file — it is regenerated.
# title: The Gatehouse

// Inventory: one Boolean per item (the host game may mirror these; see NarrativeController).
VAR has_gate_key = false // Gate Key (consumable)
VAR trust = 0

-> yard

=== yard ===
// The Yard (source line 6)
# music:dusk
Rain hammers the cobbles. A GUARD blocks the gate.
- (line_guard_nobody_passes_without_a_key) GUARD: Nobody passes without a key. #speaker:guard
* [Ask about the key]
    -> stables
+ {(has_gate_key && (trust >= 1))} [Unlock the gate]
    ~ has_gate_key = false
    -> gate
+ [Walk away]
    -> END

=== stables ===
// The Stables (source line 18)
A stable hand, ROSA, is brushing a horse.
- (line_rosa_the_key_help_me_with_the_wolves_fir) ROSA: The key? Help me with the wolves first. #speaker:rosa
+ [Back to the game: wolf_fight] // The player fights the wolves in the paddock.
-
- (line_rosa_you_did_it_here) ROSA: You did it. Here. #speaker:rosa
~ has_gate_key = true
~ trust += 1
-> yard

=== gate ===
// The Gate (source line 34)
// Players don’t see this: The gate groans open.
- (line_guard_go_on_then) GUARD: Go on, then. #speaker:guard #cutscene
- (line_rosa_good_luck_out_there) ROSA: Good luck out there. #speaker:rosa #cutscene
-> END

// Where a game can start the story at a line of dialogue: StartAt("passage.line_…") chooses one of these.
=== yard__line_guard_nobody_passes_without_a_key ===
-> yard.line_guard_nobody_passes_without_a_key
=== stables__line_rosa_the_key_help_me_with_the_wolves_fir ===
-> stables.line_rosa_the_key_help_me_with_the_wolves_fir
=== stables__line_rosa_you_did_it_here ===
-> stables.line_rosa_you_did_it_here
=== gate__line_guard_go_on_then ===
-> gate.line_guard_go_on_then
=== gate__line_rosa_good_luck_out_there ===
-> gate.line_rosa_good_luck_out_there
```

Reading it side by side with the script:

| In the script | In the Ink |
| --- | --- |
| `@item gate_key "Gate Key" consumable` | `VAR has_gate_key = false // Gate Key (consumable)` |
| `@var trust = 0` | `VAR trust = 0` |
| `@passage yard The Yard` | `=== yard ===` and a `// The Yard` comment |
| `@cue music dusk` | `# music:dusk` |
| `GUARD` / `Nobody passes…` | `- (line_guard_nobody_passes_without_a_key) GUARD: Nobody passes without a key. #speaker:guard`, a labelled line a game can start at (with an entry knot at the end of the file) |
| `* [Ask about the key] -> stables` | a once-only `*` choice |
| `+ {has gate_key and trust >= 1} […] @take gate_key` | a sticky `+` choice with a condition and `~ has_gate_key = false` |
| `@exit wolf_fight …` | `+ [Back to the game: wolf_fight] // …` and a gather `-` |
| `@give gate_key`, `@add trust 1` | `~ has_gate_key = true`, `~ trust += 1` |
| `-> yard` | `-> yard` |
| `@cutscene` | `#cutscene` on each line of dialogue; the narration becomes a comment |
| `@act act_one The Storm` | `// @act act_one The Storm` before the act's first knot (a bare `// @act` where the passages after are in no act) |
| `@end` | `-> END` |

The story map for this script is the diagram in [How passages, choices and exits connect](#how-passages-choices-and-exits-connect).
The same story as Markdown would use `## The Yard {#yard}` headings (or `@passage` lines) and `**GUARD:** Nobody passes…`
for dialogue; the markers are the same.

## 9. What the exports do with markers

| Marker | Playtest and web page | Twine (SugarCube) | Unity | Unreal |
| --- | --- | --- | --- | --- |
| Passages, choices, `-> target` | Pages and choice buttons | Passages and links | `NarrativeController` choices | `UNarrativeBridgeComponent` choices |
| `{condition}` | Choice hidden until true | `<<if>>` around the link | Choice offered only when true | Choice offered only when true; locked choices listed with what they need |
| Items | Inventory panel | `$has_<item>` set in `StoryInit` | `IInventoryAuthority` bridge | `INarrativeInventoryAuthority` |
| `@pause` | *Continue* button | `Name (continued)` passage and a Continue link | Continue button | Continue button |
| `@cutscene` | Lines one at a time, with Skip | Lines appear one after another (`<<timed>>`) | Story panel plays it by itself | Story panel plays it by itself |
| `@exit` | *Resume* button | A Continue link with a note (Twine has no game) | `ExitReached(name)`, `Resume()`, `ResumeAt()` | `Resume`, `ResumeAt` |
| `@cue` | Plays the attached sound | Not used | `NarrativeCuePlayer`, `TagFound` | Cue player |
| `@conversation`, `@opens`, `LEAVE` | A *Where to next?* page, locked ones shown | A world passage of links, `conversation:<id>` tags | `StartConversation`, `WorldReached`, Conversation Trigger | `StartConversation`, `OnWorldReached`, Conversation Trigger |
| `@learn` | Journal | `$has_<id>` like an item | `KnownClues` | `GetKnownClues` |
| `@act` | Not shown (the story plays the same) | An `act:<id>` tag on each passage | `StoryInfo.Acts`, `ActTitles`, `PassageActs`, `ActOf(passage)` | `NarrativeBridgeStoryInfo::Acts`, `ActTitles`, `PassageActs`, `ActOf` |

See [Engine exports](../README.md#engine-exports) in the README for the packages themselves, and
[Ink conventions](../README.md#ink-conventions) for the exact Ink each marker becomes.

## 10. Mistakes the app catches

Markers are checked on every conversion and after every edit, and anything wrong shows in the **Diagnostics** panel with
the line it came from:

- the same `@passage` id declared twice (must be fixed before exporting);
- a choice or `-> target` pointing at a passage that doesn't exist (must be fixed);
- a condition using an item or variable that was never declared (must be fixed: add `@item` or `@var`);
- an item a choice needs that nothing ever gives, so the choice can never be taken;
- passages no route reaches, and playthroughs that never reach an ending (the smoke test plays every route);
- items or variables declared but never used, and ones declared for you because an effect used them;
- more than one `-> target` in a passage (the last one wins);
- a cue with no sound attached (a note, not a problem).

A misspelt marker (say `@pasage`) isn't recognised, so it's kept as ordinary text and shows up in Review and Playtest where
you'll spot it.

## 11. Conversations: a story in chunks

Not every story is one line. In a game where the player walks around and talks to people, the story is a set of
**conversations**, each its own chunk, and what connects them is what the player finds on the way: an item, a value, a
fact someone let slip. One conversation opens the next, and they add up to something bigger.

```fountain
@item card "Member's Card"
@var heard = false

@conversation bartender The Bartender
BARTENDER
New face. Looking for work?

* [Ask about the back room] -> rumor
+ [Leave] -> LEAVE

@passage rumor
@set heard
BARTENDER
Members only. Talk to Vinnie.

@conversation vinnie Vinnie
@opens {heard}
VINNIE
Who told you about that?

+ [Ask for a card] -> card
+ [Leave] -> LEAVE

@passage card
@give card
VINNIE
Fine. Here.

@conversation back_room The Back Room
@opens {has card}
DEALER
Sit down.

@end
```

- `@conversation bartender The Bartender` starts a conversation and its first passage, both called `bartender`. The
  title is what the player picks it by. The `@passage`s after it are part of it, until the next `@conversation` (a bare
  `@conversation` ends it: the passages after it are in none).
- `@opens {…}` takes the same [conditions](#6-conditions) as a choice. Without it, a conversation is always open.
- `-> LEAVE` ends the conversation, back to the world (a choice can lead there too: `+ [Leave] -> LEAVE`). A passage
  that says nowhere to go goes on to the next passage of its conversation, and the last one goes back to the world.
- `-> END` and `@end` still end the whole story: that's the finale.

**The world.** Pen to Ink adds the place conversations are picked from. A story that begins with a conversation begins
there; a story can also begin in one line (an opening passage, then `-> LEAVE`) and open up. In Playtest, the playable
page, Twine and Ren'Py the world is a *Where to next?* page with one choice per open conversation (Playtest shows the
locked ones and what they need); when none is open, the story ends. In a game, the game is the world: the player
walks up to someone instead.

```mermaid
flowchart LR
    W(["The World"]) --> B["The Bartender"]
    W -. "heard" .-> V["Vinnie"]
    W -. "has card" .-> R["The Back Room"]
    B -->|"LEAVE"| W
    V -->|"LEAVE"| W
    R --> E(["END"])
```

In Ink each conversation is marked with a comment before its first knot, `// @conversation bartender The Bartender`, and
the world is a knot after `// @world`:

```ink
// @world
=== world ===
Where to next? #world
+ [The Bartender #id:world_bartender #conversation:bartender]
    -> bartender
+ {(heard == true)} [Vinnie #id:world_vinnie #conversation:vinnie]
    -> vinnie
+ {has_card} [The Back Room #id:world_back_room #conversation:back_room]
    -> back_room
```

### `@learn`: what the player finds out

What connects conversations is often not an object but a piece of information: a name, a rumour, a password.

```text
@learn back_room "The back room runs a card game, members only."
+ [Ask who to see] -> LEAVE @learn vinnie_name
```

`@learn` on a line of its own declares the clue (the words in quotes are what the player learned) and gives it at that
point; after a choice's target it's given when the choice is picked. `{knows back_room}` tests it, in a choice or an
`@opens`. A clue is an item underneath (`VAR has_back_room = false // … (clue)` in Ink), so everything an item does works
with it, but players see it in a **Journal** instead of an inventory: Playtest's side panel and the playable page's
*Journal* button list what the reader knows. Story settings → *Items and clues* marks any item as a clue.

### Stats, costs, lines under a condition, and `seen`

```text
@stat charm "Charm" = 10
@stat money "Money" = 20

@conversation bartender The Bartender
@if {seen bartender}
BARTENDER
Back again?
@else
BARTENDER
New face.
@endif

+ [Buy a drink] -> drink @cost money 5
+ {charm >= 30} [Ask for a card] -> card
```

- `@stat charm "Charm" = 10` declares a whole-number variable the player **sees**: the playable page shows *Charm 10 ·
  Money 20* under its running head and notes each change (*+10 Charm*, *−5 Money*) where it happens, Playtest lists the
  stats, and Unity and Unreal get them (`StoryInfo.StatVariables`/`StatLabels`, `Stats`, `GetStats`). Story settings →
  *Variables and stats* gives any whole-number variable a label.
- `@cost money 5` after a choice's target is short for `{money >= 5}` plus `@add money -5`: shown locked (*needs money at
  least 5*) until the player can pay.
- `@if {…}` … `@endif` shows the lines between only while the condition holds; `@else` switches to the lines shown
  otherwise. Any [condition](#6-conditions) works. In Ink it's a conditional block, `{(charm >= 30):` … `}`; Twine gets
  `<<if>>`, Ren'Py `if …:`. A game can't start the story at a line inside one.
- `seen bartender` is true once the player has been through that passage and left it, so inside the passage it's still
  false the first time: the greeting above says *New face.* the first time and *Back again?* after. It's played as a
  variable Pen to Ink adds, `VAR seen_bartender = false // seen: bartender`, set as the player leaves the passage, so
  every game engine and reader can check it like any other.

### The conversation map, and dead ends

**Graph → Conversations** shows the conversations as cards, in columns by when they can open: first the ones open from
the start, then the ones what those give opens, and so on. Arrows are labelled with what connects them (*heard*,
*Member's Card*, a clue's words), and a card says what it needs, what it gives and whether it ends the story. Click one
to open it in Review.

The same reckoning finds dead ends, in any order of play. It counts everything a conversation can give, whichever choice
gives it, so a warning is never a false alarm:

- `CONVERSATION_NEVER_OPENS`: *“The Back Room” can never open: it needs Member's Card, which only this conversation
  itself gives.* (or which nothing gives, or which only another conversation that never opens gives). Those cards stand
  apart under *Never opens*, with dashed borders.
- `FINALE_NEVER_OPENS`: *No order of conversations reaches an ending: “The Back Room” ends the story but never opens.*

In Review, **Passage settings → 💬 Conversation** puts a passage in a conversation or starts a new one there, and the
passage a conversation starts with sets its title and when it's open. *Back to the world* is offered wherever a choice or
a passage says where it goes. Diagnostics warns when nothing leads back to the world, or a conversation has no passage
to start with.

