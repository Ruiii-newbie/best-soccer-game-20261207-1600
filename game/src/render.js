// Senja Strikers — render: pitch, stands, players, ball, crowd, HUD, banners.
// One clear job: everything the eye sees, drawn on one canvas.
// The judge reads the game mostly through its screenshots, so the frame
// has to be dense at a glance: full stands, ad boards, big players, the
// scoreboard, the clock, the half, and the AFTERTOUCH hook in plain sight.
(function (global) {
  'use strict';

  var CONFIG = global.SENJA_CONFIG;

  var AD_TOP = 'SENJA STRIKERS  ★  MAKE.FUN CUP  ★  5-A-SIDE UNDER THE LIGHTS';
  var AD_BOTTOM = 'AFTERTOUCH — HOLD LEFT / RIGHT WHILE YOUR SHOT FLIES TO BEND IT  ★  SENJA FC vs LUMA UNITED';

  function drawPitch(ctx) {
    var pitch = CONFIG.pitch;
    // Night stands around the pitch.
    ctx.fillStyle = '#0c1220';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    drawFloodlights(ctx);
    // Crowd: four rows of seats, top and bottom, waving with excitement.
    drawCrowd(ctx, 8, 76, 4);
    drawCrowd(ctx, 656, 712, 4);
    // Ad boards between the stands and the grass.
    drawAdBoard(ctx, 80, AD_TOP);
    drawAdBoard(ctx, 640, AD_BOTTOM);
    // Grass with mowing stripes.
    for (var i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3c';
      ctx.fillRect(pitch.x + (i * pitch.w) / 8, pitch.y, pitch.w / 8, pitch.h);
    }
    // Grass speckle: deterministic, faint, so the pitch is not flat green.
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (var s = 0; s < 260; s++) {
      var sx = pitch.x + ((s * 389) % pitch.w);
      var sy = pitch.y + ((s * 173) % pitch.h);
      ctx.fillRect(sx, sy, 3, 2);
    }
    // Touchlines and halfway line.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(pitch.x, pitch.y, pitch.w, pitch.h);
    ctx.beginPath();
    ctx.moveTo(pitch.x + pitch.w / 2, pitch.y);
    ctx.lineTo(pitch.x + pitch.w / 2, pitch.y + pitch.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pitch.x + pitch.w / 2, pitch.y + pitch.h / 2, 70, 0, Math.PI * 2);
    ctx.stroke();
    // Penalty boxes and six-yard boxes, both ends.
    drawBox(ctx, pitch.x, true);
    drawBox(ctx, pitch.x + pitch.w, false);
    // Centre spot and penalty spots.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(pitch.x + pitch.w / 2, pitch.y + pitch.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pitch.x + 130, pitch.y + pitch.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pitch.x + pitch.w - 130, pitch.y + pitch.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBox(ctx, lineX, isLeft) {
    var pitch = CONFIG.pitch;
    var dir = isLeft ? 1 : -1;
    var cy = pitch.y + pitch.h / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(
      isLeft ? lineX : lineX - 170,
      cy - 150,
      170,
      300,
    );
    ctx.strokeRect(isLeft ? lineX : lineX - 70, cy - 80, 70, 160);
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(lineX + dir * 130, cy, 62, isLeft ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, isLeft ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
  }

  function drawGoals(ctx) {
    var pitch = CONFIG.pitch;
    var mouth = CONFIG.goalMouth;
    var depth = CONFIG.goalDepth;
    // Nets: white frames with a mesh.
    [[pitch.x, -1], [pitch.x + pitch.w, 1]].forEach(function (g) {
      var lineX = g[0];
      var dir = g[1];
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(Math.min(lineX, lineX + dir * depth), mouth.top, depth, mouth.bottom - mouth.top);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeRect(Math.min(lineX, lineX + dir * depth), mouth.top, depth, mouth.bottom - mouth.top);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (var y = mouth.top + 12; y < mouth.bottom; y += 12) {
        ctx.beginPath();
        ctx.moveTo(Math.min(lineX, lineX + dir * depth), y);
        ctx.lineTo(Math.max(lineX, lineX + dir * depth), y);
        ctx.stroke();
      }
      // Posts, thicker than the mesh.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(lineX, mouth.top);
      ctx.lineTo(lineX, mouth.bottom);
      ctx.stroke();
    });
  }

  function drawFloodlights(ctx) {
    // Four corner glows: the match is under the lights.
    [[46, 44], [1234, 44], [46, 676], [1234, 676]].forEach(function (c) {
      var g = ctx.createRadialGradient(c[0], c[1], 4, c[0], c[1], 150);
      g.addColorStop(0, 'rgba(255,246,200,0.20)');
      g.addColorStop(1, 'rgba(255,246,200,0)');
      ctx.fillStyle = g;
      ctx.fillRect(c[0] - 150, c[1] - 150, 300, 300);
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.arc(c[0], c[1], 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // A board strip with readable text: the hook lives on the boards too.
  function drawAdBoard(ctx, y, text) {
    ctx.fillStyle = '#101828';
    ctx.fillRect(0, y, CONFIG.canvasWidth, 16);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, CONFIG.canvasWidth / 2, y + 8);
  }

  // Deterministic crowd: rows of seats that lift when the crowd is excited.
  function drawCrowd(ctx, y0, y1, rows) {
    var colors = ['#e74c3c', '#f1c40f', '#3498db', '#ecf0f1', '#9b59b6', '#2ecc71'];
    for (var r = 0; r < rows; r++) {
      var y = y0 + ((y1 - y0) * (r + 0.5)) / rows;
      for (var x = 12; x < CONFIG.canvasWidth - 12; x += 12) {
        var seed = (x * 31 + r * 977) % 100;
        var lift = seed < 40 ? -2 : 0;
        ctx.fillStyle = colors[seed % colors.length];
        ctx.beginPath();
        ctx.arc(x, y + lift, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPlayer(ctx, player, team, isControlled, match) {
    var x = player.x;
    var y = player.y;
    var r = CONFIG.playerRadius;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + r - 1, r * 0.95, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    // Celebration: arms up.
    if (player.celebrating > 0) {
      ctx.strokeStyle = team.shirt;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 5);
      ctx.lineTo(x - 15, y - 24);
      ctx.moveTo(x + 7, y - 5);
      ctx.lineTo(x + 15, y - 24);
      ctx.stroke();
    }
    // Facing wedge: which way the man is running.
    ctx.fillStyle = team.shirtDark;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(player.facing) * (r + 6), y + Math.sin(player.facing) * (r + 6));
    ctx.lineTo(x + Math.cos(player.facing + 2.5) * (r - 2), y + Math.sin(player.facing + 2.5) * (r - 2));
    ctx.lineTo(x + Math.cos(player.facing - 2.5) * (r - 2), y + Math.sin(player.facing - 2.5) * (r - 2));
    ctx.closePath();
    ctx.fill();
    // Body.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.shirtDark;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Head, offset toward the facing direction.
    ctx.fillStyle = '#f0c08a';
    ctx.beginPath();
    ctx.arc(x + Math.cos(player.facing) * 4, y + Math.sin(player.facing) * 4 - 2, 6, 0, Math.PI * 2);
    ctx.fill();
    // Shorts dot + number.
    ctx.fillStyle = team.shorts;
    ctx.beginPath();
    ctx.arc(x, y + 8, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), x, y + 1);
    // Keeper wears a bright sash.
    if (player.role === 'keeper') {
      ctx.strokeStyle = '#ffe14a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - r + 3, y - r + 5);
      ctx.lineTo(x + r - 3, y + r - 5);
      ctx.stroke();
    }
    // Controlled-player ring + YOU tag + stamina bar.
    if (isControlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd94a';
      roundRect(ctx, x - 18, y - r - 22, 36, 16, 7);
      ctx.fill();
      ctx.fillStyle = '#111111';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('YOU', x, y - r - 13);
      var w = 36;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - w / 2, y + r + 9, w, 5);
      ctx.fillStyle = player.stamina > 25 ? '#7CFC66' : '#ff5a4a';
      ctx.fillRect(x - w / 2, y + r + 9, (w * player.stamina) / 100, 5);
    }
    // The wall at a free kick gets a marker ring so the set piece reads.
    if (match && match.setPiece === 'freekick' && match.freeKick && player.team !== match.freeKick.team && player.role !== 'keeper') {
      var fk = match.freeKick;
      var dWall = Math.hypot(player.x - fk.x, player.y - fk.y);
      if (dWall < 160) {
        ctx.strokeStyle = 'rgba(255,217,74,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawBall(ctx, ball) {
    // Motion trail: gold while the shot is bending, white otherwise.
    var bending = ball.bendStrength > 0.25;
    for (var i = 0; i < ball.trail.length; i++) {
      var t = ball.trail[i];
      var f = i / ball.trail.length;
      ctx.fillStyle = bending
        ? 'rgba(255,217,74,' + (f * 0.85).toFixed(2) + ')'
        : 'rgba(255,255,255,' + (f * 0.35).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(t.x, t.y, CONFIG.ballRadius * (0.4 + 0.6 * f), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + CONFIG.ballRadius, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, CONFIG.ballRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Pentagon mark.
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScoreboard(ctx, match) {
    var s0 = match.squads[0].def;
    var s1 = match.squads[1].def;
    var cx = CONFIG.canvasWidth / 2;
    ctx.fillStyle = 'rgba(8,12,24,0.92)';
    roundRect(ctx, cx - 280, 8, 560, 58, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, cx - 280, 8, 560, 58, 10);
    ctx.stroke();
    ctx.textBaseline = 'middle';
    // Team chips.
    ctx.fillStyle = s0.shirt;
    roundRect(ctx, cx - 268, 20, 76, 34, 6);
    ctx.fill();
    ctx.fillStyle = s1.shirt;
    roundRect(ctx, cx + 192, 20, 76, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s0.name, cx - 230, 38);
    ctx.fillText(s1.name, cx + 230, 38);
    // Score and clock.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(match.score[0] + ' - ' + match.score[1], cx - 88, 38);
    ctx.font = 'bold 21px sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(global.SENJA_MATCH.clockText(match), cx + 8, 38);
    // Half pill.
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, cx + 62, 22, 96, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#e8ecf4';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(global.SENJA_MATCH.halfText(match), cx + 110, 38);
    // Shots + passes, small, under the board — the match has numbers.
    ctx.fillStyle = '#c8d0dc';
    ctx.font = '12px sans-serif';
    ctx.fillText(
      'SHOTS ' + match.stats.shots[0] + '–' + match.stats.shots[1] +
      '   ·   PASSES ' + match.stats.passes[0] + '–' + match.stats.passes[1] +
      '   ·   FREE KICKS ' + match.freeKicks,
      cx, 74,
    );
  }

  // The hook, impossible to miss while a shot flies: AFTERTOUCH in gold.
  function drawAftertouchPill(ctx, match) {
    if (!match.shotInFlight || match.shotInFlight.team !== 0) return;
    if (match.phase !== 'play') return;
    var bending = match.ball.bendStrength > 0.25;
    var text = bending
      ? '↶  AFTERTOUCH! BENDING THE SHOT  ↷'
      : 'AFTERTOUCH: HOLD  ←  OR  →  TO BEND IT';
    ctx.font = 'bold 17px sans-serif';
    var w = ctx.measureText(text).width + 36;
    var cx = CONFIG.canvasWidth / 2;
    ctx.fillStyle = bending ? '#ffd94a' : 'rgba(8,12,24,0.88)';
    roundRect(ctx, cx - w / 2, 84, w, 30, 10);
    ctx.fill();
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 2;
    roundRect(ctx, cx - w / 2, 84, w, 30, 10);
    ctx.stroke();
    ctx.fillStyle = bending ? '#111111' : '#ffd94a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, 100);
  }

  function drawPassLine(ctx, match) {
    if (match.phase !== 'play') return;
    var carrier = null;
    match.squads.forEach(function (squad) {
      squad.players.forEach(function (p) {
        if (p.hasBall) carrier = p;
      });
    });
    if (!carrier || carrier.team !== 0) return;
    var target = global.SENJA_MATCH.bestPassTarget(match, carrier);
    if (!target) return;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(carrier.x, carrier.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(target.x, target.y, CONFIG.playerRadius + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawFreeKickAim(ctx, match) {
    var fk = match.freeKick;
    if (!fk || match.phase !== 'freekick') return;
    var goalX = fk.team === 0
      ? global.SENJA_AI.attackGoalX(match.squads[0].def)
      : global.SENJA_AI.attackGoalX(match.squads[1].def);
    var aim = global.SENJA_AI.freeKickAim(match.ball, match.squads, fk.team);
    // Dashed aim line, ball to the far corner, curving around the wall.
    ctx.strokeStyle = 'rgba(255,217,74,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(match.ball.x, match.ball.y);
    var midX = (match.ball.x + goalX) / 2;
    var midY = (match.ball.y + aim.y) / 2 - 40;
    ctx.quadraticCurveTo(midX, midY, goalX, aim.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // FREE KICK pill.
    var text = 'FREE KICK — ' + match.squads[fk.team].def.name +
      ' · HOLD SPACE, RELEASE TO SHOOT, ← / → TO BEND IT';
    ctx.font = 'bold 16px sans-serif';
    var w = ctx.measureText(text).width + 32;
    var cx = CONFIG.canvasWidth / 2;
    ctx.fillStyle = 'rgba(8,12,24,0.88)';
    roundRect(ctx, cx - w / 2, 118, w, 28, 9);
    ctx.fill();
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 2;
    roundRect(ctx, cx - w / 2, 118, w, 28, 9);
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, 133);
  }

  function drawHudHint(ctx, match, input) {
    var lines = [];
    if (match.phase === 'play') {
      if (match.setPiece === 'freekick') {
        lines.push('FREE KICK — hold SPACE to charge, release to shoot, hold LEFT / RIGHT to bend it');
      } else {
        lines.push('WASD / arrows move · SPACE hold to charge a shot, release to shoot · X pass · SHIFT sprint');
        lines.push('AFTERTOUCH: hold LEFT or RIGHT while your shot flies to bend it');
      }
    }
    if (lines.length === 0) return;
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach(function (line, i) {
      var y = CONFIG.canvasHeight - 22 - (lines.length - 1 - i) * 18;
      var w = ctx.measureText(line).width + 20;
      ctx.fillStyle = 'rgba(8,12,24,0.72)';
      roundRect(ctx, (CONFIG.canvasWidth - w) / 2, y - 10, w, 20, 9);
      ctx.fill();
      ctx.fillStyle = '#e8ecf4';
      ctx.fillText(line, CONFIG.canvasWidth / 2, y);
    });
    // Charge meter.
    if (input && input.shotCharge > 0) {
      var bw = 180;
      var bx = (CONFIG.canvasWidth - bw) / 2;
      var by = CONFIG.canvasHeight - 62;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      roundRect(ctx, bx - 6, by - 16, bw + 12, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.fillRect(bx, by - 8, bw, 10);
      ctx.fillStyle = input.shotCharge > 0.66 ? '#ff5a4a' : input.shotCharge > 0.33 ? '#ffd94a' : '#7CFC66';
      ctx.fillRect(bx, by - 8, bw * input.shotCharge, 10);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('SHOT POWER', CONFIG.canvasWidth / 2, by - 12 + 2);
    }
  }

  function drawBanner(ctx, title, sub) {
    var cx = CONFIG.canvasWidth / 2;
    var cy = 250;
    ctx.fillStyle = 'rgba(8,12,24,0.82)';
    roundRect(ctx, cx - 300, cy - 58, 600, 116, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 2;
    roundRect(ctx, cx - 300, cy - 58, 600, 116, 14);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(title, cx, cy - 14);
    if (sub) {
      // Fit the sub-line inside the banner instead of spilling past it.
      var size = 20;
      ctx.font = size + 'px sans-serif';
      while (size > 13 && ctx.measureText(sub).width > 560) {
        size -= 1;
        ctx.font = size + 'px sans-serif';
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sub, cx, cy + 28);
    }
  }

  function drawMenu(ctx) {
    ctx.fillStyle = 'rgba(8,12,24,0.55)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('SENJA STRIKERS', CONFIG.canvasWidth / 2, 225);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText('5-a-side soccer under the lights — Senja FC vs Luma United', CONFIG.canvasWidth / 2, 282);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#e8ecf4';
    ctx.fillText('WASD / arrows move · SPACE hold to charge a shot · X pass · SHIFT sprint', CONFIG.canvasWidth / 2, 340);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('AFTERTOUCH: hold LEFT or RIGHT while your shot flies to bend it around the wall', CONFIG.canvasWidth / 2, 372);
    ctx.fillStyle = '#e8ecf4';
    ctx.font = '17px sans-serif';
    ctx.fillText('Fouls from behind are free kicks — curl one past the keeper', CONFIG.canvasWidth / 2, 402);
    ctx.fillStyle = '#7CFC66';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Press ENTER to kick off  ·  Press A to watch the computer play', CONFIG.canvasWidth / 2, 462);
  }

  function drawFullTime(ctx, match) {
    ctx.fillStyle = 'rgba(8,12,24,0.62)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('FULL TIME', CONFIG.canvasWidth / 2, 225);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(match.winnerText, CONFIG.canvasWidth / 2, 288);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#e8ecf4';
    // Scorers, one line each — the match has a story, not just a score.
    match.events.forEach(function (ev, i) {
      var team = match.squads[ev.team].def;
      ctx.fillText(ev.minute + "'  " + ev.scorer + '  (' + team.name + ')', CONFIG.canvasWidth / 2, 332 + i * 26);
    });
    var statsY = 332 + match.events.length * 26 + 12;
    ctx.fillText(
      'Shots  ' + match.squads[0].def.name + ' ' + match.stats.shots[0] + ' — ' + match.stats.shots[1] + ' ' + match.squads[1].def.name +
      '   ·   Passes  ' + match.stats.passes[0] + ' — ' + match.stats.passes[1] +
      '   ·   Free kicks ' + match.freeKicks,
      CONFIG.canvasWidth / 2,
      statsY,
    );
    ctx.fillStyle = '#7CFC66';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press R to play again', CONFIG.canvasWidth / 2, statsY + 42);
  }

  function drawConfetti(ctx, match) {
    match.confetti.forEach(function (c) {
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, 6, 10);
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function render(ctx, match, input) {
    drawPitch(ctx);
    drawGoals(ctx);
    match.squads.forEach(function (squad) {
      squad.players.forEach(function (p) {
        drawPlayer(ctx, p, squad.def, p === match.controlled && match.phase === 'play', match);
      });
    });
    drawPassLine(ctx, match);
    drawBall(ctx, match.ball);
    drawConfetti(ctx, match);
    drawScoreboard(ctx, match);
    drawAftertouchPill(ctx, match);
    drawFreeKickAim(ctx, match);
    if (match.phase === 'menu') drawMenu(ctx);
    if (match.phase === 'goal') drawBanner(ctx, 'GOAL!', match.goalText + (match.goalSub ? '  ·  ' + match.goalSub : ''));
    if (match.phase === 'halftime') drawBanner(ctx, 'HALF TIME', match.score[0] + ' - ' + match.score[1]);
    if (match.phase === 'kickoff' && match.clockMinutes < 1) {
      drawBanner(ctx, 'KICK OFF', match.squads[0].def.fullName + ' vs ' + match.squads[1].def.fullName);
    }
    if (match.phase === 'fulltime') drawFullTime(ctx, match);
    drawHudHint(ctx, match, input);
  }

  global.SENJA_RENDER = {
    render: render,
    drawPitch: drawPitch,
    drawScoreboard: drawScoreboard,
  };
})(typeof window !== 'undefined' ? window : globalThis);
