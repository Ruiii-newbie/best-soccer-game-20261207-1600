// Senja Strikers — teams: build the two squads from the formation.
// One clear job: players, their spots on the pitch, and who they are.
(function (global) {
  'use strict';

  var CONFIG = global.SENJA_CONFIG;

  function makePlayer(teamIndex, spotIndex, team, attackRight) {
    var spot = CONFIG.formation[spotIndex];
    return {
      team: teamIndex,
      index: spotIndex,
      role: spot.role,
      number: spotIndex + 1,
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
    });
  }

  function makeTeams() {
    var squads = CONFIG.teams.map(function (team, teamIndex) {
      var players = [];
      for (var i = 0; i < CONFIG.formation.length; i++) {
        players.push(makePlayer(teamIndex, i, team, team.attackRight));
      }
      return { def: team, players: players };
    });
    squads.forEach(function (squad) {
      placeKickoff(squad.players, squad.def.attackRight);
    });
    return squads;
  }

  // The home spot of a player in pitch pixels, honouring which way they attack.
  function homeSpot(player, team) {
    var pitch = CONFIG.pitch;
    var fx = team.attackRight ? player.homeX : 1 - player.homeX;
    return {
      x: pitch.x + fx * pitch.w,
      y: pitch.y + player.homeY * pitch.h,
    };
  }

  global.SENJA_TEAMS = {
    makeTeams: makeTeams,
    placeKickoff: placeKickoff,
    homeSpot: homeSpot,
  };
})(typeof window !== 'undefined' ? window : globalThis);
