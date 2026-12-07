// ai.js — the brains off the ball: teammates take up support positions,
// opponents press the carrier and cover, and the keeper guards the line
// and dives at shots. The human's side gets the same AI for its other four.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }

  // Where a player should stand when their team has the ball: their
  // formation spot, shifted toward the ball so the shape stays compact.
  function supportSpot(p, ball, pitch) {
    var pull = 0.30;
    return {
      x: p.homeX + (ball.x - p.homeX) * pull,
      y: p.homeY + (ball.y - p.homeY) * pull
    };
  }

  // Steer a player toward a point at walk speed (sprint when far and fresh).
  function steer(p, tx, ty, dt, cfg, allowSprint) {
    var dx = tx - p.x, dy = ty - p.y;
    var d = Math.hypot(dx, dy);
    if (d < 6) { p.vx = 0; p.vy = 0; p.sprinting = false; return; }
    var wantSprint = allowSprint && d > 130 && p.stamina > 35;
    SOCCER.movePlayer(p, dx, dy, wantSprint, dt, cfg);
  }
  // Keeper: shuffle along the line to cut the angle, come out for a slow
  // ball near the box, and dive across when a shot is flying at the goal.
  function updateKeeper(p, ball, ownGoalX, dt, cfg, pitch) {
    var cy = pitch.y + pitch.h / 2;
    var goalDir = ownGoalX < pitch.x + pitch.w / 2 ? 1 : -1;
    var ballFlyingAtGoal = ball.owner === null &&
      ((goalDir > 0 && ball.vx < -260) || (goalDir < 0 && ball.vx > 260)) &&
      Math.abs(ball.y - cy) < 190 && dist(ball.x, ball.y, ownGoalX, cy) < 420;
    if (ballFlyingAtGoal) {
      // Dive: sprint across the mouth toward the ball's line.
      var diveY = ball.y + ball.vy * 0.12;
      SOCCER.movePlayer(p, 0, diveY - p.y, true, dt, cfg);
      return;
    }
    var ballNear = ball.owner === null && dist(ball.x, ball.y, ownGoalX, cy) < 220 &&
      Math.abs(ball.vx) < 200;
    if (ballNear) { steer(p, ball.x, ball.y, dt, cfg, true); return; }
    // Guard the line: stand a few steps out, level with the ball.
    var guardX = ownGoalX + goalDir * 26;
    var guardY = cy + (ball.y - cy) * 0.32;
    steer(p, guardX, guardY, dt, cfg, false);
  }

  // One AI decision tick for a single outfield player.
  function updateOutfield(p, side, otherSide, ball, state, dt, cfg, pitch) {
    var myTeamHasBall = ball.owner && ball.owner.team === p.team;
    var iAmNearest = nearestToBall(side.players, ball) === p;

    if (ball.owner === p) {
      // I have the ball: the human drives this player; AI teammates and
      // opponents are handled by their own ticks. An AI carrier dribbles
      // toward the goal and passes when pressed.
      return;
    }

    if (myTeamHasBall) {
      // Support the carrier: take up a spot, or run into space ahead.
      var spot = supportSpot(p, ball, pitch);
      if (iAmNearest && ball.owner) {
        // Nearest teammate pushes upfield to offer a forward pass.
        var attackDir = side.def.attacksRight ? 1 : -1;
        spot = { x: ball.x + attackDir * 190, y: clampY(spot.y + (ball.y - spot.y) * 0.4, pitch) };
      }
      steer(p, spot.x, spot.y, dt, cfg, false);
      return;
    }

    if (ball.owner) {
      // Defending: the nearest player presses the carrier, the rest drop
      // back between the ball and their own goal. Close enough, the
      // presser tackles: the ball pops loose for either side to win.
      if (iAmNearest) {
        var carrier = ball.owner;
        var dCarrier = dist(p.x, p.y, carrier.x, carrier.y);
        if (dCarrier < 30 && p.tackleTimer <= 0) {
          p.tackleTimer = cfg.tackleCooldown;
          var tx = carrier.x - p.x, ty = carrier.y - p.y;
          SOCCER.kickBall(ball, tx, ty, 300, cfg.chipLift * 0.5);
          ball.lastTouch = p.team;
          return;
        }
        steer(p, carrier.x, carrier.y, dt, cfg, true);
      } else {
        var ownGoalX = side.def.attacksRight ? pitch.x : pitch.x + pitch.w;
        var midX = (ball.x + ownGoalX) / 2;
        var midY = (ball.y + (pitch.y + pitch.h / 2)) / 2;
        steer(p, midX + (p.homeX - midX) * 0.45, midY + (p.homeY - midY) * 0.45, dt, cfg, false);
      }
      return;
    }

    // Loose ball: the nearest player on each side chases it, the rest hold.
    if (iAmNearest) steer(p, ball.x, ball.y, dt, cfg, true);
    else {
      var s = supportSpot(p, ball, pitch);
      steer(p, s.x, s.y, dt, cfg, false);
    }
  }

  function nearestToBall(players, ball) {
    var best = null, bestD = Infinity;
    players.forEach(function (p) {
      if (p.role === 'GK') return;
      var d = dist(p.x, p.y, ball.x, ball.y);
      if (d < bestD) { bestD = d; best = p; }
    });
    return best;
  }

  function clampY(y, pitch) {
    return Math.max(pitch.y + 20, Math.min(pitch.y + pitch.h - 20, y));
  }

  // The AI carrier (an away player with the ball, or a home player the human
  // is not controlling): dribble upfield, pass when a defender closes in,
  // shoot when close to goal. Returns 'pass' | 'shoot' | null.
  function decideCarrier(p, side, ball, state, dt, cfg, pitch) {
    var attackDir = side.def.attacksRight ? 1 : -1;
    var goalX = attackDir > 0 ? pitch.x + pitch.w : pitch.x;
    var goalY = pitch.y + pitch.h / 2;
    var dGoal = dist(p.x, p.y, goalX, goalY);
    // Pressed means a defender is inside tackling range plus a step:
    // at that point the carrier passes rather than risking the tackle.
    var pressed = state.nearestOpponentDistance < 42;

    // Shoot from shooting range, or from further out with a clear lane.
    if (dGoal < 360 || (dGoal < 430 && state.nearestOpponentDistance > 110)) return 'shoot';
    if (pressed) return 'pass';

    // Dribble toward goal, veering away from the nearest opponent.
    // Sprint into space when the nearest opponent is far enough away —
    // a walking carrier is always caught by a sprinting presser.
    var opp = state.nearestOpponent;
    var dx = goalX - p.x, dy = (goalY - p.y) * 0.6;
    if (opp) {
      var away = Math.atan2(p.y - opp.y, p.x - opp.x);
      dx += Math.cos(away) * 60;
      dy += Math.sin(away) * 60;
    }
    var hasSpace = state.nearestOpponentDistance > 80 && p.stamina > 25;
    SOCCER.movePlayer(p, dx, dy, hasSpace, dt, cfg);
    return null;
  }

  SOCCER.updateKeeper = updateKeeper;
  SOCCER.updateOutfieldAI = updateOutfield;
  SOCCER.nearestToBall = nearestToBall;
  SOCCER.decideCarrier = decideCarrier;
  SOCCER.aiDistance = dist;
})();
