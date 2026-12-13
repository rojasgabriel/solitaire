'use strict';

// Self-checks. Open index.html#test: the page title becomes PASS or FAIL.
// index.html#drag drags cards with synthetic pointer events (a legal move, an illegal one, then a click).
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

	if(location.hash == "#drag") {
		localStorage.removeItem("solitaire-game");
		var okd=[], ev=function(type,el,x,y){var e=new PointerEvent(type,{bubbles:true,clientX:x,clientY:y,button:0,pointerId:1,isPrimary:true});el.dispatchEvent(e)};
		var clickEl=function(el){el.dispatchEvent(new MouseEvent("click",{bubbles:true}))};
		var drag=function(cardObj,holder){var el=id(cardObj.id),x0=cardObj.left+5,y0=cardObj.top+5,c=Sltr.coords[holder];
		  var tx=c.left+Sltr.width/2, ty=(Sltr.data[holder].length?Sltr.data[holder].lastKey().top:c.top)+Sltr.height/2+Sltr.marginTop;
		  ev("pointerdown",el,x0,y0); ev("pointermove",el,x0+20,y0+20); ev("pointermove",el,x0+(tx-cardObj.left-Sltr.width/2),y0+(ty-cardObj.top-Sltr.height/2)); ev("pointerup",el,x0+(tx-cardObj.left-Sltr.width/2),y0+(ty-cardObj.top-Sltr.height/2)); clickEl(el);};
		// 1. a legal move by drag
		var n, tries=0; do { Game.new(); n=Solver.next(); tries++; } while(!(n&&n.from&&n.from.holder>=HOLDERS.PILE_ONE&&n.to.holder>=HOLDERS.PILE_ONE) && tries<200);
		var mover=Sltr.data[n.from.holder][n.from.index], h0=Sltr.hisIndex;
		drag(mover, n.to.holder);
		okd.push(mover.holder===n.to.holder, Sltr.hisIndex===h0+1, document.getElementsByClassName("selected").length===0);
		// 2. an illegal drop slides back: a top card onto a column where it doesn't fit
		var src, dst, i, j; for(i=HOLDERS.PILE_ONE;i<=HOLDERS.PILE_SEVEN&&!dst;i++){var tc=Sltr.data[i].lastKey(); if(!tc) continue; for(j=HOLDERS.PILE_ONE;j<=HOLDERS.PILE_SEVEN;j++){ if(j===i) continue; var to=newInstance(Sltr.data[j].lastKey())||{holder:j}; var fr=newInstance(tc); if(!Game.validateMove(fr,to,Game.getMoveType(fr,to))){src=tc;dst=j;break;} }}
		var h1=Sltr.hisIndex, l0=src.left, t0=src.top; drag(src,dst);
		okd.push(src.holder!==dst, Sltr.hisIndex===h1, Math.abs(parseFloat(id(src.id).style.left)-l0)<0.01, Math.abs(parseFloat(id(src.id).style.top)-t0)<0.01);
		// 3. a plain click still selects
		clickEl(id(src.id)); okd.push(document.getElementsByClassName("selected").length===1);
		document.title="DRAG "+(okd.every(Boolean)?"PASS":"FAIL "+okd.map(Number).join(""));
	}
})();
