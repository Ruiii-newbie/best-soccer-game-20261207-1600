// Senja Strikers — ball physics: flight, friction, bounces, goals, curve.
// One clear job: how the ball moves and when it counts as a goal.
(function (global) {
  'use strict';

  var CONFIG = global.SENJA_CONFIG;

  function makeBall() {
    return {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      // Aftertouch: set by the shooter while the ball flies.
      bend: 0, // -1 (left) .. 1 (right), sideways bend of the shot
      bendStrength: 0,
      lastTouch: -1, // team index that last touched the ball
      trail: [], // recent positions, for the motion trail
    };
  }

  function centerBall(ball) {
    var pitch = CONFIG.pitch;
    ball.x = pitch.x + pitch.w / 2;
    ball.y = pitch.y + pitch.h / 2;
    ball.vx = 0;
    ball.vy = 0;
    ball.bend = 0;
    ball.bendStrength = 0;
    ball.trail.length = 0;
  }

  function clampSpeed(ball) {
    var speed = Math.hypot(ball.vx, ball.vy);
    if (speed > CONFIG.ballMaxSpeed) {
      ball.vx = (ball.vx / speed) * CONFIG.ballMaxSpeed;
      ball.vy = (ball.vy / speed) * CONFIG.ballMaxSpeed;
    }
  }

  // One physics step. Returns 'goal-left' | 'goal-right' | null.
  // A goal counts when the ball crosses a goal line inside the mouth.
  function stepBall(ball) {
    var pitch = CONFIG.pitch;
    var mouth = CONFIG.goalMouth;
    var r = CONFIG.ballRadius;

    // Aftertouch bends a flying shot sideways; it fades as the ball slows.
    if (ball.bend !== 0 && ball.bendStrength > 0.02) {
      var speed = Math.hypot(ball.vx, ball.vy) || 1;
      var px = -ball.vy / speed; // perpendicular unit vector
      var py = ball.vx / speed;
      ball.vx += px * ball.bend * CONFIG.aftertouchAccel * ball.bendStrength;
      ball.vy += py * ball.bend * CONFIG.aftertouchAccel * ball.bendStrength;
      ball.bendStrength *= CONFIG.aftertouchDecay;
      clampSpeed(ball);
    }

    ball.x += ball.vx;
    ball.y += ball.vy;
    ball.vx *= CONFIG.ballFriction;
    ball.vy *= CONFIG.ballFriction;
    if (Math.hypot(ball.vx, ball.vy) < 0.08) {
      ball.vx = 0;
      ball.vy = 0;
      ball.bendStrength = 0;
    }

    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 16) ball.trail.shift();

    var top = pitch.y + r;
    var bottom = pitch.y + pitch.h - r;
    if (ball.y < top) {
      ball.y = top;
      ball.vy = Math.abs(ball.vy) * 0.7;
    }
    if (ball.y > bottom) {
      ball.y = bottom;
      ball.vy = -Math.abs(ball.vy) * 0.7;
    }

    var leftLine = pitch.x;
    var rightLine = pitch.x + pitch.w;
    // In the mouth: the ball may cross the line into the net.
    if (ball.y > mouth.top && ball.y < mouth.bottom) {
      if (ball.x < leftLine - CONFIG.goalDepth) return 'goal-left';
      if (ball.x > rightLine + CONFIG.goalDepth) return 'goal-right';
      if (ball.x < leftLine + r) {
        // Inside the goal frame: let it travel into the net, slow it down.
        ball.vx *= 0.94;
      }
      if (ball.x > rightLine - r) {
        ball.vx *= 0.94;
      }
      return null;
    }
    // Outside the mouth: the goal line is a wall, with the posts as bounce points.
    if (ball.x < leftLine + r) {
      ball.x = leftLine + r;
      ball.vx = Math.abs(ball.vx) * 0.72;
    }
    if (ball.x > rightLine - r) {
      ball.x = rightLine - r;
      ball.vx = -Math.abs(ball.vx) * 0.72;
    }
    return null;
  }

  // Kick the ball from (x, y) toward an angle with a given speed.
  // bend: -1..1, applied from the kick; 0 means a straight ball.
  function kick(ball, x, y, angle, speed, teamIndex, bend) {
    ball.x = x;
    ball.y = y;
    ball.vx = Math.cos(angle) * speed;
    ball.vy = Math.sin(angle) * speed;
    ball.lastTouch = teamIndex;
    ball.bend = bend || 0;
    ball.bendStrength = bend ? 1 : 0;
    clampSpeed(ball);
  }

  global.SENJA_PHYSICS = {
    makeBall: makeBall,
    centerBall: centerBall,
    stepBall: stepBall,
    kick: kick,
  };
})(typeof window !== 'undefined' ? window : globalThis);
