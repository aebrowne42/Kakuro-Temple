# Workshop

Tools for testing and measuring. They are not part of the game: Spritez leaves this folder out of exports. They need Node, Chrome and Spritez in `C:/spritez`.
Pictures go to the temp folder `kakuro-temple`.

| Command | What it does |
| --- | --- |
| `node all.mjs` | Runs all tests below at the same time, in about half a minute |
| `node smoke.mjs` | Does the game start at all? |
| `node test-logic.mjs [seconds]` | Sums, solver, strategies, generator, coach and exercises, checked against plain arithmetic and by trying everything |
| `node test-lessons.mjs` | Every page of the lessons: boards, marks, answers, and the calculations in the texts |
| `node test-play-lessons.mjs`, `test-play-practice.mjs`, `test-play-puzzles.mjs` | Play the real game in Chrome with mouse and keyboard, also with mistakes |
| `node test-export.mjs` | Packs the game into one file (`pack.mjs`) and opens that |
| `node look.mjs 990 605 "name=code" ...` | Pictures of any screen. The code runs in the game, `K` is the main script: `"a=K.lesson('slack')"` |
| `node all-pages.mjs` | Pictures of every lesson page, nine on a sheet |
| `node hints.mjs` | Pictures of the coach explaining each strategy |
| `node read-hints.mjs [lesson] [number]` | Explanations from the exercises of a lesson as plain text, for proofreading |
| `node measure.mjs levels` | How far do you get with which strategies? The numbers for the picture in the lesson Slack |
| `node measure.mjs where` | Where is the next step? The numbers for the lessons The list and Where to look. Uses `pool.json`, made by `make-pool.mjs` |
| `node speed.mjs`, `node real-time.mjs medium hard` | How long does it take to make a puzzle: the generator alone, and in the game |

`hands.mjs`, `play.mjs`, `serve.mjs`, `lab.mjs` and `brute.mjs` are helpers for these. `SEED=5 node ...` gives other random puzzles.
