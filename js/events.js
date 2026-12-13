'use strict';

function preventDefault(event){
	event.preventDefault();
}

// the browser's own image dragging would get in the way of ours
function dragCardStart(event) {
	event.preventDefault();
}

/*
  Drag and drop, with pointer events so it works with a mouse, a trackpad and touch.
  Press on a face-up card (in a column it takes the cards on top of it along), move,
  and let go over the destination. The drop goes through the same rules as a click
  move; if it isn't allowed, the cards slide back.
*/
var Drag = null;

function dragDown(event) {
	var clicked = get(event), pile, start;
	if(!clicked || clicked.rank == undefined || event.button > 0 || Cpu.isPlaying) return;
	pile  = Sltr.data[clicked.holder];
	start = clicked.holder >= HOLDERS.PILE_ONE ? clicked.index : pile.length - 1;  // waste and top piles: top card only
	if(start != clicked.index) return;
	Drag = {from: clicked, cards: pile.slice(start), x: event.clientX, y: event.clientY, moving: false};
}

function dragMove(event) {
	var dx, dy;
	if(!Drag) return;
	dx = event.clientX - Drag.x;
	dy = event.clientY - Drag.y;
	if(!Drag.moving) {
		if(Math.abs(dx) + Math.abs(dy) < 5) return;   // a small wobble is still a click
		Drag.moving = true;
		clearClick();
		Drag.cards.forEach(function(cardObj, n) {
			var card = id(cardObj.id);
			card.classList.add("dragging");
			card.style.zIndex = 1000 + n;
		});
	}
	Drag.cards.forEach(function(cardObj) { setCardLeftTop(id(cardObj.id), cardObj.left + dx, cardObj.top + dy); });
}

function dragUp(event) {
	var drag = Drag, cx, cy, holder, to, flag, done = 0;
	Drag = null;
	if(!drag || !drag.moving) return;
	Sltr.justDragged = true;  // the click that follows the drop is not a click move
	setTimeout(function() { Sltr.justDragged = false; }, 0);

	// the destination is the column or top pile under the middle of the dragged card
	cx = drag.cards[0].left + event.clientX - drag.x + Sltr.width / 2;
	cy = drag.cards[0].top  + event.clientY - drag.y + Sltr.height / 2;
	holder = event.type == "pointercancel" ? null : dropHolder(cx, cy);

	drag.cards.forEach(function(cardObj) { id(cardObj.id).classList.remove("dragging"); });
	if(holder != null && holder != drag.from.holder) {
		to   = newInstance(Sltr.data[holder].lastKey()) || {holder: holder};
		flag = Game.validateMove(drag.from, to, Game.getMoveType(drag.from, to));
		if(flag) done = Game.makeMove(drag.from, to, flag, OVERRIDE | RECORD);
	}
	if(!done) drag.cards.forEach(function(cardObj) {   // not allowed: slide back
		var card = id(cardObj.id);
		setCardLeftTop(card, cardObj.left, cardObj.top);
		setTimeout(function() { card.style.zIndex = cardObj.index; }, 400);
	});
}

function dropHolder(x, y) {
	var holder, c, half = MARGIN / 2;
	for(holder = HOLDERS.ACE_ONE; holder <= HOLDERS.PILE_SEVEN; holder++) {
		c = Sltr.coords[holder];
		if(x < c.left - half || x > c.left + Sltr.width + half) continue;
		if(holder <= HOLDERS.ACE_FOUR ? (y >= c.top - half && y <= c.top + Sltr.height + half) : y >= c.top - half) return holder;
	}
	return null;
}

function click(event) {
	var functions = [firstClick, secondClick];

	if(Sltr.justDragged) { Sltr.justDragged = false; return clearClick(); }
	functions[Sltr.click^=1](event);
}

function firstClick(event) {
	var clicked = get(event);
	var elm;
	
	if(clicked == null || clicked.rank == undefined) return clearClick();
	
	Sltr.clickData.from = clicked;
	elm = id(Sltr.data[clicked.holder][clicked.index].id);
	
	elm.classList.add("selected");
}

function secondClick(event) {
	var clicked, from, to, moveType, flag;
	
	clicked  = get(event);
	if(clicked == null) return clearClick();
	
	Sltr.clickData.to = clicked;
	from     = Sltr.clickData.from;
	to       = clicked;
	moveType = Game.getMoveType(from, to);
	flag     = Game.validateMove(from, to, moveType);

	clearClick();
	
	if(flag != MFLAGS.INVALID) 
		return Game.makeMove(from, to, flag, OVERRIDE | RECORD);
	
	return 0;
}

function get(event) {
	var clicked, name, type, returnObj;
	
	returnObj = {};
	
	clicked = event.target;
	name = clicked.tagName;
	
	if(name == "IMG") clicked = event.target.parentElement;
	type = clicked.getAttribute("type");
	
	switch(type) {
		case "face":
			returnObj.holder = Number(clicked.getAttribute("holder") );
			returnObj.suit   = Number(clicked.getAttribute("suit") );
			returnObj.rank   = Number(clicked.getAttribute("rank") );
			returnObj.index  = Number(clicked.getAttribute("index") );
		break;
		
		case "back":
			return null;
		break;
		
		case "holder":
			returnObj.holder = Number(clicked.getAttribute("parent") );
		break;
		
		default:
			return null;
	}
	
	return returnObj;
}

function clearClick() {
	var selected = document.getElementsByClassName("selected");
	var index;
	
	for(index = 0; index < selected.length; index++)
		selected[index].classList.remove("selected");
	
	Sltr.click = 1;
	Sltr.clickData = {from : {}, to : {}};
}

function autoMoveCard(event) {
	var card, holder, cardIndex, move;
	
	event.preventDefault();
	clearClick();
	
	card = this;
	holder = Number(card.getAttribute("holder"));
	cardIndex = Number(card.getAttribute("index"));
	
	// first legal move for this card; the list puts moves to the top piles first
	Cpu.generateMoves();
	move = Cpu.allMoves.find(function(m) { return m.from.holder == holder && m.from.index == cardIndex; });
	Cpu.resetData();
	if(!move) return 0;
	return Game.makeMove(move.from, move.to, move.flag, OVERRIDE | RECORD);
}

function keyboardShortcuts(event) {
	var F2   = 113, 
		Z    = 90, 
		Y    = 89, 
		CTRL = event.ctrlKey, 
		H    = 72,
		ESC  = 27;
	
	switch(event.keyCode) {
		
		case F2:
			Game.new();
			event.preventDefault();
		break;
		
		case CTRL && Z:
			Game.undo();
			event.preventDefault();
		break;
		
		case CTRL && Y:
			Game.redo();
			event.preventDefault();
		break;
		
		case H:
			Game.hintMove();
			event.preventDefault();
		break;
	}
}