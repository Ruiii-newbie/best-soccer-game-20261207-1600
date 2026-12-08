// Senja Strikers — boot and loop: canvas, match, frames, self-test.
// One clear job: start the game and keep it running at 60 frames a second.
(function (global) {
  'use strict';

  function boot() {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    var input = global.SENJA_INPUT.makeInput(canvas);
    var squads = global.SENJA_TEAMS.makeTeams();
    var ball = global.SENJA_PHYSICS.makeBall();
    global.SENJA_PHYSICS.centerBall(ball);
    var match = global.SENJA_MATCH.makeMatch(squads, ball);

    var params = new URLSearchParams(window.location.search);
    // ?autoplay=1: attract mode — the computer plays both sides, live.
    var autoplay = params.get('autoplay') === '1';
    if (autoplay) {
      match.demo = true;
      global.SENJA_MATCH.startMatch(match);
    }
    // ?capture=1: headless maker run — full autopilot matches, photograph
    // the four dossier moments from live play, report in the title.
    if (params.get('capture') === '1') {
      global.SENJA_CAPTURE.startCapture(canvas, ctx, match, input);
      return;
    }
    var selftest = params.get('selftest') === '1';
    if (selftest) {
      runSelfTest(match, input);
      return;
    }

    var last = performance.now();
    var accumulator = 0;
    function frame(now) {
      var elapsed = now - last;
      last = now;
      if (elapsed > 250) elapsed = 250; // tab was away; do not spiral
      accumulator += elapsed;
      // Fixed 60fps steps keep physics identical every run.
      while (accumulator >= 1000 / 60) {
        accumulator -= 1000 / 60;
        global.SENJA_MATCH.update(match, input, 1);
      }
      global.SENJA_RENDER.render(ctx, match, input);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Headless end-to-end check (?selftest=1): play a whole match with the
  // autopilot driving the human side through the real input object, then
  // report whether it reached full time. Runs synchronously so a headless
  // dump of the page shows the verdict in the title.
  function runSelfTest(match, input) {
    var verdict = document.getElementById('selftest');
    var failures = [];
    function check(name, ok) {
      if (!ok) failures.push(name);
    }
    try {
      // 1. A full autopilot match must reach full time with goals in it.
      var result = global.SENJA_CAPTURE.playAutopilotMatch(match, input, null);
      check('reaches fulltime', result.reachedFulltime);
      check('clock at 90', Math.floor(match.clockMinutes) >= 90);
      check('frames under 400s', result.frames < 60 * 400);
      check('goals happen', result.goals >= 1);
      check('scorers recorded', match.events.length === result.goals);
      check('no NaN in ball', Number.isFinite(match.ball.x) && Number.isFinite(match.ball.y));

      // 2. Goal detection: a ball driven into the right-hand mouth must count.
      var m2 = global.SENJA_MATCH.makeMatch(global.SENJA_TEAMS.makeTeams(), global.SENJA_PHYSICS.makeBall());
      global.SENJA_MATCH.startMatch(m2);
      m2.phase = 'play';
      m2.ball.x = 1215;
      m2.ball.y = 360;
      m2.ball.vx = 6;
      m2.ball.vy = 0;
      var goalSide = null;
      for (var gi = 0; gi < 60 && !goalSide; gi++) {
        goalSide = global.SENJA_PHYSICS.stepBall(m2.ball);
      }
      check('goal detected right', goalSide === 'goal-right');
      global.SENJA_MATCH.onGoal(m2, goalSide);
      check('score increments', m2.score[0] === 1 || m2.score[1] === 1);
      check('goal phase', m2.phase === 'goal');
      check('goal event logged', m2.events.length === 1 && m2.events[0].scorer.length > 0);

      // 3. Aftertouch bends a flying shot sideways.
      var b = global.SENJA_PHYSICS.makeBall();
      global.SENJA_PHYSICS.kick(b, 600, 360, 0, 10, 0, 1);
      var y0 = b.y;
      for (var i = 0; i < 30; i++) global.SENJA_PHYSICS.stepBall(b);
      check('aftertouch bends', Math.abs(b.y - y0) > 2);

      // 4. A foul from behind is a free kick: wall forms, taker shoots,
      // play resumes. (AI taker, so no keys are needed to take it.)
      var m3 = global.SENJA_MATCH.makeMatch(global.SENJA_TEAMS.makeTeams(), global.SENJA_PHYSICS.makeBall());
      global.SENJA_MATCH.startMatch(m3);
      m3.phase = 'play';
      m3.clockMinutes = 30;
      global.SENJA_MATCH.awardFreeKick(m3, 1, 900, 330);
      check('freekick phase', m3.phase === 'freekick');
      check('freekick staged', m3.setPiece === 'freekick' && m3.freeKick && m3.freeKick.team === 1);
      var wallSet = [1, 2, 3].every(function (idx) {
        var w = m3.squads[0].players[idx];
        return Math.hypot(w.x - m3.ball.x, w.y - m3.ball.y) < 160;
      });
      check('wall of three forms', wallSet);
      var dummy = { keys: {}, shotCharge: 0, shotCharging: false, mouseX: 640, mouseY: 360, mouseDown: false };
      var shotsBefore = m3.stats.shots[1];
      for (var fi = 0; fi < 220 && m3.phase === 'freekick'; fi++) {
        global.SENJA_MATCH.update(m3, dummy, 1);
      }
      check('freekick taken, play resumes', m3.phase === 'play' && m3.setPiece === null && m3.freeKick === null);
      check('freekick shot counted', m3.stats.shots[1] === shotsBefore + 1);
    } catch (err) {
      failures.push('threw: ' + (err && err.message ? err.message : String(err)));
    }
    var text = failures.length === 0 ? 'SELFTEST PASS' : 'SELFTEST FAIL: ' + failures.join('; ');
    document.title = text;
    if (verdict) verdict.textContent = text;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
