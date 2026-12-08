// Senja Strikers — teams: build the two squads from the formation.
// One clear job: players, their spots on the pitch, and who they are.
(function (global) {
  'use strict';

  var CONFIG = global.SENJA_CONFIG;

  function makePlayer(teamIndex, spotIndex, team, attackRight) {
    var spots = teamIndex === 0 ? CONFIG.formation : CONFIG.formationAway;
    var spot = spots[spotIndex];
    return {
      team: teamIndex,
      index: spotIndex,
      role: spot.role,
      number: spotIndex + 1,
      name: spot.name,
      homeX: spot.x, // fraction across the pitch from own goal
      homeY: spot.y,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: attackRight ? 0 : Math.PI, // radians: 0 = right, PI = left
      stamina: CONFIG.staminaMax,
      sprinting: false,
      tackleCooldown: 0,
      hasBall: false,
      celebrating: 0, // frames left of a goal celebration
      speedFactor: 1,
    };
  }

  function makeTeams() {
    return CONFIG.teams.map(function (team, i) {
      var players = [];
      for (var s = 0; s < 5; s++) {
        players.push(makePlayer(i, s, team, team.attackRight));
      }
      return { def: team, players: players };
    });
  }

  // Place every player at their formation spot for a kickoff.
  // attackRight: true means this team attacks the right-hand goal.
  function placeKickoff(players, attackRight) {
    var pitch = CONFIG.pitch;
    players.forEach(function (p) {
      var fx = attackRight ? p.homeX : 1 - p.homeX;
      p.x = pitch.x + fx * pitch.w;
      p.y = pitch.y + p.homeY * pitch.h;
      p.vx = 0;
      p.vy = 0;
      p.facing = attackRight ? 0 : Math.PI;
      p.hasBall = false;
      p.celebrating = 0;
      p.stamina = Math.min(CONFIG.staminaMax, p.stamina + 30);
    });
  }

  // A player's formation home spot in pitch pixels, for the AI shape.
  function homeSpot(player, team) {
    var pitch = CONFIG.pitch;
    var fx = team.attackRight ? player.homeX : 1 - player.homeX;
    return {
      x: pitch.x + fx * pitch.w,
      y: pitch.y + player.homeY * pitch.h,
    };
  }

  // "DIMAS #9" — how the goal banner and the full-time scorers list name a man.
  function playerLabel(player) {
    return '#' + player.number + ' ' + player.name;
  }

  global.SENJA_TEAMS = {
    makeTeams: makeTeams,
    placeKickoff: placeKickoff,
    homeSpot: homeSpot,
    playerLabel: playerLabel,
  };
})(typeof window !== 'undefined' ? window : globalThis);
