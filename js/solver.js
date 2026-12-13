'use strict';

/*
  Solver.next() answers "what should I do next?" for both the Hint button and the
  "No more moves" message. It returns the first step towards progress, or null if
  the game can no longer go anywhere.

  Progress means one of three things: playing a card from the deck, turning a
  face-down card over, or finishing the game. None of them can be undone. The search
  tries every arrangement reachable by moving face-up cards between the columns and
  the top piles, in both directions. It never looks at face-down cards, so a null
  answer is exact: no sequence of moves can get the game going again.

  Speed-up borrowed from Klondike solvers: a card is "safe" to send up when every
  card that could be stacked on it can go up too. Safe cards always go up and are
  never brought back down, which keeps the search to a few hundred arrangements.
*/

var Solver = {};

Solver.last = function(p) { return p[p.length - 1]; };
Solver.red  = function(c) { return c.s === SUITS.diamonds || c.s === SUITS.hearts; };

Solver.fitsFound = function(c, p) {
	var t = Solver.last(p);
	return t ? t.s === c.s && t.r === c.r - 1 : c.r === 1;
};

Solver.fitsTab = function(c, p) {
	var t = Solver.last(p);
	return t ? t.up && Solver.red(t) !== Solver.red(c) && t.r === c.r + 1 : c.r === 13;
};

Solver.safe = function(c, f) {
	var at = function(s) { return f.reduce(function(n, p) { return p.length && p[0].s === s ? p.length : n; }, 0); };
	var opp  = Solver.red(c) ? [SUITS.clubs, SUITS.spades] : [SUITS.diamonds, SUITS.hearts];
	var twin = [SUITS.hearts, SUITS.spades, SUITS.diamonds, SUITS.clubs][c.s];
	return c.r <= 2 || Math.min(at(opp[0]), at(opp[1])) >= c.r - 1 && at(twin) >= c.r - 3;
};

// The live game as plain data: {s: suit, r: rank 1-13, up: face up?}
Solver.snapshot = function() {
	var card = function(o) { return {s: o.suit, r: o.rank + 1, up: !o.hidden}; };
	var get  = function(a, b) { return Sltr.data.slice(a, b + 1).map(function(p) { return p.map(card); }); };
	return {
		tab:   get(HOLDERS.PILE_ONE, HOLDERS.PILE_SEVEN),
		found: get(HOLDERS.ACE_ONE, HOLDERS.ACE_FOUR),
		waste: Sltr.data[HOLDERS.THREE_CARDS].map(card),
		stock: Sltr.data[HOLDERS.STACK].map(card),
		draw:  Sltr.drawCount
	};
};

// Deck cards that can reach the top of the waste without playing any deck card: the
// current top, every draw-th card left in this pass, and every draw-th card of later passes.
Solver.deckCards = function(st) {
	var n = st.draw, pass = st.stock.slice().reverse(), all = st.waste.concat(pass);
	var tops = function(a) { return a.filter(function(c, i) { return (i + 1) % n === 0 || i === a.length - 1; }); };
	return (st.waste.length ? [Solver.last(st.waste)] : []).concat(tops(pass), tops(all));
};

// Returns {from: {holder, index}, to: {holder}}, {draw: true}, {unknown: true} or null (stuck).
Solver.next = function(st) {
	var L = Solver.last, P = HOLDERS.PILE_ONE, A = HOLDERS.ACE_ONE, W = HOLDERS.THREE_CARDS;
	var deck, top, queue, seen, head, i, j, n;
	var mv  = function(fh, fi, th) { return {from: {holder: fh, index: fi}, to: {holder: th}}; };
	var put = function(a, k, v) { return a.map(function(x, m) { return m === k ? v : x; }); };
	var id  = function(c) { return c ? c.s * 13 + c.r : 0; };
	var key = function(t, f) {   // piles in any order are the same position
		return t.map(function(p) { return p.map(function(c) { return c.up ? id(c) : "x"; }).join(); }).sort().join("|") +
			"/" + f.map(function(p) { return id(Solver.last(p)); }).sort();
	};

	st   = st || Solver.snapshot();
	deck = Solver.deckCards(st);
	top  = L(st.waste);

	// The waste card can be played right now.
	if(top) {
		for(j = 0; j < 4; j++) if(Solver.fitsFound(top, st.found[j])) return mv(W, st.waste.length - 1, A + j);
		for(i = 0; i < st.tab.length; i++) if(Solver.fitsTab(top, st.tab[i])) return mv(W, st.waste.length - 1, P + i);
	}

	queue = [[st.tab, st.found, null]];
	seen  = new Set();
	for(head = 0; head < queue.length; head++) {
		var t = queue[head][0], f = queue[head][1], first = queue[head][2], again, k;

		// Send safe cards up.
		do {
			again = false;
			for(i = 0; i < t.length; i++) {
				var c = L(t[i]);
				if(!c) continue;
				j = f.findIndex(function(p) { return Solver.fitsFound(c, p); });
				if(j < 0 || !Solver.safe(c, f)) continue;
				first = first || mv(P + i, t[i].length - 1, A + j);
				if(t[i].length > 1 && !t[i][t[i].length - 2].up) return first;
				t = put(t, i, t[i].slice(0, -1));
				f = put(f, j, f[j].concat([c]));
				again = true;
			}
		} while(again);

		k = key(t, f);
		if(k !== queue[head][3] && seen.has(k)) continue;
		if(seen.add(k).size > 50000) return {unknown: true};   // ponytail: never reached in testing; stay quiet rather than guess

		if(f.every(function(p) { return p.length === 13; })) return first || {unknown: true};

		var next = [];
		for(i = 0; i < t.length; i++) {
			var p = t[i];
			for(n = 0; n < p.length; n++) {
				if(!p[n].up) continue;
				var flips = n > 0 && !p[n - 1].up, run = p.slice(n);
				for(j = 0; j < t.length; j++) {
					if(j === i || !Solver.fitsTab(p[n], t[j])) continue;
					if(flips) return first || mv(P + i, n, P + j);
					next.push([put(put(t, i, p.slice(0, n)), j, t[j].concat(run)), f, first || mv(P + i, n, P + j)]);
				}
				if(n === p.length - 1) for(j = 0; j < 4; j++) {
					if(!Solver.fitsFound(p[n], f[j])) continue;
					if(flips) return first || mv(P + i, n, A + j);
					next.push([put(t, i, p.slice(0, n)), put(f, j, f[j].concat([p[n]])), first || mv(P + i, n, A + j)]);
				}
			}
		}

		// A deck card fits somewhere: draw until it shows (or play it, if it's on top).
		for(i = 0; i < deck.length; i++) {
			if(f.some(function(p) { return Solver.fitsFound(deck[i], p); }) ||
			   t.some(function(p) { return Solver.fitsTab(deck[i], p); })) return first || {draw: true};
		}

		for(j = 0; j < 4; j++) {
			var fc = L(f[j]);
			if(!fc || Solver.safe(fc, f)) continue;
			for(i = 0; i < t.length; i++) if(Solver.fitsTab(fc, t[i]))
				next.push([put(t, i, t[i].concat([fc])), put(f, j, f[j].slice(0, -1)), first || mv(A + j, f[j].length - 1, P + i)]);
		}
		next.forEach(function(q) { var qk = key(q[0], q[1]); if(!seen.has(qk)) { seen.add(qk); q.push(qk); queue.push(q); } });
	}
	return null;
};
