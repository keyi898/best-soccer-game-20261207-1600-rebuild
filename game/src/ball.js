// ball.js — the ball: ground physics, height (a shot rises, then drops),
// wall bounces, goal-line decisions and the shadow that sells the height.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  function makeBall(cfg) {
    return {
      x: 0, y: 0,           // ground position
      z: 0,                 // height above the ground (px)
      vx: 0, vy: 0,         // ground velocity
      vz: 0,                // vertical velocity
      spin: 0,              // panel rotation for the roll
      owner: null,          // player carrying it, or null while loose
      lastTouch: null,      // team id that last touched it
      noPickup: null,       // player who just kicked it (cannot trap it back yet)
      noPickupTimer: 0      // seconds left on that grace window
    };
  }

  // Kick the ball in a direction. `lift` gives it height (a shot rises).
  // The kicker gets a short grace window so they cannot trap their own
  // kick straight back — a pass or shot must travel first.
  function kick(ball, dx, dy, speed, lift) {
    var len = Math.hypot(dx, dy) || 1;
    var kicker = ball.owner;
    ball.vx = (dx / len) * speed;
    ball.vy = (dy / len) * speed;
    ball.vz = lift || 0;
    ball.owner = null;
    ball.noPickup = kicker;
    ball.noPickupTimer = kicker ? 0.4 : 0;
  }

  function update(ball, dt, pitch, cfg) {
    if (ball.owner) {
      // Carried: sit just ahead of the carrier, in the direction they face.
      var p = ball.owner;
      ball.x = p.x + Math.cos(p.face) * cfg.dribbleDistance;
      ball.y = p.y + Math.sin(p.face) * cfg.dribbleDistance;
      ball.z = 0;
      ball.vx = 0; ball.vy = 0; ball.vz = 0;
      ball.spin += dt * 6;
      return 'carried';
    }

    // The kicker's grace window ticks down while the ball is loose.
    if (ball.noPickupTimer > 0) {
      ball.noPickupTimer -= dt;
      if (ball.noPickupTimer <= 0) ball.noPickup = null;
    }

    var speed = Math.hypot(ball.vx, ball.vy);
    if (speed > cfg.ballMaxSpeed) {
      ball.vx *= cfg.ballMaxSpeed / speed;
      ball.vy *= cfg.ballMaxSpeed / speed;
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Height: gravity pulls a lifted ball back down; it lands flat.
    if (ball.z > 0 || ball.vz > 0) {
      ball.z += ball.vz * dt;
      ball.vz -= cfg.gravity * dt;
      if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
    }

    // Ground friction, exponential so a rolling ball slows smoothly.
    var drag = Math.exp(-cfg.ballFriction * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    if (Math.hypot(ball.vx, ball.vy) < 4) { ball.vx = 0; ball.vy = 0; }

    ball.spin += (speed * dt) / cfg.ballRadius;

    // Top and bottom walls always bounce.
    var top = pitch.y + cfg.ballRadius;
    var bottom = pitch.y + pitch.h - cfg.ballRadius;
    if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * cfg.ballBounce; }
    if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * cfg.ballBounce; }

    // Goal lines: inside the mouth the ball goes in; outside it the ball
    // has crossed for a goal kick, and the match logic restarts play.
    var left = pitch.x + cfg.ballRadius;
    var right = pitch.x + pitch.w - cfg.ballRadius;
    var cy = pitch.y + pitch.h / 2;
    if (ball.x < left) {
      if (Math.abs(ball.y - cy) < cfg.goalHalfWidth) return 'goal-left';
      return 'out-left';
    }
    if (ball.x > right) {
      if (Math.abs(ball.y - cy) < cfg.goalHalfWidth) return 'goal-right';
      return 'out-right';
    }
    return 'live';
  }

  // Draw the ball: ground shadow first (shrinks and fades as it rises),
  // then the ball itself, a white panel ball with dark patches that spin.
  function draw(ctx, ball, cfg) {
    var shadowScale = Math.max(0.35, 1 - ball.z / 260);
    ctx.save();
    ctx.globalAlpha = 0.35 * shadowScale;
    ctx.fillStyle = '#06210f';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 4, cfg.ballRadius * shadowScale, cfg.ballRadius * 0.45 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    var by = ball.y - ball.z;
    var r = cfg.ballRadius * (1 + Math.min(ball.z, 160) / 900);
    ctx.save();
    ctx.translate(ball.x, by);
    ctx.rotate(ball.spin);
    ctx.fillStyle = '#f8f8f2';
    ctx.strokeStyle = '#1c1c22';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Dark panels, so the ball reads while it spins.
    ctx.fillStyle = '#1c1c22';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    for (var i = 0; i < 5; i++) {
      var a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Motion streak when it flies fast, so speed reads at a glance.
    var speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 420) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.5, (speed - 420) / 900);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ball.x - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
      ctx.lineTo(ball.x - (ball.vx / speed) * 6, by - (ball.vy / speed) * 6);
      ctx.stroke();
      ctx.restore();
    }
  }

  SOCCER.makeBall = makeBall;
  SOCCER.kickBall = kick;
  SOCCER.updateBall = update;
  SOCCER.drawBall = draw;
})();
