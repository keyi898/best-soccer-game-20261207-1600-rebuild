// crowd.js — the stands: rows of supporters around the pitch who sway,
// wave flags, and jump to their feet cheering when a goal goes in.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  var SHIRT_COLOURS = ['#e74c3c', '#f5f5f5', '#f1c40f', '#3498db', '#9b59b6', '#1abc9c', '#e67e22', '#fd79a8'];

  function makeCrowd(pitch, cfg) {
    var fans = [];
    var rows = cfg.crowdRows;
    // Fans line the top and bottom stands, and the corners behind each goal.
    for (var row = 0; row < rows; row++) {
      var topY = pitch.y - 26 - row * 18;
      var botY = pitch.y + pitch.h + 26 + row * 18;
      for (var x = pitch.x + 14; x < pitch.x + pitch.w - 10; x += 17) {
        fans.push(makeFan(x + rand(-4, 4), topY + rand(-3, 3)));
        fans.push(makeFan(x + rand(-4, 4), botY + rand(-3, 3)));
      }
    }
    // End stands behind the goals.
    for (var r2 = 0; r2 < rows; r2++) {
      var leftX = pitch.x - 26 - r2 * 18;
      var rightX = pitch.x + pitch.w + 26 + r2 * 18;
      for (var y = pitch.y + 40; y < pitch.y + pitch.h - 30; y += 17) {
        fans.push(makeFan(leftX + rand(-3, 3), y + rand(-4, 4)));
        fans.push(makeFan(rightX + rand(-3, 3), y + rand(-4, 4)));
      }
    }
    return { fans: fans, excite: 0, wavePhase: 0 };
  }

  function makeFan(x, y) {
    return {
      x: x, y: y,
      colour: SHIRT_COLOURS[(Math.random() * SHIRT_COLOURS.length) | 0],
      phase: Math.random() * Math.PI * 2,
      jump: 0,                 // current jump height while cheering
      hasFlag: Math.random() < 0.06
    };
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  // A goal sets the crowd off: excite counts down from the configured time.
  function cheer(crowd, cfg) {
    crowd.excite = cfg.crowdExciteSeconds;
  }

  function update(crowd, dt, time) {
    if (crowd.excite > 0) crowd.excite = Math.max(0, crowd.excite - dt);
    crowd.wavePhase += dt * 1.4;
    var cheering = crowd.excite > 0;
    crowd.fans.forEach(function (f) {
      // Idle sway, plus a big jump while the crowd celebrates.
      var sway = Math.sin(time * 2 + f.phase) * 1.5;
      if (cheering) {
        var beat = Math.sin(time * 9 + f.phase);
        f.jump = Math.max(0, beat) * 9;
      } else {
        f.jump = Math.max(0, f.jump - dt * 30);
      }
      f.drawY = f.y - f.jump + sway * 0.3;
      f.sway = sway;
    });
  }

  function draw(ctx, crowd) {
    crowd.fans.forEach(function (f) {
      var y = f.drawY !== undefined ? f.drawY : f.y;
      // Body.
      ctx.fillStyle = f.colour;
      ctx.beginPath();
      ctx.arc(f.x, y, 4.6, 0, Math.PI * 2);
      ctx.fill();
      // Head.
      ctx.fillStyle = '#f2c89b';
      ctx.beginPath();
      ctx.arc(f.x, y - 6, 2.6, 0, Math.PI * 2);
      ctx.fill();
      // A few flags wave above the stands.
      if (f.hasFlag) {
        var wave = Math.sin(crowd.wavePhase * 2 + f.phase) * 4;
        ctx.strokeStyle = '#8a8f98';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(f.x, y - 8); ctx.lineTo(f.x, y - 18); ctx.stroke();
        ctx.fillStyle = f.colour;
        ctx.beginPath();
        ctx.moveTo(f.x, y - 18);
        ctx.lineTo(f.x + 9, y - 15 + wave * 0.4);
        ctx.lineTo(f.x, y - 12);
        ctx.closePath();
        ctx.fill();
      }
    });
  }

  SOCCER.makeCrowd = makeCrowd;
  SOCCER.cheerCrowd = cheer;
  SOCCER.updateCrowd = update;
  SOCCER.drawCrowd = draw;
})();
