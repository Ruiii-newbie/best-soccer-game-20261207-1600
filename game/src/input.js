// Senja Strikers — input: keyboard and mouse, with shot charging.
// One clear job: turn keys and clicks into player intentions.
// The autopilot (capture.js) drives the same object by writing its keys,
// so a computer-played match exercises the exact input path a human uses.
(function (global) {
  'use strict';

  function makeInput(canvas) {
    var keys = {};
    var input = {
      keys: keys,
      // Shot charging: held while Space is down, 0..1.
      shotCharge: 0,
      shotCharging: false,
      // Mouse aim: the last pointer position in canvas pixels.
      mouseX: 0,
      mouseY: 0,
      mouseDown: false,
    };

    function keyOf(e) {
      return e.key.length === 1 ? e.key.toLowerCase() : e.key;
    }

    window.addEventListener('keydown', function (e) {
      var k = keyOf(e);
      if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(k) !== -1) {
        e.preventDefault();
      }
      if (!keys[k]) {
        keys[k] = true;
        if (k === ' ') input.shotCharging = true;
      }
    });
    window.addEventListener('keyup', function (e) {
      var k = keyOf(e);
      keys[k] = false;
      if (k === ' ') input.shotCharging = false;
    });
    window.addEventListener('blur', function () {
      Object.keys(keys).forEach(function (k) {
        keys[k] = false;
      });
      input.shotCharging = false;
      input.mouseDown = false;
    });

    function pointerPos(e) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      };
    }
    canvas.addEventListener('mousemove', function (e) {
      var p = pointerPos(e);
      input.mouseX = p.x;
      input.mouseY = p.y;
    });
    canvas.addEventListener('mousedown', function (e) {
      var p = pointerPos(e);
      input.mouseX = p.x;
      input.mouseY = p.y;
      input.mouseDown = true;
    });
    window.addEventListener('mouseup', function () {
      input.mouseDown = false;
    });

    return input;
  }

  // Movement vector from WASD or arrows, normalised.
  function moveVector(input) {
    var x = 0;
    var y = 0;
    var k = input.keys;
    if (k['a'] || k['ArrowLeft']) x -= 1;
    if (k['d'] || k['ArrowRight']) x += 1;
    if (k['w'] || k['ArrowUp']) y -= 1;
    if (k['s'] || k['ArrowDown']) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    var len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  function sprintHeld(input) {
    return !!input.keys['Shift'];
  }

  function passPressed(input) {
    return !!input.keys['x'];
  }

  // Aftertouch direction held right now: -1, 0 or 1 (left/right keys).
  // While a shot flies the carrier is not being moved, so the same keys
  // that steer a man steer the ball instead.
  function bendDirection(input) {
    var k = input.keys;
    var left = k['ArrowLeft'] || k['a'];
    var right = k['ArrowRight'] || k['d'];
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  global.SENJA_INPUT = {
    makeInput: makeInput,
    moveVector: moveVector,
    sprintHeld: sprintHeld,
    passPressed: passPressed,
    bendDirection: bendDirection,
  };
})(typeof window !== 'undefined' ? window : globalThis);
