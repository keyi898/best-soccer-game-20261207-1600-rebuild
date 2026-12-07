// pitch.js — the ground itself: striped grass, every marked line (touchline,
// halfway line, centre circle and spot, penalty boxes and arcs, corner arcs),
// the two goals with nets, and the pass-trail that shows a pass travelling.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  function drawPitch(ctx, pitch, cfg) {
    var x = pitch.x, y = pitch.y, w = pitch.w, h = pitch.h;
    var cx = x + w / 2, cy = y + h / 2;

    // Grass: alternating mowing stripes.
    var stripes = 11;
    for (var i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f8f4e' : '#2a8347';
      ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
    }
    // Soft vignette so the middle reads brighter than the edges.
    var glow = ctx.createRadialGradient(cx, cy, 80, cx, cy, w * 0.62);
    glow.addColorStop(0, 'rgba(255,255,255,0.05)');
    glow.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';

    // Outer boundary.
    ctx.strokeRect(x, y, w, h);
    // Halfway line.
    ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y + h); ctx.stroke();
    // Centre circle and spot.
    ctx.beginPath(); ctx.arc(cx, cy, 82, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();

    // Penalty boxes, six-yard boxes, penalty spots and arcs, both ends.
    drawEnd(ctx, x, y, w, h, 1);   // left end
    drawEnd(ctx, x, y, w, h, -1);  // right end

    // Corner arcs.
    var r = 16;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + w, y, r, Math.PI / 2, Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y + h, r, -Math.PI / 2, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + w, y + h, r, Math.PI, Math.PI * 1.5); ctx.stroke();
  }

  function drawEnd(ctx, x, y, w, h, dir) {
    var cy = y + h / 2;
    var ex = dir === 1 ? x : x + w; // the goal line of this end
    var boxD = 150, boxH = 330;     // penalty box depth / height
    var sixD = 62, sixH = 190;      // six-yard box
    ctx.strokeRect(dir === 1 ? ex : ex - boxD, cy - boxH / 2, boxD, boxH);
    ctx.strokeRect(dir === 1 ? ex : ex - sixD, cy - sixH / 2, sixD, sixH);
    // Penalty spot.
    var spotX = ex + dir * 108;
    ctx.beginPath(); ctx.arc(spotX, cy, 4, 0, Math.PI * 2); ctx.fill();
    // Penalty arc (the D outside the box).
    ctx.beginPath();
    ctx.arc(spotX, cy, 82, dir === 1 ? -0.93 : Math.PI - 0.93, dir === 1 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }

  // A goal: white posts and crossbar, net mesh behind the line.
  function drawGoal(ctx, pitch, cfg, side) {
    var cy = pitch.y + pitch.h / 2;
    var gx = side === 'left' ? pitch.x : pitch.x + pitch.w;
    var dir = side === 'left' ? -1 : 1;
    var hw = cfg.goalHalfWidth, depth = cfg.goalDepth;

    // Net: faint mesh box sticking out behind the goal line.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    var nx0 = Math.min(gx, gx + dir * depth), nx1 = Math.max(gx, gx + dir * depth);
    for (var i = 0; i <= 4; i++) {
      var ny = cy - hw + (2 * hw * i) / 4;
      ctx.beginPath(); ctx.moveTo(gx, ny); ctx.lineTo(gx + dir * depth, ny); ctx.stroke();
    }
    for (var j = 0; j <= 3; j++) {
      var nx = gx + dir * (depth * j) / 3;
      ctx.beginPath(); ctx.moveTo(nx, cy - hw); ctx.lineTo(nx, cy + hw); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(nx0, cy - hw, nx1 - nx0, 2 * hw);
    ctx.restore();

    // Posts and crossbar, thick white.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, cy - hw); ctx.lineTo(gx + dir * depth, cy - hw);
    ctx.lineTo(gx + dir * depth, cy + hw); ctx.lineTo(gx, cy + hw);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(gx, cy - hw, cfg.goalPostRadius + 1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx, cy + hw, cfg.goalPostRadius + 1, 0, Math.PI * 2); ctx.fill();
  }

  // A fading dotted trail behind a travelling pass or shot.
  function drawPassTrail(ctx, trail) {
    if (!trail || trail.length < 2) return;
    ctx.save();
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (var i = 1; i < trail.length; i++) {
      var a = i / trail.length;
      ctx.strokeStyle = 'rgba(255,217,74,' + (a * 0.75).toFixed(2) + ')';
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  SOCCER.drawPitch = drawPitch;
  SOCCER.drawGoal = drawGoal;
  SOCCER.drawPassTrail = drawPassTrail;
})();
