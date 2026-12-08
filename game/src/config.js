// Senja Strikers — configuration: pitch, teams, timing, tuning.
// One clear job: every number the rest of the game reads lives here.
(function (global) {
  'use strict';

  var CONFIG = {
    canvasWidth: 1280,
    canvasHeight: 720,

    // Pitch (HUD strip lives above y = 88).
    pitch: { x: 70, y: 100, w: 1140, h: 540 },
    goalMouth: { top: 300, bottom: 420 }, // y-range of the goal opening
    goalDepth: 26,

    // Match clock: 60 frames of play = 1 game minute, 90 minutes a match.
    matchMinutes: 90,
    halfMinutes: 45,

    // Teams: original names, original kits.
    teams: [
      {
        id: 'senja',
        name: 'SENJA',
        fullName: 'Senja FC',
        shirt: '#f5a623',
        shirtDark: '#c47f0e',
        shorts: '#2b2b3a',
        socks: '#f5a623',
        attackRight: true,
      },
      {
        id: 'luma',
        name: 'LUMA',
        fullName: 'Luma United',
        shirt: '#22c8c0',
        shirtDark: '#0f8f89',
        shorts: '#12343a',
        socks: '#22c8c0',
        attackRight: false,
      },
    ],

    // 5-a-side: keeper + 2 defenders + 1 midfielder + 1 striker.
    // Formation spots are fractions of the pitch (x from own goal, y across).
    // Names are the players the crowd chants and the goal banner names.
    formation: [
      { role: 'keeper', x: 0.04, y: 0.5, name: 'BIMA' },
      { role: 'defender', x: 0.24, y: 0.28, name: 'AGUS' },
      { role: 'defender', x: 0.24, y: 0.72, name: 'DEDI' },
      { role: 'midfielder', x: 0.5, y: 0.5, name: 'RAKA' },
      { role: 'striker', x: 0.74, y: 0.5, name: 'DIMAS' },
    ],
    formationAway: [
      { role: 'keeper', x: 0.04, y: 0.5, name: 'KARSA' },
      { role: 'defender', x: 0.24, y: 0.28, name: 'TIMO' },
      { role: 'defender', x: 0.24, y: 0.72, name: 'NARA' },
      { role: 'midfielder', x: 0.5, y: 0.5, name: 'ELANG' },
      { role: 'striker', x: 0.74, y: 0.5, name: 'BARA' },
    ],

    playerRadius: 17,
    ballRadius: 8,
    playerSpeed: 2.7,
    sprintSpeed: 3.9,
    keeperSpeed: 3.1,
    ballFriction: 0.984,
    ballMaxSpeed: 14,
    passSpeed: 8.5,
    shotMinSpeed: 6,
    shotMaxSpeed: 13.5,
    // Aftertouch: sideways acceleration while the ball flies, per frame.
    aftertouchAccel: 0.16,
    aftertouchDecay: 0.97,

    // Stamina: sprint drains, rest restores; tired players slow down.
    staminaMax: 100,
    staminaSprintDrain: 0.55,
    staminaRegen: 0.22,
    staminaTiredBelow: 25,
    tiredSpeedFactor: 0.72,

    // Possession and tackling.
    controlRadius: 22,
    tackleRadius: 19,
    tackleCooldownFrames: 45,
    dribblePush: 0.55,

    // Fouls: a tackle from behind the carrier can be a foul, and a foul is
    // a free kick — at most 3 a match, at least 10 game-minutes apart.
    maxFreeKicks: 3,
    foulGapFrames: 600,
    foulBehindDot: -0.25,
    foulChance: 0.55,

    // AI.
    aiChaseRadius: 260,
    keeperLineOffset: 34,
    keeperReactRadius: 220,

    // Crowd.
    crowdRows: 4,
  };

  global.SENJA_CONFIG = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
