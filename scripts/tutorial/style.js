// How everything looks. The colours are at the top: change them there, and they change everywhere.
// It is a temple gate: dark roof tiles, a red lacquered beam with golden rafter ends, and white plaster.

// In a big window everything grows: --u is the size of one "px" below.
const GROW = `.kakuro { --u: 1px; }
@media (min-width: 1360px) and (min-height: 760px) { .kakuro { --u: 1.18px; } }
@media (min-width: 1700px) and (min-height: 900px) { .kakuro { --u: 1.38px; } }
@media (min-width: 2400px) and (min-height: 1250px) { .kakuro { --u: 1.8px; } }`;

const LOOK = `
.kakuro {
  --roof: #1f2f2b; --roof-light: #35504a; --lacquer: #c23c1c; --lacquer-dark: #8c2a12; --gold: #f3b83a; --gold-light: #fbe09a;
  --plaster: #e6ebe5; --paper: #fcfdfb; --ink: #1b2724; --dim: #596963; --line: #c9d4cd; --leaf: #2f7560; --leaf-light: #cbe4d8;
  --across: #b73716; --across-light: #f8d9cb; --down: #1b5a93; --down-light: #cfe2f3; --bad: #8f1238;
  position: absolute; inset: 0; display: flex; flex-direction: column; background: var(--plaster); color: var(--ink);
  font: 500 16px/1.5 ZenKaku, "Segoe UI", system-ui, sans-serif; text-shadow: none; white-space: normal; pointer-events: auto; user-select: none; overflow: hidden;
}
.kakuro * { box-sizing: border-box; }
.kakuro b, .kakuro strong { font-family: ZenKakuBold, "Segoe UI", sans-serif; font-weight: 700; }
.kakuro p { margin: 0 0 .7em; }
.kakuro p:last-child { margin-bottom: 0; }
.kakuro h1, .kakuro h2 { font-family: Potta, ZenKakuBold, sans-serif; font-weight: 400; margin: 0; line-height: 1.15; }
.kakuro b.across { color: var(--across); }
.kakuro b.down { color: var(--down); }

#ui .kakuro button { all: unset; box-sizing: border-box; cursor: pointer; font: inherit; color: inherit; }
#ui .kakuro button.btn { display: inline-flex; align-items: center; justify-content: center; gap: .45em; min-height: 40px; padding: 0 16px; border-radius: 6px; background: var(--paper); border: 1px solid var(--line); font-family: ZenKakuBold; font-size: 15px; line-height: 1.1; text-align: center; transition: background .12s, border-color .12s, transform .08s; }
#ui .kakuro button.btn:hover { background: #fff; border-color: var(--roof-light); }
#ui .kakuro button.btn:active { transform: translateY(1px); }
#ui .kakuro button.btn.main { background: var(--lacquer); border-color: var(--lacquer-dark); color: #fff; }
#ui .kakuro button.btn.main:hover { background: #d34523; }
#ui .kakuro button.btn.on { background: var(--roof); border-color: var(--roof); color: #fff; }
#ui .kakuro button:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
#ui .kakuro button[disabled] { opacity: .4; pointer-events: none; }

/* ---- The gate at the top ---- (names such as "top", "left" and the element <section> belong to Spritez, so they are not used here) */
.kakuro header { flex: none; position: relative; z-index: 2; display: flex; align-items: center; gap: 14px; height: 48px; padding: 0 14px 0 16px; background: var(--roof); color: #e9efe9; }
#ui .kakuro header .brand { font-family: Potta; font-size: 19px; color: var(--gold-light); white-space: nowrap; }
#ui .kakuro header .brand:hover { color: #fff; }
.kakuro header .where { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: .85; }
#ui .kakuro header .link { padding: 6px 12px; border-radius: 6px; font-family: ZenKakuBold; font-size: 14px; white-space: nowrap; }
#ui .kakuro header .link:hover { background: var(--roof-light); }
.kakuro .beam { flex: none; height: 9px; background: repeating-linear-gradient(90deg, #0000 0 11px, var(--gold) 11px 17px, #0000 17px 28px) 0 1px / 100% 5px no-repeat, linear-gradient(var(--lacquer), var(--lacquer) 7px, var(--lacquer-dark) 7px); z-index: 2; }

/* ---- Board on the left, words on the right ---- */
.kakuro main { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) clamp(330px, 37%, 470px); }
.kakuro .stage { position: relative; min-width: 0; min-height: 0; }
.kakuro .stage > div { position: absolute; inset: 14px; display: grid; place-items: center; }
.kakuro .side { display: flex; flex-direction: column; gap: 12px; min-height: 0; padding: 16px 18px 14px; background: var(--paper); border-left: 1px solid var(--line); }
.kakuro .side .name { flex: none; }
.kakuro .side h2 { font-size: 23px; }
.kakuro .side .sub { color: var(--dim); font-size: 14px; }
.kakuro .side .read { flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; padding-right: 4px; }
.kakuro .side .low { flex: none; display: grid; gap: 10px; }
.kakuro .sums { margin: .25em 0 .5em; }
.kakuro .read:has(.say:not(:empty)) .intro { display: none; }
.kakuro .keys { color: var(--dim); font-size: 14px; }
.kakuro .rule { margin: .2em 0 .8em; padding: 8px 12px; border-left: 5px solid var(--gold); background: #fdf3d7; font-family: ZenKakuBold; line-height: 1.35; }
.kakuro .big-rule { font-size: 1.35em; }
.kakuro .say { margin-top: 12px; padding: 10px 13px; border-radius: 6px; background: var(--plaster); }
.kakuro .say:empty { display: none; }
.kakuro .say.yes { background: var(--leaf-light); }
.kakuro .say.no { background: #f6dbe2; }
.kakuro .say.tip { background: #fdf3d7; }
.kakuro .say .acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.kakuro .dots { display: flex; gap: 5px; margin-top: 8px; }
.kakuro .dots i { width: 9px; height: 9px; border-radius: 2px; background: var(--line); }
.kakuro .dots i.was { background: var(--leaf); }
.kakuro .dots i.now { background: var(--lacquer); }
.kakuro .nav { display: flex; gap: 8px; }
#ui .kakuro .nav .btn { flex: 1; }
#ui .kakuro .nav .btn.main, #ui .kakuro .nav .btn.wide { flex: 2; }
.kakuro .pad { display: grid; grid-template-columns: repeat(9, 1fr); gap: 5px; }
#ui .kakuro .pad button { height: 40px; padding: 0; min-height: 0; font-size: 19px; }
.kakuro .tools { display: flex; gap: 6px; }
#ui .kakuro .tools button { flex: 1 1 auto; min-height: 34px; padding: 0 8px; font-size: 14px; white-space: nowrap; }
.kakuro .ways { list-style: none; margin: 8px 0; padding: 0; columns: 2; column-gap: 14px; }
.kakuro .ways li { break-inside: avoid; padding: 2px 0; font-family: ZenKakuBold; line-height: 1.3; }
.kakuro .ways:has(i) { columns: 1; }
.kakuro .ways li.out { color: var(--dim); text-decoration: line-through; text-decoration-color: var(--bad); }
.kakuro .ways li i { display: inline-block; margin-left: 10px; font: 500 14px ZenKaku; text-decoration: none; }
.kakuro .story { margin-bottom: .7em; }
.kakuro .tale { list-style: none; margin: 8px 0; padding: 0; display: grid; gap: 5px; }
.kakuro .tale li { display: grid; grid-template-columns: 22px 1fr; line-height: 1.4; }
.kakuro .tale li > b:first-child { font-family: ZenKakuBold; }
.kakuro .ways.pick { columns: 1; display: grid; gap: 5px; }
#ui .kakuro .ways.pick button { width: 100%; padding: 5px 11px; border: 1px solid var(--line); border-radius: 5px; background: var(--paper); }
#ui .kakuro .ways.pick button:hover { border-color: var(--roof-light); background: #fff; }
#ui .kakuro .ways.pick li.out button { border-color: #0000; background: none; cursor: default; text-decoration: line-through; text-decoration-color: var(--bad); }

/* ---- The board ---- */
.board { display: grid; grid-template-columns: repeat(var(--wide), var(--s)); grid-auto-rows: var(--s); gap: 1px; padding: 3px; border-radius: 4px; background: var(--roof); box-shadow: 0 10px 26px -12px #1f2f2b90; font-family: ZenKakuBold; touch-action: manipulation; }
.board .tile { position: relative; background: var(--roof); }
#ui .board .clue { position: absolute; inset: 0; color: #dfe8e2; font-size: calc(var(--s) * .33); line-height: 1; transition: background .15s; }
#ui .board .clue.across { clip-path: polygon(1px 0, 100% 0, 100% calc(100% - 1px)); background: #2b413c; }
#ui .board .clue.down { clip-path: polygon(0 1px, calc(100% - 1px) 100%, 0 100%); background: #2b413c; }
.board .clue span { position: absolute; }
.board .clue.across span { top: 11%; right: 9%; }
.board .clue.down span { bottom: 9%; left: 10%; }
#ui .board .clue:hover { background: var(--roof-light); }
#ui .board .clue.full { color: #7f938c; }
#ui .board .clue.near { background: #44635b; color: #fff; }
#ui .board .clue.across.lit { background: var(--across); color: #fff; }
#ui .board .clue.down.lit { background: var(--down); color: #fff; }
#ui .board .clue.wrong { background: var(--bad); color: #fff; }
.board .clue.wrong span::after { content: "!"; }
.board .cell { position: relative; background: var(--paper); cursor: pointer; }
.board .cell b { position: absolute; inset: 0; display: grid; place-items: center; font-size: calc(var(--s) * .6); line-height: 1; }
.board .cell span { position: absolute; inset: 6%; display: grid; grid-template: repeat(3, 1fr) / repeat(3, 1fr); font-size: calc(var(--s) * .25); line-height: 1; }
.board .cell i { display: grid; place-items: center; font-style: normal; visibility: hidden; border-radius: 3px; position: relative; }
.board .cell i[class] { visibility: hidden; }
.board .cell i.on, .board .cell i.good, .board .cell i.out, .board .cell i.struck { visibility: visible; }
.board .cell i.good { background: var(--leaf); color: #fff; }
.board .cell i.out, .board .cell i.struck { color: var(--bad); }
.board .cell i.out::after, .board .cell i.struck::after { content: ""; position: absolute; left: 8%; right: 8%; top: 50%; height: max(2px, calc(var(--s) * .035)); margin-top: -1px; background: currentColor; transform: rotate(-24deg); }
.board .cell i.struck { opacity: .45; }
.board .cell.faint span { color: #6d7d77; }
.board .cell.near { background: #eef3ea; }
.board .cell.on-across { background: var(--across-light); }
.board .cell.on-down { background: var(--down-light); }
.board .cell.on-across.on-down { background: linear-gradient(135deg, var(--down-light) 50%, var(--across-light) 50%); }
.board .cell.area.area { background: var(--leaf-light); }
.board .cell.gold.gold { background: var(--gold); }
.board .cell.ghost b { color: #7d8b86; }
.board .cell.twice b { color: var(--bad); text-decoration: underline; text-underline-offset: 3px; }
.board .cell.ghost::before { content: attr(data-n); position: absolute; left: 9%; top: 7%; font-size: calc(var(--s) * .24); font-weight: 700; line-height: 1; color: var(--ink); }
.board .cell.gold.ghost b { color: var(--ink); opacity: .55; }
.board .cell.bad.bad { background: #f0c3d0; box-shadow: inset 0 0 0 3px var(--bad); }
.board .cell.bad::after { content: "✕"; position: absolute; right: 7%; top: 5%; font-size: calc(var(--s) * .27); line-height: 1; color: var(--bad); }
.board .cell.chosen { box-shadow: inset 0 0 0 3px var(--lacquer); z-index: 1; }

/* ---- Pictures in the lessons ---- */
.kakuro .picture { width: min(100%, 560px); max-height: 100%; }
.kakuro .picture h3 { margin: 0 0 12px; font: 700 18px/1.3 ZenKakuBold; }
.kakuro .picture small { display: block; margin-top: 12px; color: var(--dim); font-size: 13.5px; }
.kakuro .bars { display: grid; grid-template-columns: max-content 1fr; gap: 9px 12px; align-items: center; }
.kakuro .bars u { display: flex; align-items: center; gap: 8px; height: 22px; text-decoration: none; font-family: ZenKakuBold; }
.kakuro .bars u::before { content: ""; width: calc((100% - 44px) * var(--v) / 100); height: 100%; border-radius: 0 4px 4px 0; background: var(--leaf); }
.kakuro .bars u.was::before { background: #8b9993; }
.kakuro .ten { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; }
.kakuro .ten i { aspect-ratio: 1; border-radius: 6px; background: var(--line); }
.kakuro .ten i.on { background: var(--gold); box-shadow: inset 0 0 0 5px #fff6; }
.kakuro .big { font-family: Potta; font-size: clamp(54px, 9vw, 96px); line-height: 1; color: var(--lacquer); }
.kakuro .steps { margin: 0; padding: 0; list-style: none; counter-reset: n; display: grid; gap: 8px; }
.kakuro .steps li { counter-increment: n; display: grid; grid-template-columns: 34px 1fr; gap: 0 12px; align-items: start; }
.kakuro .steps li::before { content: counter(n); grid-row: span 2; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 5px; background: var(--roof); color: var(--gold-light); font-family: ZenKakuBold; }
.kakuro .steps span { color: var(--dim); font-size: 15px; line-height: 1.35; }
.kakuro .lantern { display: grid; gap: 3px; container-type: inline-size; }
.kakuro .lantern div { display: flex; gap: 3px; justify-content: center; align-items: center; }
.kakuro .lantern em { width: 1.4em; font-style: normal; font-size: 13px; color: var(--dim); text-align: right; margin-right: 4px; }
.kakuro .lantern div::after { content: ""; width: 1.4em; margin-left: 4px; font-size: 13px; }
#ui .kakuro .lantern button, .kakuro .key i { display: grid; place-items: center; width: min(25px, calc((100cqw - 96px) / 21)); height: min(28px, calc((100cqw - 60px) / 21)); border-radius: 3px; font: 700 min(12.5px, 2.35cqw)/1 ZenKakuBold; background: #d6ded8; color: #66756f; }
#ui .kakuro .lantern .some { background: var(--gold-light); color: var(--ink); }
#ui .kakuro .lantern .one, .kakuro .key .one { background: var(--gold); color: var(--ink); }
#ui .kakuro .lantern button:hover, #ui .kakuro .lantern button.on { outline: 2px solid var(--lacquer); }
.kakuro .key { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-top: 14px; font-size: 14px; }
.kakuro .key span { display: flex; align-items: center; gap: 7px; }
.kakuro .key i { width: 16px; height: 16px; }
.kakuro .key .some { background: var(--gold-light); }

/* ---- The start ---- */
.kakuro .gate { flex: none; position: relative; height: clamp(74px, 15vh, 128px); background: var(--plaster); z-index: 2; }
.kakuro .gate svg { position: absolute; left: 0; top: 0; width: 100%; height: calc(100% - 13px); display: block; }
.kakuro .gate .beam { position: absolute; left: 0; right: 0; bottom: 0; height: 14px; background-size: 100% 8px, auto; background-position: 0 2px, 0 0; }
.kakuro .gate h1 { z-index: 3; position: absolute; left: 50%; bottom: -10px; transform: translateX(-50%); padding: 8px 30px 10px; border: 3px solid var(--gold); border-radius: 4px; background: var(--roof); color: var(--gold-light); font-size: clamp(25px, 4.6vh, 42px); white-space: nowrap; box-shadow: 0 6px 16px -6px #000a; }
.kakuro .home { flex: 1; min-height: 0; overflow: auto; display: grid; grid-template-columns: minmax(0, 1fr) clamp(270px, 28%, 350px); gap: 14px 26px; padding: 26px 24px 18px; scrollbar-width: thin; align-content: start; }
.kakuro .halls { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 16px; align-items: start; }
.kakuro .halls h2, .kakuro .choose h2 { font-size: 19px; }
.kakuro .halls .line, .kakuro .choose .line { color: var(--dim); font-size: 13.5px; line-height: 1.3; margin: 3px 0 9px; }
.kakuro .halls ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 5px; }
#ui .kakuro .lesson { display: grid; grid-template-columns: 26px 1fr; gap: 0 10px; align-items: center; width: 100%; padding: 6px 9px; border-radius: 6px; background: var(--paper); border: 1px solid #0000; }
#ui .kakuro .lesson:hover { border-color: var(--roof-light); }
#ui .kakuro .lesson.next { border: 2px solid var(--lacquer); padding: 5px 8px; }
.kakuro .lesson i { grid-row: span 2; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 4px; background: var(--line); color: #4b5b55; font: 700 14px ZenKakuBold; }
.kakuro .lesson.done i { background: var(--gold); color: var(--ink); }
.kakuro .lesson b { line-height: 1.2; font-size: 15.5px; }
.kakuro .lesson span { color: var(--dim); font-size: 13px; line-height: 1.25; }
.kakuro .choose { padding: 14px 16px 16px; border-radius: 8px; background: var(--paper); align-self: start; }
.kakuro .choose .row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 8px; }
#ui .kakuro .choose .row .btn { padding: 0 4px; min-height: 36px; }
.kakuro .choose .about { min-height: 3.1em; font-size: 14.5px; line-height: 1.4; }
#ui .kakuro .choose > .btn { width: 100%; margin-top: 8px; }
.kakuro .hint-line { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 20px; color: var(--dim); font-size: 14.5px; }
#ui .kakuro .inline { color: var(--lacquer); font-family: ZenKakuBold; border-bottom: 1px solid; }
#ui .kakuro .inline:hover { color: var(--ink); }

/* ---- The cheat sheet lies on top of everything ---- */
.kakuro .sheet { position: absolute; inset: 0; z-index: 5; display: grid; place-items: center; padding: 16px; background: #14201dc4; }
.kakuro .sheet > div { width: min(1060px, 100%); max-height: 100%; overflow: auto; padding: 18px 22px 20px; border-radius: 8px; background: var(--paper); scrollbar-width: thin; }
.kakuro .sheet .cols { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 10px 30px; margin-top: 12px; }
.kakuro .sheet h2 { font-size: 22px; }
.kakuro .sheet .head { display: flex; justify-content: space-between; align-items: center; }
.kakuro .sheet .picture { width: auto; }
.kakuro .sheet .steps { gap: 6px; }
.kakuro .sheet .answer { min-height: 4.6em; margin-top: 10px; font-size: 15px; }
.kakuro .wait { display: grid; justify-items: center; gap: 14px; font-family: ZenKakuBold; }
.kakuro .wait i { width: 54px; height: 54px; border-radius: 6px; background: var(--roof); animation: carve 1.1s ease-in-out infinite; }
@keyframes carve { 50% { transform: rotate(180deg) scale(.72); border-radius: 50%; background: var(--lacquer); } }

@media (max-width: 1080px) {
  .kakuro { font-size: 15px; }
  .kakuro .side { padding: 13px 15px 12px; gap: 9px; }
  .kakuro .side h2 { font-size: 21px; }
  #ui .kakuro .pad button { height: 36px; }
  .kakuro .home { padding: 22px 16px 14px; gap: 10px 18px; }
  .kakuro .halls { gap: 8px 12px; }
}
@media (max-width: 760px) {
  .kakuro main { grid-template-columns: 1fr; grid-template-rows: minmax(38%, 1fr) auto; }
  .kakuro .side { border-left: 0; border-top: 1px solid var(--line); max-height: 62vh; }
  .kakuro .home, .kakuro .halls, .kakuro .sheet .cols { grid-template-columns: 1fr; }
  .kakuro header .where, .kakuro .keys, #ui .kakuro header .link[data-do=home] { display: none; }
  .kakuro header .brand { flex: 1; }
}
`;

export const STYLE = GROW + LOOK.replace(/(@media[^{]*)|(-?[\d.]+)px/g, (all, media, n) => media ?? `calc(var(--u) * ${n})`);

/** The roof over the start page: a long ridge and eaves that curve up at both ends. */
export const ROOF = '<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path fill="#1f2f2b" d="M0 0H1000V74C960 92 900 97 800 97H200C100 97 40 92 0 74Z"/><path fill="#35504a" d="M0 74C40 92 100 97 200 97H800C900 97 960 92 1000 74V80C960 97 900 100 800 100H200C100 100 40 97 0 80Z"/></svg>';
