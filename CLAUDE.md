# About this game

This is a 3D game made with Spritez. How scenes and scripts work: @.spritez/GUIDE.md

The person making it is new to game development. Explain what you did in plain words, keep scripts
short with a comment where something is not obvious, and prefer settings (`static props`) for numbers
they may want to tune.

## Notes about the game

**The idea.** A Kakuro game that looks like a temple gate. First came the tutorial: it teaches the strategies that lead from easy
to medium puzzles. The game around it is still open. The person making it will decide that, so ask before inventing it.

**The rules of Kakuro.** The digits of a run add up to its clue, and no digit comes twice in a run. A proper puzzle has exactly
one solution.

### What there is

The scene `main` starts `scripts/tutorial.js`: a start page with 14 lessons, practice, new puzzles in six levels with a coach that
explains the next step, and a cheat sheet. Its settings are in the inspector of the object "Tutorial".

- `scripts/kakuro/` is the thinking, without any pictures. The later game can use it as it is.
  `sums` (which digits make which total), `puzzle`, `strategies` with `areas` and `whatif`, `solver` (applies them), `generator`,
  `levels`, `maker` (makes puzzles in the background), `coach` (what is the next step?), `words` (explains a step in plain words).
- `scripts/tutorial/` is what you see. `lessons` has all texts and small boards, `style` all colours, `pictures` the bars and lists.
  There is one `...-screen` file for every screen. `board` draws a Kakuro, and `do-puzzle` makes it playable (digits, notes, undo, coach).
- `scenes/starter.scene.json` is the scene every new Spritez game begins with. Nothing uses it.
- The game saves `progress` (lessons, exercises, chosen level) and `puzzle` (the one that is not finished).

### A new puzzle in another script

```js
import { Script } from 'spritez';
import { LEVELS } from './kakuro/levels.js';
import { Maker, puzzleOf } from './kakuro/maker.js';

export default class MyGame extends Script {
  start() {
    this.maker = new Maker();
    this.maker.get(...puzzleOf(LEVELS[2], 8), (puzzle) => {   // LEVELS[2] is medium, and 8 means 8 by 8
      console.log(puzzle.toRows());                           // the solution. puzzle.runs has the clues
    });
  }
  update() { this.maker.work(); }   // makes it in small pieces, so that the game does not stutter
}
```

How to put it on the screen and let somebody play it: see `open()` in `scripts/tutorial/puzzle-screen.js`.

### Levels

A level is not about size. It says which strategies are enough (`allow`), and a group of them without which you get stuck (`need`).

| Level | What it adds |
| --- | --- |
| Easy | fixed sums, crossings, the last cell of a run |
| Bridge | slack, partners, certain digits |
| Medium | area sums, pairs, reserved cells |
| Tough | the list of all ways |
| Hard | testing a digit: can the other cells make the rest? |
| Expert | bigger area sums |

These levels are our own. They were not compared with the levels in any book.

### Decisions

- The strategy to teach first after the basics is **slack**: how far a clue is from the smallest or the largest total. Highest
  digit = cells + slack. Certain are 1 up to cells − slack. Near the largest total it is the same, counted down from the 9.
- Nobody ever has to guess. The generator only keeps a puzzle that the solver finishes with proven steps, and that also means it
  has only one solution. The coach only says what follows from what is on the board.
- The coach never uses a strategy that the level or the lesson does not have yet.
- The numbers in the lessons were measured with puzzles of this game (`measure.mjs`). Measure again after changing the
  strategies, the generator or the levels.
- Texts are in plain words with short sentences. "Run", "clue", "note", "way" and "slack" always mean the same thing.
- In `style.js`, do not name a class `top` or `left` and do not use `<section>`: Spritez has its own styles for them. Rules for
  buttons need `#ui` in front. Every `px` grows with the window by itself.

### Testing

After a change: `node .claude/workshop/all.mjs`. It plays the whole tutorial in Chrome, with mistakes, and takes about half a minute.
`.claude/workshop/README.md` lists the other tools. They are not part of the exported game.
