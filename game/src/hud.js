// hud.js — everything drawn over the game in the page, not on the canvas:
// the scoreboard, the match clock, the goal banner, and the title,
// pause and full-time screens. Kept in the DOM so the text stays crisp.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  function buildHud(doc, game) {
    var root = doc.getElementById('hud');
    root.innerHTML =
      '<div class="scoreboard">' +
        '<div class="team home"><span class="dot"></span><span class="name">Harbour Blues</span><span class="score" id="score-home">0</span></div>' +
        '<div class="clock"><span id="clock">00:00</span><span class="clock-sub" id="clock-sub">KICK-OFF</span></div>' +
        '<div class="team away"><span class="score" id="score-away">0</span><span class="name">Ember Reds</span><span class="dot"></span></div>' +
      '</div>' +
      '<div class="hint" id="hint">WASD / arrows — move &nbsp;·&nbsp; X — pass &nbsp;·&nbsp; Space / click — shoot &nbsp;·&nbsp; C — tackle &nbsp;·&nbsp; Shift — sprint &nbsp;·&nbsp; P — pause &nbsp;·&nbsp; M — sound</div>' +
      '<div class="banner hidden" id="banner"><div class="banner-main" id="banner-main">GOAL!</div><div class="banner-sub" id="banner-sub"></div></div>' +
      '<div class="screen hidden" id="screen"></div>';
    return {
      scoreHome: doc.getElementById('score-home'),
      scoreAway: doc.getElementById('score-away'),
      clock: doc.getElementById('clock'),
      clockSub: doc.getElementById('clock-sub'),
      hint: doc.getElementById('hint'),
      banner: doc.getElementById('banner'),
      bannerMain: doc.getElementById('banner-main'),
      bannerSub: doc.getElementById('banner-sub'),
      screen: doc.getElementById('screen')
    };
  }

  function updateScoreboard(hud, match) {
    hud.scoreHome.textContent = String(match.score.home);
    hud.scoreAway.textContent = String(match.score.away);
    hud.clock.textContent = SOCCER.formatClock(match.clock);
    hud.clockSub.textContent =
      match.phase === 'fulltime' ? 'FULL TIME' :
      match.phase === 'goal' ? 'GOAL' :
      match.phase === 'paused' ? 'PAUSED' :
      match.phase === 'title' ? 'KICK-OFF' : '1ST HALF';
    hud.hint.classList.toggle('hidden', match.phase !== 'play' && match.phase !== 'paused');
  }

  function showGoalBanner(hud, match, game) {
    var scorer = match.goalScorer === 'home' ? game.home.def : game.away.def;
    hud.bannerMain.textContent = 'GOAL!';
    hud.bannerSub.textContent = scorer.name + ' — ' + match.score.home + ' : ' + match.score.away;
    hud.banner.classList.remove('hidden');
  }

  function hideBanner(hud) { hud.banner.classList.add('hidden'); }

  function showTitle(hud, game) {
    hud.screen.classList.remove('hidden');
    hud.screen.innerHTML =
      '<div class="panel">' +
        '<div class="eyebrow">A FIVE-A-SIDE MATCH · 2 MINUTES</div>' +
        '<h1>Harbour<br>Strikers</h1>' +
        '<div class="versus"><span class="v-home">Harbour Blues</span><span class="v-vs">VS</span><span class="v-away">Ember Reds</span></div>' +
        '<p class="tagline">Pass it, shape the move, and pick your corner. Stamina is real — sprint wisely.</p>' +
        '<button class="cta" id="play-btn">Kick off</button>' +
        '<div class="controls">Move — WASD / arrows &nbsp;·&nbsp; Pass — X &nbsp;·&nbsp; Shoot — Space or click &nbsp;·&nbsp; Tackle — C &nbsp;·&nbsp; Sprint — Shift</div>' +
      '</div>';
    var btn = hud.screen.querySelector('#play-btn');
    if (btn) btn.addEventListener('click', function () { game.startMatch(); });
  }

  function showPause(hud, game) {
    hud.screen.classList.remove('hidden');
    hud.screen.innerHTML =
      '<div class="panel small">' +
        '<h2>Paused</h2>' +
        '<p class="tagline">Take a breath. The crowd is waiting.</p>' +
        '<button class="cta" id="resume-btn">Resume</button>' +
        '<div class="controls">P — resume &nbsp;·&nbsp; R — restart the match</div>' +
      '</div>';
    var btn = hud.screen.querySelector('#resume-btn');
    if (btn) btn.addEventListener('click', function () { game.togglePause(); });
  }

  function showFullTime(hud, match, game) {
    var home = match.score.home, away = match.score.away;
    var result = home > away ? 'Harbour Blues win it!' : home < away ? 'Ember Reds take the match.' : 'Honours even — a draw.';
    var events = match.events.length
      ? match.events.map(function (e) { return '<li><b>' + e.minute + '′</b> ' + e.text + '</li>'; }).join('')
      : '<li>No goals — the keepers were unbeatable.</li>';
    hud.screen.classList.remove('hidden');
    hud.screen.innerHTML =
      '<div class="panel">' +
        '<div class="eyebrow">FULL TIME</div>' +
        '<h2 class="final-score">' + home + ' — ' + away + '</h2>' +
        '<div class="versus"><span class="v-home">Harbour Blues</span><span class="v-vs">VS</span><span class="v-away">Ember Reds</span></div>' +
        '<p class="tagline">' + result + '</p>' +
        '<ul class="events">' + events + '</ul>' +
        '<button class="cta" id="again-btn">Play again</button>' +
        '<div class="controls">R — play again</div>' +
      '</div>';
    var btn = hud.screen.querySelector('#again-btn');
    if (btn) btn.addEventListener('click', function () { game.restartMatch(); });
  }

  function hideScreen(hud) {
    hud.screen.classList.add('hidden');
    hud.screen.innerHTML = '';
  }

  SOCCER.buildHud = buildHud;
  SOCCER.updateScoreboard = updateScoreboard;
  SOCCER.showGoalBanner = showGoalBanner;
  SOCCER.hideGoalBanner = hideBanner;
  SOCCER.showTitle = showTitle;
  SOCCER.showPause = showPause;
  SOCCER.showFullTime = showFullTime;
  SOCCER.hideScreen = hideScreen;
})();
