// config.js — every tuning number for Harbour Strikers lives here.
// One place to change how the match feels: pitch size, speeds, stamina,
// match length and the ball's bounce.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  SOCCER.CONFIG = {
    // Canvas (logical pixels; the page scales it to fit the window).
    canvasWidth: 1280,
    canvasHeight: 800,

    // Pitch rectangle inside the canvas (crowd stands sit around it).
    pitch: { x: 90, y: 130, w: 1100, h: 540 },
    goalDepth: 34,          // how far the goal mouth sticks out past the line
    goalHalfWidth: 78,      // half the width of a goal mouth
    goalPostRadius: 5,

    // Match.
    matchSeconds: 120,      // a 2-minute match; the clock runs 00:00 -> 02:00
    playersPerTeam: 5,      // goalkeeper + 4 outfield players a side

    // Players.
    playerRadius: 13,
    walkSpeed: 235,         // px per second
    sprintSpeed: 330,
    sprintStaminaDrain: 34, // stamina points per second while sprinting
    staminaRegen: 16,       // points per second while not sprinting
    tackleRange: 30,        // how close a tackle must be to win the ball
    tackleCooldown: 0.9,    // seconds between tackles

    // Ball.
    ballRadius: 9,
    ballFriction: 0.42,     // per-second ground friction factor (exp decay)
    ballBounce: 0.62,       // wall bounce energy kept
    ballMaxSpeed: 950,
    passSpeed: 560,         // speed of a ground pass
    shotSpeed: 780,         // speed of a shot
    shotLift: 260,          // upward (z) speed of a shot, so it rises
    chipLift: 170,
    gravity: 620,           // pulls a lifted ball back to the ground
    dribbleDistance: 26,    // ball sits this far ahead of its carrier
    looseBallPickup: 20,    // a player this close to a loose ball takes it

    // AI.
    aiReaction: 0.18,       // seconds between AI decisions
    keeperDiveSpeed: 420,
    keeperSaveRadius: 34,

    // Crowd.
    crowdRows: 3,
    crowdExciteSeconds: 3.0 // how long the crowd jumps after a goal
  };
})();
