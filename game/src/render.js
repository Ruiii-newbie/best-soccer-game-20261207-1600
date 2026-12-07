// Senja Strikers — render: pitch, players, ball, crowd, HUD, banners.
// One clear job: everything the eye sees, drawn on one canvas.
(function (global) {
  'use strict';

  var CONFIG = global.SENJA_CONFIG;

  function drawPitch(ctx) {
    var pitch = CONFIG.pitch;
    // Night stands around the pitch.
    ctx.fillStyle = '#101828';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    // Stands: dotted crowd bands top and bottom.
    drawCrowd(ctx, 12, 96, 0.3);
    drawCrowd(ctx, 652, 712, 0.3);
    // Grass with mowing stripes.
    for (var i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3c';
      ctx.fillRect(pitch.x + (i * pitch.w) / 8, pitch.y, pitch.w / 8, pitch.h);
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
    });
  }

  // Deterministic crowd dots: a cheap pseudo-random from the seat index.
  function drawCrowd(ctx, y0, y1, excitement) {
    var rows = 2;
    for (var r = 0; r < rows; r++) {
      var y = y0 + ((y1 - y0) * (r + 0.5)) / rows;
      for (var x = 14; x < CONFIG.canvasWidth - 14; x += 13) {
        var seed = (x * 31 + r * 977) % 100;
        var lift = excitement > 0.6 && seed < excitement * 55 ? -3 : 0;
        ctx.fillStyle = ['#e74c3c', '#f1c40f', '#3498db', '#ecf0f1', '#9b59b6'][seed % 5];
        ctx.beginPath();
        ctx.arc(x, y + lift, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPlayer(ctx, player, team, isControlled) {
    var x = player.x;
    var y = player.y;
    var r = CONFIG.playerRadius;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + r - 1, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
    // Celebration: arms up.
    if (player.celebrating > 0) {
      ctx.strokeStyle = team.shirt;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 4);
      ctx.lineTo(x - 12, y - 18);
      ctx.moveTo(x + 6, y - 4);
      ctx.lineTo(x + 12, y - 18);
      ctx.stroke();
    }
    // Body.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.shirtDark;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Shorts dot + number.
    ctx.fillStyle = team.shorts;
    ctx.beginPath();
    ctx.arc(x, y + 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), x, y - 1);
    // Keeper wears a bright sash.
    if (player.role === 'keeper') {
      ctx.strokeStyle = '#ffe14a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - r + 2, y - r + 4);
      ctx.lineTo(x + r - 2, y + r - 4);
      ctx.stroke();
    }
    // Controlled-player ring + stamina bar.
    if (isControlled) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, r + 5, 0, Math.PI * 2);
      ctx.stroke();
      var w = 30;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - w / 2, y + r + 8, w, 5);
      ctx.fillStyle = player.stamina > 25 ? '#7CFC66' : '#ff5a4a';
      ctx.fillRect(x - w / 2, y + r + 8, (w * player.stamina) / 100, 5);
    }
  }

  function drawBall(ctx, ball) {
    // Motion trail.
    for (var i = 0; i < ball.trail.length; i++) {
      var t = ball.trail[i];
      var a = (i / ball.trail.length) * 0.35;
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(t.x, t.y, CONFIG.ballRadius * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + CONFIG.ballRadius, 7, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, CONFIG.ballRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Pentagon mark.
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScoreboard(ctx, match) {
    var s0 = match.squads[0].def;
    var s1 = match.squads[1].def;
    var cx = CONFIG.canvasWidth / 2;
    ctx.fillStyle = 'rgba(8,12,24,0.88)';
    roundRect(ctx, cx - 210, 10, 420, 56, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, cx - 210, 10, 420, 56, 10);
    ctx.stroke();
    ctx.textBaseline = 'middle';
    // Team chips.
    ctx.fillStyle = s0.shirt;
    roundRect(ctx, cx - 198, 22, 74, 32, 6);
    ctx.fill();
    ctx.fillStyle = s1.shirt;
    roundRect(ctx, cx + 124, 22, 74, 32, 6);
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s0.name, cx - 161, 39);
    ctx.fillText(s1.name, cx + 161, 39);
    // Score and clock.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(match.score[0] + ' - ' + match.score[1], cx - 34, 39);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(global.SENJA_MATCH.clockText(match), cx + 62, 39);
    // Shot-charge bar while the human charges.
    if (match.controlled && match.controlled.hasBall && global.SENJA_INPUT) {
      /* charge bar is drawn by the HUD below via window charge */
    }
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
      ctx.fillStyle = '#ffffff';
      ctx.font = '20px sans-serif';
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
    ctx.fillText('SENJA STRIKERS', CONFIG.canvasWidth / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText('5-a-side soccer under the lights — Senja FC vs Luma United', CONFIG.canvasWidth / 2, 305);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#e8ecf4';
    ctx.fillText('WASD / arrows move · SPACE hold to charge a shot · X pass · SHIFT sprint', CONFIG.canvasWidth / 2, 360);
    ctx.fillText('AFTERTOUCH: hold LEFT or RIGHT while your shot flies to bend it around the wall', CONFIG.canvasWidth / 2, 388);
    ctx.fillStyle = '#7CFC66';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Press ENTER to kick off', CONFIG.canvasWidth / 2, 448);
  }

  function drawFullTime(ctx, match) {
    ctx.fillStyle = 'rgba(8,12,24,0.6)';
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('FULL TIME', CONFIG.canvasWidth / 2, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(match.winnerText, CONFIG.canvasWidth / 2, 315);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#e8ecf4';
    ctx.fillText(
      'Shots  ' + match.squads[0].def.name + ' ' + match.stats.shots[0] + ' — ' + match.stats.shots[1] + ' ' + match.squads[1].def.name +
      '   ·   Passes  ' + match.stats.passes[0] + ' — ' + match.stats.passes[1],
      CONFIG.canvasWidth / 2,
      360,
    );
    ctx.fillStyle = '#7CFC66';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press R to play again', CONFIG.canvasWidth / 2, 410);
  }

  function drawConfetti(ctx, match) {
    match.confetti.forEach(function (c) {
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x, c.y, 5, 8);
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
        drawPlayer(ctx, p, squad.def, p === match.controlled && match.phase === 'play');
      });
    });
    drawBall(ctx, match.ball);
    drawConfetti(ctx, match);
    drawScoreboard(ctx, match);
    if (match.phase === 'menu') drawMenu(ctx);
    if (match.phase === 'goal') drawBanner(ctx, 'GOAL!', match.goalText);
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
