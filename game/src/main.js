// main.js — the match engine: owns the game state, runs the loop, wires
// input to the controlled player, lets the AI run the other nine, and draws
// the pitch, players, ball and crowd in order. Also exposes a small debug
// hook (window.__soccer) used only to set up screenshots and play-tests.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});
  var cfg = SOCCER.CONFIG;
  var pitch = cfg.pitch;

  var game = {
    canvas: null,
    ctx: null,
    home: null,
    away: null,
    ball: null,
    crowd: null,
    match: null,
    input: null,
    audio: null,
    hud: null,
    lastTime: 0,
    time: 0,
    started: false,
    debug: { carrierCalls: 0, carrierPass: 0, carrierShoot: 0, carrierDribble: 0, distributeCalls: 0, shotsTaken: 0, keeperSaves: 0, outfieldBlocks: 0 }
  };

  function init() {
    game.canvas = document.getElementById('game');
    game.ctx = game.canvas.getContext('2d');
    game.home = SOCCER.makeSide(SOCCER.TEAMS.home, cfg, pitch);
    game.away = SOCCER.makeSide(SOCCER.TEAMS.away, cfg, pitch);
    game.ball = SOCCER.makeBall(cfg);
    game.crowd = SOCCER.makeCrowd(pitch, cfg);
    game.match = SOCCER.makeMatch(cfg);
    game.input = SOCCER.makeInput();
    game.audio = SOCCER.makeAudio();
    game.hud = SOCCER.buildHud(document, game);
    SOCCER.attachInput(game.input, game.canvas);
    game.pitch = pitch;
    SOCCER.kickoff(game.match, game, cfg, pitch);
    SOCCER.showTitle(game.hud, game);
    SOCCER.updateScoreboard(game.hud, game.match);
    window.__soccer = makeDebugHook();
    requestAnimationFrame(loop);
  }

  function startMatch() {
    if (game.match.phase === 'title' || game.match.phase === 'fulltime') {
      game.match.clock = 0;
      game.match.score = { home: 0, away: 0 };
      game.match.events = [];
      game.match.kickoffTeam = 'home';
      SOCCER.kickoff(game.match, game, cfg, pitch);
      game.match.phase = 'play';
      SOCCER.hideScreen(game.hud);
      SOCCER.audioStartCrowd(game.audio);
      SOCCER.audioWhistle(game.audio, 1);
    }
  }

  function restartMatch() {
    game.match.phase = 'title';
    startMatch();
  }

  function togglePause() {
    var m = game.match;
    if (m.phase === 'play') {
      m.phaseBeforePause = 'play';
      m.phase = 'paused';
      SOCCER.showPause(game.hud, game);
    } else if (m.phase === 'paused') {
      m.phase = m.phaseBeforePause;
      SOCCER.hideScreen(game.hud);
    }
  }

  game.startMatch = startMatch;
  game.restartMatch = restartMatch;
  game.togglePause = togglePause;

  function loop(t) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (t - game.lastTime) / 1000 || 0.016);
    game.lastTime = t;
    game.time += dt;
    game.fps = game.fps === undefined ? 60 : (game.fps * 0.95 + (1 / Math.max(dt, 0.001)) * 0.05);
    handleGlobalInput();
    if (game.match.phase === 'play') update(dt);
    else if (game.match.phase === 'goal') updateGoal(dt);
    SOCCER.updateCrowd(game.crowd, dt, game.time);
    render();
    SOCCER.updateScoreboard(game.hud, game.match);
    SOCCER.clearInputEdges(game.input);
  }

  function handleGlobalInput() {
    var input = game.input, m = game.match;
    if (input.mutePressed) SOCCER.audioSetMuted(game.audio, !game.audio.muted);
    if (input.startPressed) {
      if (m.phase === 'title' || m.phase === 'fulltime') startMatch();
    }
    if (input.restartPressed) {
      if (m.phase !== 'title') restartMatch();
    }
    if (input.pausePressed) {
      if (m.phase === 'play' || m.phase === 'paused') togglePause();
    }
  }

  function update(dt) {
    var m = game.match, ball = game.ball;
    m.clock += dt;
    if (m.clock >= cfg.matchSeconds) {
      m.clock = cfg.matchSeconds;
      SOCCER.endMatch(m, game);
      SOCCER.showFullTime(game.hud, m, game);
      return;
    }

    updateHuman(dt);
    updateSideAI(game.away, game.home, dt);
    updateSideAI(game.home, game.away, dt, true); // home AI skips the controlled player
    updateBallAndPickups(dt);
    updateTackleTimers(dt);
    SOCCER.separatePlayers(allPlayers(), cfg);
    allPlayers().forEach(function (p) { SOCCER.clampToPitch(p, pitch, cfg); });
    updatePassTrail(dt);
  }

  function updateGoal(dt) {
    var m = game.match;
    m.goalTimer -= dt;
    // Players drift back toward formation while the crowd celebrates.
    allPlayers().forEach(function (p) {
      var dx = p.homeX - p.x, dy = p.homeY - p.y;
      if (Math.hypot(dx, dy) > 8) SOCCER.movePlayer(p, dx, dy, false, dt, cfg);
    });
    if (m.goalTimer <= 0) {
      SOCCER.hideGoalBanner(game.hud);
      SOCCER.kickoff(m, game, cfg, pitch);
      m.phase = 'play';
      SOCCER.audioWhistle(game.audio, 1);
    }
  }

  // The human drives the controlled player: move, sprint, pass, shoot,
  // tackle — and the ball is passed to a teammate on a mouse click.
  function updateHuman(dt) {
    var m = game.match, input = game.input;
    var c = m.controlled;
    if (!c) return;
    var dir = SOCCER.inputMoveDirection(input);
    if (dir) SOCCER.movePlayer(c, dir.x, dir.y, input.sprint, dt, cfg);
    else { c.vx = 0; c.vy = 0; c.sprinting = false; if (!input.sprint) c.stamina = Math.min(100, c.stamina + cfg.staminaRegen * dt); }

    if (game.ball.owner === c) {
      if (input.passPressed) {
        SOCCER.doPass(m, game, cfg, input.mouseIn ? input.mouseX : undefined, input.mouseIn ? input.mouseY : undefined);
      } else if (input.shootPressed) {
        SOCCER.doShoot(m, game, cfg, input.mouseIn ? input.mouseX : undefined, input.mouseIn ? input.mouseY : undefined);
      }
    } else if (input.tacklePressed) {
      SOCCER.doTackle(m, game, cfg);
    }
    // Control follows the ball: if a teammate now has it, or the loose ball
    // is nearer another home player, switch.
    if (game.ball.owner && game.ball.owner.team === 'home' && game.ball.owner !== c) {
      SOCCER.switchControl(m, game, cfg);
    }
  }

  // Run the AI for one side (skip the human-controlled player on the home side).
  function updateSideAI(side, otherSide, dt, isHome) {
    var m = game.match, ball = game.ball;
    side.players.forEach(function (p) {
      if (isHome && p.controlled) return;
      p.aiTimer -= dt;
      if (p.role === 'GK') {
        var ownGoalX = side.def.attacksRight ? pitch.x : pitch.x + pitch.w;
        if (ball.owner === p) {
          // Keeper has the ball: hold it a beat, then distribute upfield.
          p.distributeTimer += dt;
          if (p.distributeTimer > 0.9) {
            p.distributeTimer = 0;
            game.debug.distributeCalls++;
            SOCCER.distributeFromKeeper(m, game, cfg, p);
          }
        } else {
          p.distributeTimer = 0;
          SOCCER.updateKeeper(p, ball, ownGoalX, dt, cfg, pitch);
        }
        return;
      }
      if (ball.owner === p) {
        // AI carrier: decide whether to dribble, pass or shoot.
        var opp = nearestOpponent(p, otherSide);
        var state = { nearestOpponent: opp, nearestOpponentDistance: opp ? Math.hypot(opp.x - p.x, opp.y - p.y) : Infinity };
        var decision = SOCCER.decideCarrier(p, side, ball, state, dt, cfg, pitch);
        game.debug.carrierCalls++;
        if (decision === 'pass') { game.debug.carrierPass++; SOCCER.doPass(m, game, cfg); }
        else if (decision === 'shoot') { game.debug.carrierShoot++; SOCCER.doShoot(m, game, cfg); }
        else game.debug.carrierDribble++;
        return;
      }
      if (p.aiTimer > 0) return;
      p.aiTimer = cfg.aiReaction;
      SOCCER.updateOutfieldAI(p, side, otherSide, ball, {}, dt, cfg, pitch);
    });
  }

  function nearestOpponent(p, otherSide) {
    var best = null, bestD = Infinity;
    otherSide.players.forEach(function (o) {
      var d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bestD) { bestD = d; best = o; }
    });
    return best;
  }

  function updateBallAndPickups(dt) {
    var m = game.match, ball = game.ball;
    var result = SOCCER.updateBall(ball, dt, pitch, cfg);

    if (result === 'goal-left') { SOCCER.onGoal(m, game, cfg, 'away'); SOCCER.showGoalBanner(game.hud, m, game); return; }
    if (result === 'goal-right') { SOCCER.onGoal(m, game, cfg, 'home'); SOCCER.showGoalBanner(game.hud, m, game); return; }
    // The ball crossed a goal line outside the mouth: a goal kick to the
    // side defending that goal.
    if (result === 'out-left') { SOCCER.onGoalKick(m, game, cfg, 'home'); return; }
    if (result === 'out-right') { SOCCER.onGoalKick(m, game, cfg, 'away'); return; }

    // Loose-ball pickups: the closest player inside range takes it.
    // A keeper diving across a shot can save it this way. The player who
    // just kicked the ball cannot trap it straight back (grace window).
    if (ball.owner === null && ball.z < 26) {
      var best = null, bestD = cfg.looseBallPickup + 14;
      allPlayers().forEach(function (p) {
        if (p === ball.noPickup) return;
        var d = Math.hypot(p.x - ball.x, p.y - ball.y);
        if (d < bestD) { bestD = d; best = p; }
      });
      if (best) {
        var ballSpeed = Math.hypot(ball.vx, ball.vy);
        if (ballSpeed > 400) {
          if (best.role === 'GK') game.debug.keeperSaves++;
          else game.debug.outfieldBlocks++;
        }
        ball.owner = best;
        ball.lastTouch = best.team;
        ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.z = 0;
        if (best.team === 'home') SOCCER.switchControl(m, game, cfg);
      }
    }
  }

  function updateTackleTimers(dt) {
    allPlayers().forEach(function (p) {
      if (p.tackleTimer > 0) p.tackleTimer -= dt;
    });
  }

  function updatePassTrail(dt) {
    var ball = game.ball;
    var speed = Math.hypot(ball.vx, ball.vy);
    if (ball.owner === null && speed > 300) {
      game.match.passTrail.push({ x: ball.x, y: ball.y });
      if (game.match.passTrail.length > 14) game.match.passTrail.shift();
    } else if (game.match.passTrail.length > 0) {
      game.match.passTrail.shift();
    }
  }

  function allPlayers() {
    return game.home.players.concat(game.away.players);
  }

  function render() {
    var ctx = game.ctx;
    ctx.clearRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);
    // Surround: dark stands background.
    ctx.fillStyle = '#16222e';
    ctx.fillRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);
    // Advertising boards between the stands and the pitch.
    drawBoards(ctx);
    SOCCER.drawCrowd(ctx, game.crowd);
    SOCCER.drawPitch(ctx, pitch, cfg);
    SOCCER.drawGoal(ctx, pitch, cfg, 'left');
    SOCCER.drawGoal(ctx, pitch, cfg, 'right');
    SOCCER.drawPassTrail(ctx, game.match.passTrail);
    // Players sorted by y so nearer players draw over farther ones.
    var players = allPlayers().slice().sort(function (a, b) { return a.y - b.y; });
    players.forEach(function (p) {
      var side = p.team === 'home' ? game.home : game.away;
      SOCCER.drawPlayer(ctx, p, side.def, cfg, p.controlled && game.match.phase === 'play');
    });
    SOCCER.drawBall(ctx, game.ball, cfg);
  }

  function drawBoards(ctx) {
    ctx.save();
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var boards = [
      { x: pitch.x, y: pitch.y - 12, w: 300, text: 'HARBOUR SPORTS' },
      { x: pitch.x + 400, y: pitch.y - 12, w: 300, text: 'STRIKERS ENERGY' },
      { x: pitch.x + 800, y: pitch.y - 12, w: 300, text: 'MAKE.FUN CUP' },
      { x: pitch.x, y: pitch.y + pitch.h + 12, w: 300, text: 'EMBER COLA' },
      { x: pitch.x + 400, y: pitch.y + pitch.h + 12, w: 300, text: 'HARBOUR SPORTS' },
      { x: pitch.x + 800, y: pitch.y + pitch.h + 12, w: 300, text: 'STRIKERS ENERGY' }
    ];
    boards.forEach(function (b, i) {
      ctx.fillStyle = i % 2 === 0 ? '#f4f6f8' : '#ffd94a';
      ctx.fillRect(b.x, b.y - 9, b.w, 18);
      ctx.fillStyle = '#16222e';
      ctx.fillText(b.text, b.x + b.w / 2, b.y);
    });
    ctx.restore();
  }

  // Debug hook for screenshots and play-tests only: drive the game into a
  // state (kick off, score a goal, jump to a clock time, end the match)
  // and read back the score. The game itself never calls it.
  function makeDebugHook() {
    return {
      start: startMatch,
      state: function () {
        return {
          phase: game.match.phase,
          clock: game.match.clock,
          score: { home: game.match.score.home, away: game.match.score.away },
          ball: { x: game.ball.x, y: game.ball.y, z: game.ball.z, vx: game.ball.vx, vy: game.ball.vy, owner: game.ball.owner ? game.ball.owner.id : null },
          fps: game.fps,
          debug: game.debug,
          keeperTimer: game.away.players[0].distributeTimer,
          keeperPos: { x: game.away.players[0].x, y: game.away.players[0].y }
        };
      },
      goal: function (team) {
        if (game.match.phase !== 'play') startMatch();
        SOCCER.onGoal(game.match, game, cfg, team);
        SOCCER.showGoalBanner(game.hud, game.match, game);
      },
      setClock: function (seconds) { game.match.clock = seconds; },
      setScore: function (home, away) { game.match.score = { home: home, away: away }; },
      fullTime: function () {
        SOCCER.endMatch(game.match, game);
        SOCCER.showFullTime(game.hud, game.match, game);
      },
      moveBall: function (x, y) {
        game.ball.owner = null; game.ball.x = x; game.ball.y = y;
        game.ball.vx = 0; game.ball.vy = 0; game.ball.vz = 0; game.ball.z = 0;
      },
      kickBall: function (vx, vy, vz) {
        game.ball.owner = null; game.ball.vx = vx; game.ball.vy = vy; game.ball.vz = vz || 0;
      },
      pressKey: function (code) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: code }));
        window.dispatchEvent(new KeyboardEvent('keyup', { code: code }));
      }
    };
  }

  document.addEventListener('DOMContentLoaded', init);
})();
