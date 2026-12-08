// Senja Strikers — autopilot and screenshot capture: real playthroughs.
// One clear job: play whole matches the way a human would (through the
// same input object), and photograph the four dossier moments from live
// play — never a posed scene. ?capture=1 runs it headless and leaves
// JPEG data URLs in window.__senjaCaptures; ?autoplay=1 is the attract
// mode a visitor can watch.
(function (global) {
  'use strict';

  var CONFIG = global.SENJA_CONFIG;
  var AI = global.SENJA_AI;
  var MATCH = global.SENJA_MATCH;
  var INPUT = global.SENJA_INPUT;

  var MOVE_KEYS = ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

  // Drive the human side through input.keys, the way a human's fingers do:
  // move toward the AI's target, sprint when far, charge and release a shot
  // near goal, pass when pressed, bend a flying shot toward the far corner.
  function driveHuman(match, input) {
    var keys = input.keys;
    MOVE_KEYS.forEach(function (k) {
      keys[k] = false;
    });
    keys['Shift'] = false;
    keys['x'] = false;
    if (match.phase === 'freekick' && match.freeKick && match.freeKick.team === 0) {
      // The taker charges, then releases and bends it.
      if (input.shotCharge < 0.8) {
        input.shotCharging = true;
      } else {
        input.shotCharging = false;
        var bend = match.ball.y < 370 ? 1 : -1;
        if (bend > 0) keys['d'] = true;
        else keys['a'] = true;
      }
      return;
    }
    if (match.phase !== 'play') {
      input.shotCharging = false;
      return;
    }
    var human = match.controlled;
    if (!human) return;
    var target = AI.decideMove(human, match.squads[0].def, match.squads, match.ball, match);
    var dx = target.x - human.x;
    var dy = target.y - human.y;
    var d = Math.hypot(dx, dy);
    if (d > 12) {
      if (dy < -4) keys['w'] = true;
      if (dy > 4) keys['s'] = true;
      if (dx < -4) keys['a'] = true;
      if (dx > 4) keys['d'] = true;
      if (d > 140 && human.stamina > 35) keys['Shift'] = true;
    }
    if (human.hasBall) {
      var goalX = AI.attackGoalX(match.squads[0].def);
      var distGoal = Math.abs(goalX - human.x);
      var foe = AI.nearestTo(match.squads[1].players, human.x, human.y);
      // Aim at the corner far from the keeper.
      var keeper = match.squads[1].players[0];
      input.mouseY = keeper.y > 370 ? 300 : 420;
      if (distGoal < 300) {
        if (input.shotCharge < 0.8) input.shotCharging = true;
        else input.shotCharging = false; // release: updatePlay shoots
      } else {
        input.shotCharging = false;
      }
      if (foe.distance < 42 && !input.shotCharging) keys['x'] = true;
    } else {
      input.shotCharging = false;
    }
    // Aftertouch while our shot flies: bend toward the far corner.
    if (match.shotInFlight && match.shotInFlight.team === 0) {
      var bendDir = match.ball.y < 370 ? 1 : -1;
      if (bendDir > 0) keys['d'] = true;
      else keys['a'] = true;
    }
  }

  // One autopilot frame: drive, update, render (render skipped when
  // ctx is null, so the self-test can play a match without drawing it).
  function stepFrame(match, input, ctx) {
    if (match.demo) driveHuman(match, input);
    MATCH.update(match, input, 1);
    if (ctx) global.SENJA_RENDER.render(ctx, match, input);
  }

  // Play one whole match synchronously (no captures): the self-test's
  // full playthrough. Returns what happened.
  function playAutopilotMatch(match, input, ctx, maxFrames) {
    match.demo = true;
    MATCH.startMatch(match);
    var frames = 0;
    var goalsSeen = 0;
    var lastScore = 0;
    while (match.phase !== 'fulltime' && frames < (maxFrames || 60 * 400)) {
      stepFrame(match, input, ctx);
      var total = match.score[0] + match.score[1];
      if (total > lastScore) {
        goalsSeen += total - lastScore;
        lastScore = total;
      }
      frames += 1;
    }
    return {
      reachedFulltime: match.phase === 'fulltime',
      frames: frames,
      goals: goalsSeen,
      freeKicks: match.freeKicks,
      score: match.score.slice(),
      events: match.events.slice(),
    };
  }

  // ---- headless capture (?capture=1) ----

  var MAX_MATCHES = 5;
  var COVER_WINDOW = [60, 75];

  function densityNearBall(match) {
    var count = 0;
    match.squads.forEach(function (squad) {
      squad.players.forEach(function (p) {
        if (AI.distance(p.x, p.y, match.ball.x, match.ball.y) < 280) count += 1;
      });
    });
    var ballSpeed = Math.hypot(match.ball.vx, match.ball.vy);
    return count * 10 + (match.shotInFlight ? 20 : 0) + (ballSpeed > 2 ? 5 : 0);
  }

  function inAttackingThird(match) {
    var goalX = AI.attackGoalX(match.squads[0].def);
    return Math.abs(goalX - match.ball.x) < CONFIG.pitch.w * 0.42;
  }

  function shotDataUrl(canvas) {
    return canvas.toDataURL('image/jpeg', 0.85);
  }

  // Chunked capture: plays up to MAX_MATCHES full autopilot matches and
  // photographs the four moments from live play. Progress and results live
  // on window.__senjaCapture; the page title reports the verdict.
  function startCapture(canvas, ctx, match, input) {
    var state = {
      done: false,
      matches: 0,
      frames: 0,
      shots: {},
      log: [],
    };
    global.__senjaCapture = state;
    var coverBest = { score: -1, dataUrl: null, meta: null };

    function log(line) {
      state.log.push(line);
    }

    function haveAll() {
      return state.shots.cover && state.shots.goal && state.shots.setpiece && state.shots.fulltime;
    }

    function considerFrame() {
      var clock = match.clockMinutes;
      // Cover: best dense attacking frame in the 60'–75' window.
      if (match.phase === 'play' && clock >= COVER_WINDOW[0] && clock < COVER_WINDOW[1] && inAttackingThird(match)) {
        var dens = densityNearBall(match);
        if (dens > coverBest.score) {
          coverBest = {
            score: dens,
            dataUrl: shotDataUrl(canvas),
            meta: { score: match.score.slice(), clock: Math.floor(clock), density: dens },
          };
        }
      }
      if (match.phase === 'play' && clock >= COVER_WINDOW[1] && !state.shots.cover && coverBest.dataUrl) {
        state.shots.cover = coverBest;
        log('cover locked at ' + coverBest.meta.clock + "' score " + coverBest.meta.score.join('-'));
      }
      // Goal: a celebration frame, banner up, confetti flying.
      if (match.phase === 'goal' && match.phaseTimer <= 160 && match.phaseTimer >= 100) {
        var team = match._lastScorer;
        var meta = { score: match.score.slice(), clock: Math.floor(clock), team: team };
        if (!state.shots.goal) {
          state.shots.goal = { dataUrl: shotDataUrl(canvas), meta: meta };
          log('goal captured ' + meta.clock + "' score " + meta.score.join('-'));
        } else if (state.shots.goal.meta.team !== 0 && team === 0) {
          state.shots.goal = { dataUrl: shotDataUrl(canvas), meta: meta };
          log('goal replaced by a Senja goal ' + meta.clock + "'");
        } else if (state.shots.goal.meta.clock < 40 && meta.clock >= 40) {
          state.shots.goal = { dataUrl: shotDataUrl(canvas), meta: meta };
          log('goal replaced by a later goal ' + meta.clock + "'");
        }
      }
      // Set piece: a real free kick, wall set, kicker behind the ball.
      if (match.phase === 'freekick' && match.phaseTimer <= 170 && match.phaseTimer >= 60 && !state.shots.setpiece) {
        state.shots.setpiece = {
          dataUrl: shotDataUrl(canvas),
          meta: { score: match.score.slice(), clock: Math.floor(clock), team: match.freeKick ? match.freeKick.team : -1 },
        };
        log('setpiece captured ' + Math.floor(clock) + "' score " + match.score.join('-'));
      }
      // Full time: the result panel, first frame.
      if (match.phase === 'fulltime' && !state.shots.fulltime) {
        state.shots.fulltime = {
          dataUrl: shotDataUrl(canvas),
          meta: { score: match.score.slice(), winner: match.winnerText },
        };
        log('fulltime captured: ' + match.winnerText);
      }
    }

    function finish() {
      state.done = true;
      var n = Object.keys(state.shots).length;
      document.title = n === 4 ? 'CAPTURE DONE 4/4' : 'CAPTURE PARTIAL ' + n + '/4';
      var verdict = document.getElementById('selftest');
      if (verdict) verdict.textContent = document.title + ' after ' + state.matches + ' match(es)';
      log('done: ' + n + '/4 after ' + state.matches + ' match(es)');
    }

    function runMatch() {
      state.matches += 1;
      match.demo = true;
      MATCH.startMatch(match);
      log('match ' + state.matches + ' kicked off');
      var sliceFrames = 0;
      (function slice() {
        var budget = 200;
        while (budget-- > 0 && match.phase !== 'fulltime' && state.frames < 60 * 400) {
          stepFrame(match, input, ctx);
          state.frames += 1;
          sliceFrames += 1;
          considerFrame();
          if (haveAll() && match.phase === 'fulltime') break;
        }
        if (match.phase === 'fulltime') {
          // One last look: the full-time frame may have arrived this slice.
          considerFrame();
          log('match ' + state.matches + ' ended ' + match.score.join('-') +
            ' goals=' + match.events.length + ' freekicks=' + match.freeKicks);
          if (haveAll() || state.matches >= MAX_MATCHES) {
            finish();
            return;
          }
          setTimeout(runMatch, 0);
          return;
        }
        if (state.frames >= 60 * 400) {
          log('match ' + state.matches + ' hit the frame cap without full time');
          if (state.matches >= MAX_MATCHES) {
            finish();
            return;
          }
          setTimeout(runMatch, 0);
          return;
        }
        setTimeout(slice, 0);
      })();
    }

    runMatch();
  }

  global.SENJA_CAPTURE = {
    driveHuman: driveHuman,
    stepFrame: stepFrame,
    playAutopilotMatch: playAutopilotMatch,
    startCapture: startCapture,
  };
})(typeof window !== 'undefined' ? window : globalThis);
