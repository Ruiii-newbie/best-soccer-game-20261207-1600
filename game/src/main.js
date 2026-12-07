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
    var shot = params.get('shot');
    if (shot) {
      // A staged screenshot: pose the match, then hold it still.
      global.SENJA_SHOTS.stageShot(match, shot);
      match._staged = true;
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
        if (!match._staged) {
          global.SENJA_MATCH.update(match, input, 1);
        }
      }
      global.SENJA_RENDER.render(ctx, match, input);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Headless end-to-end check (?selftest=1): play a whole match with both
  // teams on AI, then report whether it reached full time. Runs synchronously
  // so a headless dump of the page shows the verdict in the title.
  function runSelfTest(match, input) {
    var verdict = document.getElementById('selftest');
    var failures = [];
    function check(name, ok) {
      if (!ok) failures.push(name);
    }
    try {
      // 1. A full match, both teams AI-driven, must reach full time.
      global.SENJA_MATCH.startMatch(match);
      var frames = 0;
      var goalsSeen = 0;
      var lastScore = 0;
      // Drive the human side with a dummy input so no keys are needed.
      var dummy = { keys: {}, shotCharge: 0, shotCharging: false, mouseX: 640, mouseY: 360, mouseDown: false };
      while (match.phase !== 'fulltime' && frames < 60 * 400) {
        // Let the AI play the human side too: move the controlled player by AI.
        if (match.phase === 'play' && match.controlled) {
          var target = global.SENJA_AI.decideMove(
            match.controlled,
            match.squads[0].def,
            match.squads,
            match.ball,
            match,
          );
          global.SENJA_AI.runToward(match.controlled, target, 2.7);
        }
        global.SENJA_MATCH.update(match, dummy, 1);
        var total = match.score[0] + match.score[1];
        if (total > lastScore) {
          goalsSeen += total - lastScore;
          lastScore = total;
        }
        frames += 1;
      }
      check('reaches fulltime', match.phase === 'fulltime');
      check('clock at 90', Math.floor(match.clockMinutes) >= 90);
      check('frames under 400s', frames < 60 * 400);
      check('no NaN in ball', Number.isFinite(match.ball.x) && Number.isFinite(match.ball.y));

      // 2. Goal detection: a ball driven into the right-hand mouth must count.
      var m2 = global.SENJA_MATCH.makeMatch(global.SENJA_TEAMS.makeTeams(), global.SENJA_PHYSICS.makeBall());
      global.SENJA_MATCH.startMatch(m2);
      m2.phase = 'play';
      m2.ball.x = 1215;
      m2.ball.y = 360;
      m2.ball.vx = 6;
      m2.ball.vy = 0;
      var result = null;
      for (var gi = 0; gi < 60 && !result; gi++) {
        result = global.SENJA_PHYSICS.stepBall(m2.ball);
      }
      check('goal detected right', result === 'goal-right');
      global.SENJA_MATCH.onGoal(m2, result);
      check('score increments', m2.score[0] === 1 || m2.score[1] === 1);
      check('goal phase', m2.phase === 'goal');

      // 3. Aftertouch bends a flying shot sideways.
      var b = global.SENJA_PHYSICS.makeBall();
      global.SENJA_PHYSICS.kick(b, 600, 360, 0, 10, 0, 1);
      var y0 = b.y;
      for (var i = 0; i < 30; i++) global.SENJA_PHYSICS.stepBall(b);
      check('aftertouch bends', Math.abs(b.y - y0) > 2);

      // 4. Every staged screenshot scene poses without throwing.
      var names = ['cover', 'goal', 'setpiece', 'fulltime'];
      names.forEach(function (name) {
        var m3 = global.SENJA_MATCH.makeMatch(global.SENJA_TEAMS.makeTeams(), global.SENJA_PHYSICS.makeBall());
        check('stage ' + name, global.SENJA_SHOTS.stageShot(m3, name) === true);
        check('stage ' + name + ' phase', ['play', 'goal', 'fulltime'].indexOf(m3.phase) !== -1);
      });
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
