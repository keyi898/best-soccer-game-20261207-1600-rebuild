// players.js — the footballers: building a side from a team definition,
// moving, sprinting on stamina, and drawing readable kits on the pitch.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  function makeSide(teamDef, cfg, pitch) {
    var players = teamDef.shape.map(function (slot, i) {
      return {
        id: teamDef.id + '-' + i,
        team: teamDef.id,
        role: slot.role,
        number: SOCCER.SQUAD_NUMBERS[slot.role] || (i + 1),
        homeX: pitch.x + pitch.w * slot.x,   // formation spot
        homeY: pitch.y + pitch.h * slot.y,
        x: pitch.x + pitch.w * slot.x,
        y: pitch.y + pitch.h * slot.y,
        vx: 0, vy: 0,
        face: teamDef.attacksRight ? 0 : Math.PI, // direction they look
        stamina: 100,
        sprinting: false,
        tackleTimer: 0,
        aiTimer: Math.random() * 0.2,
        distributeTimer: 0, // how long this keeper has held the ball
        targetX: 0, targetY: 0,
        skin: teamDef.skinTones[i % teamDef.skinTones.length],
        controlled: false
      };
    });
    return { def: teamDef, players: players };
  }

  function resetToFormation(side, pitch) {
    side.players.forEach(function (p) {
      p.x = p.homeX; p.y = p.homeY;
      p.vx = 0; p.vy = 0;
      p.face = side.def.attacksRight ? 0 : Math.PI;
      p.stamina = 100;
      p.tackleTimer = 0;
    });
  }

  // Move a player by a direction (unit vector) for dt seconds.
  // Sprinting is faster but drains stamina; tired players cannot sprint.
  function movePlayer(p, dx, dy, wantSprint, dt, cfg) {
    var len = Math.hypot(dx, dy);
    if (len < 0.01) { p.vx = 0; p.vy = 0; p.sprinting = false; return; }
    var sprinting = wantSprint && p.stamina > 1 && len > 0.1;
    p.sprinting = sprinting;
    var speed = sprinting ? cfg.sprintSpeed : cfg.walkSpeed;
    p.vx = (dx / len) * speed;
    p.vy = (dy / len) * speed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.face = Math.atan2(dy, dx);
    if (sprinting) p.stamina = Math.max(0, p.stamina - cfg.sprintStaminaDrain * dt);
    else p.stamina = Math.min(100, p.stamina + cfg.staminaRegen * dt);
  }

  function clampToPitch(p, pitch, cfg) {
    var r = cfg.playerRadius;
    p.x = Math.max(pitch.x + r, Math.min(pitch.x + pitch.w - r, p.x));
    p.y = Math.max(pitch.y + r, Math.min(pitch.y + pitch.h - r, p.y));
  }

  // Keep two players from standing inside each other.
  function separate(players, cfg) {
    for (var i = 0; i < players.length; i++) {
      for (var j = i + 1; j < players.length; j++) {
        var a = players[i], b = players[j];
        var dx = b.x - a.x, dy = b.y - a.y;
        var d = Math.hypot(dx, dy);
        var min = cfg.playerRadius * 2 - 2;
        if (d > 0.01 && d < min) {
          var push = (min - d) / 2;
          var nx = dx / d, ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
        }
      }
    }
  }

  // Draw one player: shadow, kit circle with shirt and trim, head, number,
  // a ring on the player you control, and a stamina bar when they tire.
  function drawPlayer(ctx, p, teamDef, cfg, isControlled) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + cfg.playerRadius * 0.8, cfg.playerRadius * 0.9, cfg.playerRadius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isControlled) {
      ctx.strokeStyle = '#ffd94a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, cfg.playerRadius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Body: shirt circle with a trim ring, shorts wedge at the back.
    ctx.fillStyle = teamDef.shorts;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 3, cfg.playerRadius * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = teamDef.shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, cfg.playerRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = teamDef.shirtTrim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, cfg.playerRadius - 1, 0, Math.PI * 2);
    ctx.stroke();

    // Head, facing the direction of play.
    var hx = p.x + Math.cos(p.face) * 4;
    var hy = p.y + Math.sin(p.face) * 4 - 2;
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(hx, hy, cfg.playerRadius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#20242c';
    ctx.beginPath();
    ctx.arc(hx, hy - 2, cfg.playerRadius * 0.42, Math.PI, Math.PI * 2);
    ctx.fill();

    // Squad number on the shirt.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 1);

    // Stamina bar under tired players (and always under the controlled one).
    if (isControlled || p.stamina < 55) {
      var w = 30;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(p.x - w / 2, p.y + cfg.playerRadius + 5, w, 4);
      ctx.fillStyle = p.stamina > 50 ? '#7ee081' : (p.stamina > 25 ? '#ffcf4d' : '#ff6b5e');
      ctx.fillRect(p.x - w / 2, p.y + cfg.playerRadius + 5, w * (p.stamina / 100), 4);
    }
    ctx.restore();
  }

  SOCCER.makeSide = makeSide;
  SOCCER.resetToFormation = resetToFormation;
  SOCCER.movePlayer = movePlayer;
  SOCCER.clampToPitch = clampToPitch;
  SOCCER.separatePlayers = separate;
  SOCCER.drawPlayer = drawPlayer;
})();
