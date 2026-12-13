'use strict';

fillRanksSuits();
resize() // resizes the elements to fit (no scroll)

document.onkeydown     = keyboardShortcuts; // capture shortcuts
document.onclick 	   = click;				// detect cards clicks
buttons.init();								// user's buttons
userSettings.save();                        // shows the sound setting on its button
Game.load() || Game.new();                  // carry on where you left off
window.onresize = function() { clearTimeout(Sltr.resizeTimer); Sltr.resizeTimer = setTimeout(relayout, 100); };
stack.onclick = function() { Game.deckClick(OVERRIDE | RECORD)} ; // draw 3 or 1 card(s) from the stack