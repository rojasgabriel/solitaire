# solitaire
Solitaire (Klondike) card game, written in JavaScript. Forked from [louniss/solitaire](https://github.com/louniss/solitaire).

Open `index.html` in a browser; there is nothing to build or install.

### Features

* Draw 1 or 3 cards (Settings)
* Drag and drop (mouse, trackpad or touch), or click a card and then where it goes; double-click or right-click sends it to the top piles
* Undo and redo (Ctrl+Z, Ctrl+Y)
* **Hint** (H): shows the next move that gets the game somewhere
* **No more moves**: tells you as soon as the game can't be won from where you are
* Win message and sound
* Your game is saved as you play and picks up where you left off
* Statistics: games played and won
* A CPU player that plays the same moves Hint suggests
* Fits the window, and re-fits when it's resized

### Added in this fork

The original left Hint, Save, Statistics, Help, About and the sound button unfinished, and had no win check.
This fork finishes them, adds drag and drop, and adds `js/solver.js`, which drives both Hint and the no-moves message. It searches
every arrangement reachable by moving face-up cards (including taking cards back down from the top piles) and
reports the first step towards progress: playing a deck card, turning a card over, or winning. If there is none,
the game is over. It never peeks at face-down cards. Also fixed: the shuffle wasn't uniform, the rightmost column
could be cut off, and settings used `eval`.

### Tests

* `index.html#test`: solver checks; the page title says PASS or FAIL
* `index.html#drag`: drags cards with synthetic pointer events (a legal move, an illegal one that slides back, then a click)
* `index.html#sim`: plays 100 games by following the hints and reports wins, stuck games and the slowest check
