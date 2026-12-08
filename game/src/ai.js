// Senja Strikers — AI: chasing, supporting, pressing, keeping, set pieces.
// One clear job: where each computer-controlled player runs to, and where
// a free-kick taker aims.
(function (global) {
  'use strict';

  var CONFIG = global.SENJA_CONFIG;

  function distance(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  // The goal this team defends (its own goal line x).
  function ownGoalX(team) {
    var pitch = CONFIG.pitch;
    return team.attackRight ? pitch.x : pitch.x + pitch.w;
  }

  // The goal this team attacks.
  function attackGoalX(team) {
    var pitch = CONFIG.pitch;
    return team.attackRight ? pitch.x + pitch.w : pitch.x;
  }

  // Nearest player of a squad to a point.
  function nearestTo(players, x, y) {
    var best = null;
    var bestD = Infinity;
    players.forEach(function (p) {
      var d = distance(p.x, p.y, x, y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    });
    return { player: best, distance: bestD };
  }

  // Where a free-kick taker aims: the corner far from the keeper, with a
  // bend toward that corner so the ball curls around the wall.
  function freeKickAim(ball, squads, attackingTeam) {
    var pitch = CONFIG.pitch;
    var mouth = CONFIG.goalMouth;
    var goalX = attackGoalX(squads[attackingTeam].def);
    var keeper = squads[1 - attackingTeam].players[0];
    var cy = pitch.y + pitch.h / 2;
    var farCornerY = keeper.y > cy ? mouth.top + 26 : mouth.bottom - 26;
    // Bend toward the corner: for a shot flying right, +1 bends down (+y).
    var flyingRight = goalX > ball.x;
    var bendDown = farCornerY > ball.y;
    var bend = flyingRight === bendDown ? 1 : -1;
    return { x: goalX, y: farCornerY, bend: bend * 0.7 };
  }

  // Decide a movement target for one AI player.
  // Returns { x, y, sprint } — the spot to run toward.
  function decideMove(player, team, squads, ball, state) {
    var pitch = CONFIG.pitch;
    var mouth = CONFIG.goalMouth;
    var home = global.SENJA_TEAMS.homeSpot(player, team);
    var mySquad = squads[player.team];
    var myGoalX = ownGoalX(team);
    var atkGoalX = attackGoalX(team);
    var ballMovingToUs = ball.vx !== 0 && ((atkGoalX > myGoalX) === (ball.vx < 0));

    // Keeper: hold the line, shuffle with the ball, dive out when it is close.
    if (player.role === 'keeper') {
      var guardX = myGoalX + (team.attackRight ? CONFIG.keeperLineOffset : -CONFIG.keeperLineOffset);
      var guardY = pitch.y + pitch.h / 2 + (ball.y - (pitch.y + pitch.h / 2)) * 0.45;
      guardY = Math.max(mouth.top - 30, Math.min(mouth.bottom + 30, guardY));
      var dBall = distance(player.x, player.y, ball.x, ball.y);
      if (dBall < CONFIG.keeperReactRadius && Math.abs(ball.x - myGoalX) < 260) {
        return { x: ball.x, y: ball.y, sprint: true };
      }
      return { x: guardX, y: guardY, sprint: false };
    }

    var chase = nearestTo(mySquad.players, ball.x, ball.y);
    var weHaveBall = ball.lastTouch === player.team && state.possessionTeam === player.team;
    var ballLoose = Math.hypot(ball.vx, ball.vy) > 1.5;

    // We have the ball: the carrier's teammates push up into space.
    if (weHaveBall) {
      if (player.hasBall) return { x: atkGoalX, y: ball.y, sprint: false };
      var push = home;
      var ahead = team.attackRight ? 90 : -90;
      return {
        x: Math.max(pitch.x + 20, Math.min(pitch.x + pitch.w - 20, push.x + ahead)),
        y: push.y + (ball.y > pitch.y + pitch.h / 2 ? -60 : 60),
        sprint: false,
      };
    }

    // Nearest outfielder chases a loose or enemy ball.
    if (chase.player === player && (ballLoose || distance(player.x, player.y, ball.x, ball.y) < CONFIG.aiChaseRadius)) {
      var foeHas = state.possessionTeam === 1 - player.team;
      return { x: ball.x, y: ball.y, sprint: foeHas || ballMovingToUs };
    }

    // Everyone else: hold shape, shifted toward the ball, goal-side.
    var shiftX = (ball.x - (pitch.x + pitch.w / 2)) * 0.22;
    var shiftY = (ball.y - (pitch.y + pitch.h / 2)) * 0.3;
    var tx = home.x + shiftX;
    // Stay goal-side of the ball when defending.
    if (state.possessionTeam === 1 - player.team) {
      var goalSide = team.attackRight
        ? Math.min(tx, ball.x - 40)
        : Math.max(tx, ball.x + 40);
      tx = goalSide;
    }
    tx = Math.max(pitch.x + 16, Math.min(pitch.x + pitch.w - 16, tx));
    var ty = Math.max(pitch.y + 16, Math.min(pitch.y + pitch.h - 16, home.y + shiftY));
    return { x: tx, y: ty, sprint: false };
  }

  // Move a player toward a target at its speed; returns true when arrived.
  function runToward(player, target, speed) {
    var dx = target.x - player.x;
    var dy = target.y - player.y;
    var d = Math.hypot(dx, dy);
    if (d < 2) return true;
    var step = Math.min(speed, d);
    player.x += (dx / d) * step;
    player.y += (dy / d) * step;
    player.facing = Math.atan2(dy, dx);
    return false;
  }

  global.SENJA_AI = {
    decideMove: decideMove,
    runToward: runToward,
    nearestTo: nearestTo,
    ownGoalX: ownGoalX,
    attackGoalX: attackGoalX,
    freeKickAim: freeKickAim,
    distance: distance,
  };
})(typeof window !== 'undefined' ? window : globalThis);
