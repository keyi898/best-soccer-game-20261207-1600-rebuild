// match.js — the match itself: clock, score, kickoff, goals, goal kicks,
// switching control to the player nearest the ball, and full time.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  var PHASE = { TITLE: 'title', PLAY: 'play', GOAL: 'goal', FULLTIME: 'fulltime', PAUSED: 'paused' };

  function makeMatch(cfg) {
    return {
      phase: PHASE.TITLE,
      phaseBeforePause: PHASE.PLAY,
      clock: 0,                 // seconds played
      score: { home: 0, away: 0 },
      goalTimer: 0,             // time left in the goal celebration
      goalScorer: null,         // 'home' | 'away' | null
      goalMessage: '',
      events: [],               // minute-by-minute log for the full-time screen
      controlled: null,         // the home player the human drives
      passTrail: [],            // recent ball positions, drawn as a trail
      kickoffTeam: 'home'
    };
  }

  function formatClock(seconds) {
    var total = Math.floor(seconds);
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  // Set every player to their formation spot, put the ball on the centre
  // spot with the kickoff team's forward, and hand control to the nearest
  // home outfield player.
  function kickoff(match, game, cfg, pitch) {
    SOCCER.resetToFormation(game.home, pitch);
    SOCCER.resetToFormation(game.away, pitch);
    var ball = game.ball;
    ball.x = pitch.x + pitch.w / 2;
    ball.y = pitch.y + pitch.h / 2;
    ball.z = 0; ball.vx = 0; ball.vy = 0; ball.vz = 0;
    var kickTeam = match.kickoffTeam === 'home' ? game.home : game.away;
    var forward = kickTeam.players[kickTeam.players.length - 1];
    ball.owner = forward;
    ball.lastTouch = match.kickoffTeam;
    match.passTrail = [];
    switchControl(match, game, cfg);
  }

  // Control follows the ball: the nearest home outfield player to it.
  function switchControl(match, game, cfg) {
    var best = null, bestD = Infinity;
    game.home.players.forEach(function (p) {
      if (p.role === 'GK') return;
      var d = Math.hypot(p.x - game.ball.x, p.y - game.ball.y);
      if (d < bestD) { bestD = d; best = p; }
    });
    if (best) {
      game.home.players.forEach(function (p) { p.controlled = false; });
      best.controlled = true;
      match.controlled = best;
    }
  }

  // A pass: pick the teammate best placed in the direction the carrier
  // faces (or toward the mouse when the player aims with it), then send
  // the ball there at pass speed with a short lead on the receiver.
  function doPass(match, game, cfg, aimX, aimY) {
    var ball = game.ball;
    var carrier = ball.owner;
    if (!carrier || match.phase !== PHASE.PLAY) return false;
    // Teammates are the carrier's own side — never the opposition.
    var ownSide = carrier.team === 'home' ? game.home : game.away;
    var mates = ownSide.players.filter(function (p) { return p !== carrier && p.role !== 'GK'; });
    var ax = aimX !== undefined ? aimX - carrier.x : Math.cos(carrier.face);
    var ay = aimY !== undefined ? aimY - carrier.y : Math.sin(carrier.face);
    var best = null, bestScore = -Infinity;
    mates.forEach(function (m) {
      var dx = m.x - carrier.x, dy = m.y - carrier.y;
      var d = Math.hypot(dx, dy);
      if (d < 1) return;
      var align = (dx * ax + dy * ay) / (d * (Math.hypot(ax, ay) || 1));
      var score = align * 2 - d / 400; // favour the aimed direction, prefer near
      if (score > bestScore) { bestScore = score; best = m; }
    });
    if (!best) return false;
    var lead = 0.22; // lead the receiver a little along their movement
    var tx = best.x + best.vx * lead;
    var ty = best.y + best.vy * lead;
    SOCCER.kickBall(ball, tx - ball.x, ty - ball.y, cfg.passSpeed, 0);
    ball.lastTouch = carrier.team;
    match.passTrail = [{ x: ball.x, y: ball.y }];
    game.audio && SOCCER.audioKick(game.audio, false);
    return true;
  }

  // A shot: at the goal the carrier attacks, or at the mouse point when
  // the player clicked. The ball leaves the ground and rises.
  function doShoot(match, game, cfg, aimX, aimY) {
    var ball = game.ball;
    var carrier = ball.owner;
    if (!carrier || match.phase !== PHASE.PLAY) return false;
    var goalX, goalY;
    if (aimX !== undefined) { goalX = aimX; goalY = aimY; }
    else {
      var pitch = game.pitch;
      var attackRight = carrier.team === 'home' ? game.home.def.attacksRight : game.away.def.attacksRight;
      goalX = attackRight ? pitch.x + pitch.w : pitch.x;
      goalY = pitch.y + pitch.h / 2 + (Math.random() - 0.5) * 60; // pick a corner
    }
    SOCCER.kickBall(ball, goalX - ball.x, goalY - ball.y, cfg.shotSpeed, cfg.shotLift);
    ball.lastTouch = carrier.team;
    match.passTrail = [{ x: ball.x, y: ball.y }];
    game.debug && game.debug.shotsTaken++;
    game.audio && SOCCER.audioKick(game.audio, true);
    return true;
  }

  // A tackle: the controlled player lunges at the carrier; close enough and
  // the ball pops loose in front of them.
  function doTackle(match, game, cfg) {
    var c = match.controlled;
    var ball = game.ball;
    if (!c || !ball.owner || ball.owner.team === c.team) return false;
    if (c.tackleTimer > 0) return false;
    c.tackleTimer = cfg.tackleCooldown;
    var d = Math.hypot(c.x - ball.owner.x, c.y - ball.owner.y);
    if (d > cfg.tackleRange + 14) return false;
    var carrier = ball.owner;
    var dx = carrier.x - c.x, dy = carrier.y - c.y;
    SOCCER.kickBall(ball, dx, dy, 300, cfg.chipLift * 0.5);
    ball.lastTouch = c.team;
    game.audio && SOCCER.audioKick(game.audio, false);
    return true;
  }

  // The ball crossed a goal line inside the mouth: a goal.
  function onGoal(match, game, cfg, scoringTeam) {
    match.score[scoringTeam]++;
    match.goalScorer = scoringTeam;
    match.goalTimer = 2.6;
    match.phase = PHASE.GOAL;
    var minute = Math.floor(match.clock / 60) + 1;
    var scorerName = scoringTeam === 'home' ? game.home.def.name : game.away.def.name;
    match.goalMessage = scorerName + ' score!';
    match.events.push({ minute: minute, text: 'Goal — ' + scorerName });
    match.kickoffTeam = scoringTeam === 'home' ? 'away' : 'home';
    SOCCER.cheerCrowd(game.crowd, cfg);
    game.audio && SOCCER.audioCheer(game.audio);
    game.audio && SOCCER.audioWhistle(game.audio, 2);
  }

  // The ball crossed a goal line outside the mouth: a goal kick to the
  // defending side, taken by their keeper from the six-yard box.
  function onGoalKick(match, game, cfg, defendingTeam) {
    var pitch = game.pitch;
    var side = defendingTeam === 'home' ? game.home : game.away;
    var keeper = side.players[0];
    var attackRight = side.def.attacksRight;
    var gx = attackRight ? pitch.x + 62 : pitch.x + pitch.w - 62;
    game.ball.x = gx;
    game.ball.y = pitch.y + pitch.h / 2;
    game.ball.z = 0; game.ball.vx = 0; game.ball.vy = 0; game.ball.vz = 0;
    game.ball.owner = keeper;
    game.ball.lastTouch = defendingTeam;
    match.passTrail = [];
    switchControl(match, game, cfg);
  }

  // A keeper who has the ball distributes it: pick the outfield teammate
  // furthest upfield and pass to them, so play never stalls on the keeper.
  function distributeFromKeeper(match, game, cfg, keeper) {
    var side = keeper.team === 'home' ? game.home : game.away;
    var attackDir = side.def.attacksRight ? 1 : -1;
    var best = null, bestX = attackDir > 0 ? -Infinity : Infinity;
    side.players.forEach(function (p) {
      if (p.role === 'GK') return;
      if ((attackDir > 0 && p.x > bestX) || (attackDir < 0 && p.x < bestX)) { bestX = p.x; best = p; }
    });
    if (!best) return false;
    return doPass(match, game, cfg, best.x, best.y);
  }

  function endMatch(match, game) {
    match.phase = PHASE.FULLTIME;
    if (game.hud) SOCCER.hideGoalBanner(game.hud);
    game.audio && SOCCER.audioWhistle(game.audio, 3);
  }

  SOCCER.PHASE = PHASE;
  SOCCER.makeMatch = makeMatch;
  SOCCER.formatClock = formatClock;
  SOCCER.kickoff = kickoff;
  SOCCER.switchControl = switchControl;
  SOCCER.doPass = doPass;
  SOCCER.doShoot = doShoot;
  SOCCER.doTackle = doTackle;
  SOCCER.distributeFromKeeper = distributeFromKeeper;
  SOCCER.onGoal = onGoal;
  SOCCER.onGoalKick = onGoalKick;
  SOCCER.endMatch = endMatch;
})();
