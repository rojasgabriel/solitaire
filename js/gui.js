'use strict';

var buttons = {};
var userSettings = {};

/*
  <div id="my_id"></div> 
  my_id == document.getElementById("my_id") by default ;) 
*/

buttons.new			= new_button;
buttons.replay      = replay_button;
buttons.cpu         = cpu_button;
buttons.undo        = undo_button;
buttons.redo        = redo_button;
buttons.sound       = sound_button;
buttons.hint        = hint_button;
buttons.statistics  = statistics_button;
buttons.settings    = settings_button;
buttons.apply       = apply_button;
buttons.about       = about_button;
buttons.help        = help_button;
buttons.close       = close_button;

buttons.init = function() {
	buttons.new.onclick 	= Game.new;			
	buttons.replay.onclick 	= Game.replay; 
	buttons.cpu.onclick     = function() {Cpu.playOrStop[Cpu.isPlaying ^= 1]()};
	buttons.undo.onclick 	= Game.undo;     
	buttons.redo.onclick 	= Game.redo;      
	buttons.sound.onclick   = function() { userSettings.sound = !userSettings.sound; userSettings.save(); };
	buttons.hint.onclick 	= Game.hintMove;      
	buttons.statistics.onclick = Game.showStats;
	buttons.settings.onclick= userSettings.toggleMenu;
	buttons.apply.onclick   = userSettings.apply;
	buttons.help.onclick    = function() { Game.say(HELP_TEXT); };
	buttons.about.onclick   = function() { Game.say(ABOUT_TEXT); };
	buttons.close.onclick  = userSettings.showHideMenu[0];
	message.onclick = function() { Game.say(""); };
}

const HELP_TEXT  = "Drag a card where it should go, or click it and then click the destination. Double-click or right-click sends a card to the top piles. " +
                   "Keys: H hint, Ctrl+Z undo, Ctrl+Y redo, F2 new game. Your game is saved as you play.";
const ABOUT_TEXT = "Klondike by louniss (github.com/louniss/solitaire), improved at github.com/rojasgabriel/solitaire.";

// Settings are remembered in this browser. Draw count and CPU speed apply from the next game.
Object.assign(userSettings, {drawCount: 3, cpuSpeed: 250, sound: true},
	JSON.parse(localStorage.getItem("solitaire-settings") || "{}"));

userSettings.save = function() {
	localStorage.setItem("solitaire-settings", JSON.stringify(
		{drawCount: userSettings.drawCount, cpuSpeed: userSettings.cpuSpeed, sound: userSettings.sound}));
	buttons.sound.textContent = userSettings.sound ? "sounds on" : "sounds off";
}

userSettings.menuIsVisible = 0;

userSettings.toggleMenu = function() {
	userSettings.showHideMenu[userSettings.menuIsVisible^=1]();
}

userSettings.showHideMenu = [
	function hide() {
		userSettings.menuIsVisible = 0;
		settings_menu.style.display = "none";
	},
	
	function show() {
		userSettings.menuIsVisible = 1;
		draw_select.value  = userSettings.drawCount;
		speed_select.value = userSettings.cpuSpeed;
		settings_menu.style.left = buttons.settings.offsetLeft + "px";
		settings_menu.style.display = "block";
	}
];

userSettings.apply = function() {
	userSettings.showHideMenu[0]();
	userSettings.drawCount = Number(draw_select.value);
	userSettings.cpuSpeed  = Number(speed_select.value);
	userSettings.save();
}