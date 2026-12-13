'use strict';

// Self-checks. Open index.html#test: the page title becomes PASS or FAIL.
// index.html#sim plays 100 games by following the hints and reports what happened.
(function() {
	var C = function(r, s, up) { return {r: r, s: s, up: up !== false}; };
	var D = SUITS.diamonds, Cl = SUITS.clubs, H = SUITS.hearts, S = SUITS.spades;
	var st = function(tab, extra) { return Object.assign({tab: tab, found: [[], [], [], []], waste: [], stock: [], draw: 1}, extra); };
	var ok = [], n;

	if(location.hash == "#test") {
		ok.push(Solver.next(st([[C(13, S)]], {stock: [C(5, S, false)]})) === null);                  // lone king: stuck
		ok.push(Solver.next(st([[C(13, S)]], {stock: [C(1, S, false)]})).draw === true);             // ace in the deck
		n = Solver.next(st([[C(13, S)]], {waste: [C(1, D)]}));                                       // ace on the waste
		ok.push(n.from.holder == HOLDERS.THREE_CARDS && n.to.holder == HOLDERS.ACE_ONE);
		ok.push(Solver.next(st([[C(6, S), C(5, H), C(4, S)], [C(5, D)]])) === null);                 // pointless shuffle only
		n = Solver.next(st([[C(6, S, false), C(5, H), C(4, S)], [C(6, Cl)]]));                       // moving 5♥ turns 6♠ over
		ok.push(n.from.holder == HOLDERS.PILE_ONE && n.from.index == 1 && n.to.holder == HOLDERS.PILE_TWO);
		n = Solver.next(st([[C(9, S, false), C(5, Cl)], [C(7, S)]],                                  // only way: 6♥ back down
			{found: [[1, 2, 3, 4, 5, 6].map(function(r) { return C(r, H); }), [], [], []]}));
		ok.push(n.from.holder == HOLDERS.ACE_ONE && n.to.holder == HOLDERS.PILE_TWO);
		ok.push(Solver.next(st([[C(9, S, false), C(5, Cl)], [C(7, H)]],
			{found: [[1, 2, 3, 4, 5, 6].map(function(r) { return C(r, H); }), [], [], []]})) === null);
		var x = function() { return [C(7, Cl, false), C(9, Cl, false)]; };                          // draw 3: ace 3rd from top is reachable,
		ok.push(Solver.next(st([[C(13, S)]], {draw: 3, stock: [C(1, D, false)].concat(x())})).draw === true);
		ok.push(Solver.next(st([[C(13, S)]], {draw: 3, stock: x().concat([C(1, D, false)])})) === null);  // ...on top, it never shows
		document.title = ok.every(Boolean) ? "PASS" : "FAIL " + ok.map(Number).join("");
	}

	if(location.hash == "#sim") {
		var won = 0, stuck = 0, capped = 0, bad = 0, worst = 0, g, step, t0, next, from, to, type;
		for(g = 0; g < 100; g++) {
			Sltr.drawCount = userSettings.drawCount = g % 2 ? 3 : 1;
			Game.new();
			for(step = 0; step < 3000; step++) {
				if(Sltr.data.slice(HOLDERS.ACE_ONE, HOLDERS.ACE_FOUR + 1).every(function(p) { return p.length == 13; })) { won++; break; }
				t0 = performance.now(); next = Solver.next(); worst = Math.max(worst, performance.now() - t0);
				if(!next) { stuck++; break; }
				if(next.unknown) { capped++; break; }
				if(next.draw) { Game.deckClick(OVERRIDE | RECORD); continue; }
				from = newInstance(Sltr.data[next.from.holder][next.from.index]);
				to   = newInstance(Sltr.data[next.to.holder].lastKey()) || {holder: next.to.holder};
				type = Game.getMoveType(from, to);
				if(!Game.makeMove(from, to, Game.validateMove(from, to, type), OVERRIDE | RECORD)) { bad++; break; }
			}
			if(step == 3000) capped++;
		}
		document.title = "won " + won + " stuck " + stuck + " capped " + capped + " illegal " + bad + " slowest check " + worst.toFixed(1) + "ms";
	}
})();
