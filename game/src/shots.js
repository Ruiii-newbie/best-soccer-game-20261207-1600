// Senja Strikers — screenshot staging: four deterministic match moments.
// One clear job: pose the game for its cover, goal, set-piece and full-time shots.
// Each scene is a real render of the game's own code, set up from match state.
(function (global) {
  'use strict';

  var CONFIG = global.SENJA_CONFIG;

  function placePlayer(p, x, y, facing) {
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.facing = facing;
    p.hasBall = false;
    p.celebrating = 0;
    p.stamina = 60 + ((p.index * 13) % 40);
  }

  function setScoreClock(match, home, away, minutes) {
    match.score = [home, away];
    match.clockMinutes = minutes;
    match.phase = 'play';
    match.phaseTimer = 0;
    match.setPiece = null;
    match.confetti.length = 0;
  }

  // Cover: dense mid-match, 2-1 at 67', ball mid-play near the Luma box,
  // Senja pressing, Luma dropping back, keeper set, HUD and hook visible.
  function stageCover(match) {
    setScoreClock(match, 2, 1, 67);
    var s = match.squads;
    var pitch = CONFIG.pitch;
    var cy = pitch.y + pitch.h / 2;
    // Senja (attacks right): striker on the ball at the edge of the box.
    placePlayer(s[0].players[4], 1010, 330, 0);
    placePlayer(s[0].players[3], 880, 430, 0.3);
    placePlayer(s[0].players[2], 700, 240, 0.2);
    placePlayer(s[0].players[1], 660, 480, 0);
    placePlayer(s[0].players[0], 130, cy, 0);
    // Luma (attacks left): defenders back, keeper set on his line.
    placePlayer(s[1].players[0], 1150, cy - 10, Math.PI);
    placePlayer(s[1].players[1], 1050, 250, Math.PI);
    placePlayer(s[1].players[2], 1060, 460, Math.PI);
    placePlayer(s[1].players[3], 920, 350, Math.PI);
    placePlayer(s[1].players[4], 760, 300, Math.PI);
    // Ball at the striker's feet, rolling toward goal with a trail.
    var ball = match.ball;
    ball.x = 1032;
    ball.y = 338;
    ball.vx = 3.2;
    ball.vy = 0.6;
    ball.bend = 0;
    ball.bendStrength = 0;
    ball.lastTouch = 0;
    ball.trail = [];
    for (var i = 0; i < 12; i++) {
      ball.trail.push({ x: 1032 - i * 5, y: 338 - i * 1 });
    }
    s[0].players[4].hasBall = false;
    match.possessionTeam = 0;
    match.controlled = s[0].players[4];
    match.crowdExcitement = 0.8;
  }

  // Goal moment: Senja's third, 3-1 at 78', ball inside the net,
  // GOAL banner, confetti, scorer celebrating, crowd on its feet.
  function stageGoal(match) {
    setScoreClock(match, 3, 1, 78);
    var s = match.squads;
    var pitch = CONFIG.pitch;
    var cy = pitch.y + pitch.h / 2;
    placePlayer(s[0].players[4], 1130, 340, 0);
    s[0].players[4].celebrating = 170;
    placePlayer(s[0].players[3], 980, 430, 0.2);
    placePlayer(s[0].players[2], 800, 250, 0.1);
    placePlayer(s[0].players[1], 720, 500, 0);
    placePlayer(s[0].players[0], 140, cy, 0);
    placePlayer(s[1].players[0], 1160, 400, Math.PI);
    placePlayer(s[1].players[1], 1020, 260, Math.PI);
    placePlayer(s[1].players[2], 1000, 470, Math.PI);
    placePlayer(s[1].players[3], 880, 330, Math.PI);
    placePlayer(s[1].players[4], 700, 300, Math.PI);
    var ball = match.ball;
    ball.x = pitch.x + pitch.w + 12;
    ball.y = 352;
    ball.vx = 1.5;
    ball.vy = 0.4;
    ball.lastTouch = 0;
    ball.trail = [];
    for (var i = 0; i < 10; i++) {
      ball.trail.push({ x: ball.x - i * 7, y: 352 - i * 0.5 });
    }
    match.phase = 'goal';
    match.phaseTimer = 150;
    match.goalText = 'GOAL! SENJA 3 - 1';
    match.crowdExcitement = 1;
    match.possessionTeam = 0;
    match.controlled = s[0].players[4];
    var colors = [s[0].def.shirt, '#ffffff', '#ffd94a'];
    for (var j = 0; j < 70; j++) {
      match.confetti.push({
        x: 1100 + Math.random() * 120,
        y: 280 + Math.random() * 120,
        vx: (Math.random() - 0.5) * 3,
        vy: -Math.random() * 2,
        color: colors[j % 3],
        life: 120,
      });
    }
  }

  // Set piece: a free kick, 1-1 at 54'. Kicker behind the ball, a wall of
  // three, keeper set, the bend hint on screen.
  function stageSetPiece(match) {
    setScoreClock(match, 1, 1, 54);
    match.setPiece = 'freekick';
    var s = match.squads;
    var pitch = CONFIG.pitch;
    var cy = pitch.y + pitch.h / 2;
    // Kicker and the ball 24 yards out, central.
    placePlayer(s[0].players[4], 930, 300, 0);
    placePlayer(s[0].players[3], 820, 440, 0.2);
    placePlayer(s[0].players[2], 640, 220, 0.1);
    placePlayer(s[0].players[1], 600, 500, 0);
    placePlayer(s[0].players[0], 140, cy, 0);
    // The wall: three Luma players between ball and goal.
    placePlayer(s[1].players[1], 1080, 300, Math.PI);
    placePlayer(s[1].players[2], 1080, 330, Math.PI);
    placePlayer(s[1].players[3], 1080, 360, Math.PI);
    placePlayer(s[1].players[0], 1160, 390, Math.PI);
    placePlayer(s[1].players[4], 760, 420, Math.PI);
    var ball = match.ball;
    ball.x = 960;
    ball.y = 312;
    ball.vx = 0;
    ball.vy = 0;
    ball.lastTouch = 0;
    ball.trail = [];
    s[0].players[4].hasBall = false;
    match.possessionTeam = 0;
    match.controlled = s[0].players[4];
    match.crowdExcitement = 0.6;
  }

  // Full time: 2-1, the result panel and the restart prompt.
  function stageFullTime(match) {
    setScoreClock(match, 2, 1, 90);
    var s = match.squads;
    var pitch = CONFIG.pitch;
    var cy = pitch.y + pitch.h / 2;
    placePlayer(s[0].players[4], 900, 330, 0);
    s[0].players[4].celebrating = 170;
    placePlayer(s[0].players[3], 760, 430, 0.3);
    placePlayer(s[0].players[2], 620, 240, 0.1);
    placePlayer(s[0].players[1], 580, 500, 0);
    placePlayer(s[0].players[0], 140, cy, 0);
    placePlayer(s[1].players[0], 1150, cy, Math.PI);
    placePlayer(s[1].players[1], 980, 260, Math.PI);
    placePlayer(s[1].players[2], 960, 460, Math.PI);
    placePlayer(s[1].players[3], 820, 340, Math.PI);
    placePlayer(s[1].players[4], 700, 300, Math.PI);
    var ball = match.ball;
    ball.x = pitch.x + pitch.w / 2;
    ball.y = cy;
    ball.vx = 0;
    ball.vy = 0;
    ball.trail = [];
    match.phase = 'fulltime';
    match.winnerText = 'SENJA FC WIN 2 - 1';
    match.stats = { shots: [9, 6], passes: [34, 28] };
    match.crowdExcitement = 0.9;
    match.possessionTeam = 0;
    match.controlled = s[0].players[4];
  }

  var STAGES = {
    cover: stageCover,
    goal: stageGoal,
    setpiece: stageSetPiece,
    fulltime: stageFullTime,
  };

  function stageShot(match, name) {
    var fn = STAGES[name];
    if (!fn) return false;
    fn(match);
    return true;
  }

  global.SENJA_SHOTS = {
    stageShot: stageShot,
    stageCover: stageCover,
    stageGoal: stageGoal,
    stageSetPiece: stageSetPiece,
    stageFullTime: stageFullTime,
  };
})(typeof window !== 'undefined' ? window : globalThis);
