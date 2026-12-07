// Senja Strikers — match: the state machine, clock, score, shooting, passing.
// One clear job: the rules of the match, from kickoff to full time.
(function (global) {
  'use strict';

  var CONFIG = global.SENJA_CONFIG;
  var AI = global.SENJA_AI;
  var PHYSICS = global.SENJA_PHYSICS;
  var INPUT = global.SENJA_INPUT;

  function makeMatch(squads, ball) {
    return {
      phase: 'menu', // menu | kickoff | play | goal | halftime | fulltime
      phaseTimer: 0,
      clockMinutes: 0, // float minutes, 0..90
      score: [0, 0],
      possessionTeam: -1,
      controlled: null, // the team-0 player the human drives
      shotInFlight: null, // { team } while a shot is flying
      setPiece: null, // 'freekick' while staging a set piece
      goalText: '',
      winnerText: '',
      crowdExcitement: 0.25,
      confetti: [],
      stats: { shots: [0, 0], passes: [0, 0] },
      squads: squads,
      ball: ball,
      claimCooldown: {}, // "team-index" -> frames until they may claim again
    };
  }

  function clockText(match) {
    var m = Math.floor(match.clockMinutes);
    if (m > 90) m = 90;
    return m + "'";
  }

  function allPlayers(match) {
    var out = [];
    match.squads.forEach(function (squad) {
      squad.players.forEach(function (p) {
        out.push(p);
      });
    });
    return out;
  }

  function teamOf(match, player) {
    return match.squads[player.team];
  }

  function attackGoalX(match, teamIndex) {
    return AI.attackGoalX(match.squads[teamIndex].def);
  }

  function resetPositions(match, kickoffTeam) {
    match.squads.forEach(function (squad, i) {
      global.SENJA_TEAMS.placeKickoff(squad.players, squad.def.attackRight);
    });
    PHYSICS.centerBall(match.ball);
    match.ball.lastTouch = kickoffTeam;
    match.possessionTeam = kickoffTeam;
    // The kickoff taker is the striker of the kicking team; the ball sits at his feet.
    var taker = match.squads[kickoffTeam].players[4];
    match.ball.x = taker.x + (match.squads[kickoffTeam].def.attackRight ? 18 : -18);
    match.ball.y = taker.y;
    taker.hasBall = true;
    match.controlled = kickoffTeam === 0 ? taker : nearestOutfielder(match, 0);
    match.shotInFlight = null;
    match.setPiece = null;
  }

  function nearestOutfielder(match, teamIndex) {
    var best = null;
    var bestD = Infinity;
    match.squads[teamIndex].players.forEach(function (p) {
      if (p.role === 'keeper') return;
      var d = AI.distance(p.x, p.y, match.ball.x, match.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    });
    return best;
  }

  function startMatch(match) {
    match.score = [0, 0];
    match.clockMinutes = 0;
    match.stats = { shots: [0, 0], passes: [0, 0] };
    match.confetti.length = 0;
    match.crowdExcitement = 0.25;
    match.phase = 'kickoff';
    match.phaseTimer = 70;
    match.goalText = '';
    match.winnerText = '';
    resetPositions(match, 0);
    global.SENJA_AUDIO.whistle(1);
  }

  function swapSides(match) {
    match.squads.forEach(function (squad) {
      squad.def.attackRight = !squad.def.attackRight;
    });
  }

  function burstConfetti(match, x, y, colors) {
    for (var i = 0; i < 90; i++) {
      match.confetti.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 7,
        vy: -Math.random() * 7 - 1,
        color: colors[i % colors.length],
        life: 90 + Math.floor(Math.random() * 60),
      });
    }
  }

  function onGoal(match, goalSide) {
    // goal-right: the ball entered the right-hand goal; that goal belongs to
    // the team attacking left. SENJA attacks right, so goal-right is SENJA's.
    var scoringTeam = goalSide === 'goal-right' ? (match.squads[0].def.attackRight ? 0 : 1) : (match.squads[0].def.attackRight ? 1 : 0);
    match.score[scoringTeam] += 1;
    match._lastScorer = scoringTeam;
    match.phase = 'goal';
    match.phaseTimer = 170;
    match.crowdExcitement = 1;
    match.goalText = 'GOAL! ' + match.squads[scoringTeam].def.name + ' ' + match.score[0] + ' - ' + match.score[1];
    var scorer = nearestOutfielder(match, scoringTeam);
    if (scorer) scorer.celebrating = 170;
    var goalX = goalSide === 'goal-right' ? CONFIG.pitch.x + CONFIG.pitch.w : CONFIG.pitch.x;
    burstConfetti(match, goalX, 360, [match.squads[scoringTeam].def.shirt, '#ffffff', '#ffd94a']);
    global.SENJA_AUDIO.goalCheer();
    global.SENJA_AUDIO.whistle(1);
  }

  // ---- actions ----

  function shoot(match, player, charge, aimX, aimY) {
    var ball = match.ball;
    var speed = CONFIG.shotMinSpeed + charge * (CONFIG.shotMaxSpeed - CONFIG.shotMinSpeed);
    var angle = Math.atan2(aimY - player.y, aimX - player.x);
    PHYSICS.kick(ball, player.x, player.y, angle, speed, player.team, 0);
    player.hasBall = false;
    match.possessionTeam = player.team;
    match.shotInFlight = { team: player.team };
    match.stats.shots[player.team] += 1;
    match.crowdExcitement = Math.min(1, match.crowdExcitement + 0.25);
    global.SENJA_AUDIO.kick();
  }

  function passBall(match, player) {
    var ball = match.ball;
    var squad = match.squads[player.team];
    var best = null;
    var bestScore = -Infinity;
    squad.players.forEach(function (mate) {
      if (mate === player || mate.role === 'keeper') return;
      var dx = mate.x - player.x;
      var dy = mate.y - player.y;
      var d = Math.hypot(dx, dy);
      if (d < 30 || d > 420) return;
      // Prefer mates ahead, toward the goal we attack.
      var dirX = Math.cos(player.facing);
      var dirY = Math.sin(player.facing);
      var alignment = (dx * dirX + dy * dirY) / d;
      var score = alignment * 2 - d / 400;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    });
    if (!best) return;
    var leadX = best.x + best.vx * 6;
    var leadY = best.y + best.vy * 6;
    var angle = Math.atan2(leadY - player.y, leadX - player.x);
    PHYSICS.kick(ball, player.x, player.y, angle, CONFIG.passSpeed, player.team, 0);
    player.hasBall = false;
    match.possessionTeam = player.team;
    match.stats.passes[player.team] += 1;
    global.SENJA_AUDIO.kick();
  }

  function tryClaim(match, player) {
    var ball = match.ball;
    var key = player.team + '-' + player.index;
    if ((match.claimCooldown[key] || 0) > 0) return false;
    if (player.hasBall) return false;
    var speed = Math.hypot(ball.vx, ball.vy);
    var d = AI.distance(player.x, player.y, ball.x, ball.y);
    if (d < CONFIG.controlRadius && (speed < 5 || player.role === 'keeper')) {
      allPlayers(match).forEach(function (p) {
        p.hasBall = false;
      });
      player.hasBall = true;
      match.possessionTeam = player.team;
      match.shotInFlight = null;
      ball.vx = 0;
      ball.vy = 0;
      ball.bend = 0;
      ball.bendStrength = 0;
      return true;
    }
    return false;
  }

  function tryTackle(match, player, carrier) {
    if (carrier.hasBall && carrier.team !== player.team) {
      var d = AI.distance(player.x, player.y, carrier.x, carrier.y);
      if (d < CONFIG.tackleRadius && player.tackleCooldown <= 0) {
        carrier.hasBall = false;
        match.claimCooldown[carrier.team + '-' + carrier.index] = 30;
        var ball = match.ball;
        var angle = Math.atan2(ball.y - player.y, ball.x - player.x) + (Math.random() - 0.5);
        PHYSICS.kick(ball, carrier.x, carrier.y, angle, 3.5, player.team, 0);
        player.tackleCooldown = CONFIG.tackleCooldownFrames;
        match.possessionTeam = player.team;
        return true;
      }
    }
    return false;
  }

  // ---- per-frame update ----

  function updateStamina(player, sprinting) {
    if (sprinting) {
      player.stamina = Math.max(0, player.stamina - CONFIG.staminaSprintDrain);
    } else {
      player.stamina = Math.min(CONFIG.staminaMax, player.stamina + CONFIG.staminaRegen);
    }
    player.speedFactor = player.stamina < CONFIG.staminaTiredBelow ? CONFIG.tiredSpeedFactor : 1;
    if (player.tackleCooldown > 0) player.tackleCooldown -= 1;
  }

  function movePlayer(player, target, speed) {
    AI.runToward(player, target, speed * player.speedFactor);
  }

  function updatePlay(match, input, dt) {
    var ball = match.ball;
    var human = match.controlled;

    // Clock: 60 frames of play = 1 game minute.
    match.clockMinutes += dt / 60;
    match.crowdExcitement = Math.max(0.2, match.crowdExcitement - 0.0006 * dt);

    // Human control: move, sprint, charge a shot, pass.
    if (human && !human.hasBall) {
      var want = INPUT.moveVector(input);
      var sprint = INPUT.sprintHeld(input) && human.stamina > 0;
      human.sprinting = sprint;
      var speed = sprint ? CONFIG.sprintSpeed : CONFIG.playerSpeed;
      if (want.x !== 0 || want.y !== 0) {
        human.x += want.x * speed * human.speedFactor;
        human.y += want.y * speed * human.speedFactor;
        human.facing = Math.atan2(want.y, want.x);
        clampToPitch(human);
      }
    } else if (human && human.hasBall) {
      var mv = INPUT.moveVector(input);
      var sp = INPUT.sprintHeld(input) && human.stamina > 0;
      human.sprinting = sp;
      var spd = (sp ? CONFIG.sprintSpeed : CONFIG.playerSpeed) * 0.92;
      if (mv.x !== 0 || mv.y !== 0) {
        human.x += mv.x * spd * human.speedFactor;
        human.y += mv.y * spd * human.speedFactor;
        human.facing = Math.atan2(mv.y, mv.x);
        clampToPitch(human);
      }
      // Charge while Space is held; release to shoot.
      if (input.shotCharging) {
        input.shotCharge = Math.min(1, input.shotCharge + 0.02 * dt);
      } else if (input.shotCharge > 0.12) {
        var team = match.squads[0];
        var gx = attackGoalX(match, 0);
        var gy = CONFIG.pitch.y + CONFIG.pitch.h / 2 + (input.mouseY - 360) * 0.25;
        shoot(match, human, input.shotCharge, gx, gy);
        input.shotCharge = 0;
      }
      if (INPUT.passPressed(input) && !input._passLatch) {
        input._passLatch = true;
        passBall(match, human);
      }
      if (!INPUT.passPressed(input)) input._passLatch = false;
    }

    // Aftertouch: while a human shot flies, held left/right bends it.
    if (match.shotInFlight && match.shotInFlight.team === 0) {
      var bend = INPUT.bendDirection(input);
      if (bend !== 0) {
        ball.bend = bend;
        ball.bendStrength = Math.max(ball.bendStrength, 0.7);
      }
    }

    // AI: everyone except the human-controlled player.
    allPlayers(match).forEach(function (p) {
      if (p === human) return;
      updateStamina(p, false);
      var team = match.squads[p.team];
      var target = AI.decideMove(p, team.def, match.squads, ball, match);
      var aiSpeed = p.role === 'keeper' ? CONFIG.keeperSpeed : CONFIG.playerSpeed * 0.94;
      if (target.sprint) aiSpeed = CONFIG.sprintSpeed * 0.9;
      movePlayer(p, target, aiSpeed);
      clampToPitch(p);
      // AI with the ball: shoot when close, pass when pressed.
      if (p.hasBall) {
        var goalX = attackGoalX(match, p.team);
        var distGoal = Math.abs(goalX - p.x);
        var nearestFoe = AI.nearestTo(match.squads[1 - p.team].players, p.x, p.y);
        if (distGoal < 300 && Math.random() < 0.02 * dt) {
          var gy2 = CONFIG.pitch.y + CONFIG.pitch.h / 2 + (Math.random() - 0.5) * 90;
          shoot(match, p, 0.55 + Math.random() * 0.4, goalX, gy2);
        } else if (nearestFoe.distance < 34 && Math.random() < 0.03 * dt) {
          passBall(match, p);
        }
      }
    });
    if (human) updateStamina(human, human.sprinting);

    // Dribbling: the ball rides at the carrier's feet.
    var carrier = null;
    allPlayers(match).forEach(function (p) {
      if (p.hasBall) carrier = p;
    });
    if (carrier) {
      ball.x = carrier.x + Math.cos(carrier.facing) * 16;
      ball.y = carrier.y + Math.sin(carrier.facing) * 16;
      ball.vx = 0;
      ball.vy = 0;
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 14) ball.trail.shift();
    } else {
      var goalSide = PHYSICS.stepBall(ball);
      if (goalSide) {
        onGoal(match, goalSide);
        return;
      }
      // Loose ball: nearest players claim it, others tackle the carrier.
      allPlayers(match).forEach(function (p) {
        tryClaim(match, p);
      });
    }

    // Tackles on the carrier.
    if (carrier) {
      allPlayers(match).forEach(function (p) {
        if (p.team !== carrier.team) tryTackle(match, p, carrier);
      });
      // Keeper claims a slow ball near his goal.
      var keeper = match.squads[1 - carrier.team].players[0];
      if (keeper.role === 'keeper') tryClaim(match, keeper);
    }

    // Control switches to the human team's nearest outfielder when the ball is loose.
    if (!carrier || carrier.team !== 0) {
      var next = nearestOutfielder(match, 0);
      if (next && next !== match.controlled) match.controlled = next;
    }
    if (carrier && carrier.team === 0 && carrier.role !== 'keeper') {
      match.controlled = carrier;
    }

    // Confetti falls.
    updateConfetti(match, dt);

    // Half time and full time.
    if (match.clockMinutes >= 90) {
      match.phase = 'fulltime';
      match.phaseTimer = 0;
      var winner = match.score[0] === match.score[1] ? null : match.score[0] > match.score[1] ? 0 : 1;
      match.winnerText = winner === null
        ? 'DRAW ' + match.score[0] + ' - ' + match.score[1]
        : match.squads[winner].def.fullName.toUpperCase() + ' WIN ' + match.score[0] + ' - ' + match.score[1];
      global.SENJA_AUDIO.whistle(3);
      return;
    }
    if (match.clockMinutes >= 45 && !match._halftimeDone) {
      match._halftimeDone = true;
      match.phase = 'halftime';
      match.phaseTimer = 150;
      global.SENJA_AUDIO.whistle(2);
    }
  }

  function clampToPitch(player) {
    var pitch = CONFIG.pitch;
    var r = CONFIG.playerRadius;
    player.x = Math.max(pitch.x - 8, Math.min(pitch.x + pitch.w + 8, player.x));
    player.y = Math.max(pitch.y + r, Math.min(pitch.y + pitch.h - r, player.y));
  }

  function updateConfetti(match, dt) {
    for (var i = match.confetti.length - 1; i >= 0; i--) {
      var c = match.confetti[i];
      c.x += c.vx * dt * 0.6;
      c.y += c.vy * dt * 0.6;
      c.vy += 0.12 * dt;
      c.life -= dt;
      if (c.life <= 0 || c.y > 720) match.confetti.splice(i, 1);
    }
  }

  function update(match, input, dt) {
    Object.keys(match.claimCooldown).forEach(function (k) {
      if (match.claimCooldown[k] > 0) match.claimCooldown[k] -= dt;
    });
    if (match.phase === 'menu') {
      if (input.keys['Enter']) {
        global.SENJA_AUDIO.unlock();
        startMatch(match);
      }
      return;
    }
    if (match.phase === 'kickoff') {
      match.phaseTimer -= dt;
      if (match.phaseTimer <= 0) {
        match.phase = 'play';
      }
      return;
    }
    if (match.phase === 'goal') {
      match.phaseTimer -= dt;
      updateConfetti(match, dt);
      match.crowdExcitement = Math.max(0.4, match.crowdExcitement - 0.001 * dt);
      if (match.phaseTimer <= 0) {
        // Kickoff goes to the team that just conceded.
        var kickoffTeam = match._lastScorer === 0 ? 1 : 0;
        resetPositions(match, kickoffTeam);
        match.phase = 'kickoff';
        match.phaseTimer = 70;
      }
      return;
    }
    if (match.phase === 'halftime') {
      match.phaseTimer -= dt;
      if (match.phaseTimer <= 0) {
        swapSides(match);
        resetPositions(match, 1);
        match.phase = 'kickoff';
        match.phaseTimer = 70;
      }
      return;
    }
    if (match.phase === 'fulltime') {
      updateConfetti(match, dt);
      if (input.keys['r'] || input.keys['R']) {
        startMatch(match);
      }
      return;
    }
    if (match.phase === 'play') {
      updatePlay(match, input, dt);
    }
  }

  global.SENJA_MATCH = {
    makeMatch: makeMatch,
    startMatch: startMatch,
    resetPositions: resetPositions,
    update: update,
    clockText: clockText,
    onGoal: onGoal,
    shoot: shoot,
    passBall: passBall,
  };
})(typeof window !== 'undefined' ? window : globalThis);
