'use strict';

var Cpu = {};

Cpu.isPlaying  = 0;
Cpu.speed      = 500;
Cpu.playOrStop = [];
Cpu.text       = ["CPU Play", "Human Play"];
Cpu.interval   = null;

Cpu.allMoves    = [];

Cpu.resetData = function() {
	Cpu.allMoves    = [];
}

Cpu.generateMoves = function() {
	var move, from, to, fromIndex, toIndex;
	Cpu.resetData();
	move = {};
	
	for(from = HOLDERS.PILE_ONE; from <= HOLDERS.PILE_SEVEN; from++) {
		for(to = HOLDERS.ACE_ONE; to <= HOLDERS.ACE_FOUR; to++) {
			move = {};
			move.from = newInstance(Sltr.data[from].lastKey());
			
			move.to = newInstance(Sltr.data[to].lastKey());
			if(!move.to) {
				move.to = {holder: to};
			}
			
			move.flag = Game.validateMove(move.from, move.to, TYPES.PILE_TO_ACE);
			if(move.flag) {
				Cpu.allMoves.push(move);
			}
		}
	}
	
	for(from = HOLDERS.PILE_ONE; from <= HOLDERS.PILE_SEVEN; from++) {
		for(to = HOLDERS.PILE_ONE; to <= HOLDERS.PILE_SEVEN; to++) {
			if(from == to || Sltr.count[from] == 0) continue;
			move = {};
			
			for(fromIndex = 0; fromIndex < Sltr.count[from]; fromIndex++) {
				move.from = newInstance(Sltr.data[from][fromIndex]);
				if(move.from.type == 'face') break;
			}
			if(move.from.index == 0 && move.from.rank == RANKS.king) continue;
			
			move.to = newInstance(Sltr.data[to].lastKey());
			if(!move.to) {
				move.to = {holder: to};
			}
			
			move.flag = Game.validateMove(move.from, move.to, TYPES.PILE_TO_PILE);
			if(move.flag) {
				Cpu.allMoves.push(move);
			}
		}
	}
	
	for(to = HOLDERS.ACE_ONE; to <= HOLDERS.ACE_FOUR; to++) {
		move = {};
		if(Sltr.count[HOLDERS.THREE_CARDS] == 0) break;
		move.from = newInstance(Sltr.data[HOLDERS.THREE_CARDS].lastKey());
		
		move.to = newInstance(Sltr.data[to].lastKey());
			if(!move.to) {
				move.to = {holder: to};
			}
			move.flag = Game.validateMove(move.from, move.to, TYPES.THREE_TO_ACE);
			if(move.flag) {
				Cpu.allMoves.push(move);
			}
	}
	
	for(to = HOLDERS.PILE_ONE; to <= HOLDERS.PILE_SEVEN; to++) {
		move = {};
		if(Sltr.count[HOLDERS.THREE_CARDS] == 0) break;
		move.from = newInstance(Sltr.data[HOLDERS.THREE_CARDS].lastKey());
		if(move.from.rank == RANKS.ACE) continue;
		
		move.to = newInstance(Sltr.data[to].lastKey());
			if(!move.to) {
				move.to = {holder: to};
			}
			move.flag = Game.validateMove(move.from, move.to, TYPES.THREE_TO_PILE);
			if(move.flag) {
				Cpu.allMoves.push(move);
			}
	}
}

// The CPU plays the same move Hint would show. It stops on its own when the game is won or stuck.
Cpu.makeMove = function() {
	var next = Solver.next(), from, to;
	clearClick();
	if(!next || next.unknown) return Cpu.playOrStop[0]();
	if(next.draw) return Game.deckClick(OVERRIDE | RECORD);
	from = newInstance(Sltr.data[next.from.holder][next.from.index]);
	to   = newInstance(Sltr.data[next.to.holder].lastKey()) || {holder: next.to.holder};
	return Game.makeMove(from, to, Game.validateMove(from, to, Game.getMoveType(from, to)), OVERRIDE | RECORD);
}

Cpu.playOrStop[0] = function() {
	Cpu.isPlaying = 0;
	clearInterval(Cpu.interval);
	
	cpu_button.innerHTML = Cpu.text[Cpu.isPlaying];
};

Cpu.playOrStop[1] = function() {
	Cpu.isPlaying = 1;
	Cpu.interval = setInterval(Cpu.makeMove, Cpu.speed);
	
	cpu_button.innerHTML = Cpu.text[Cpu.isPlaying];
};