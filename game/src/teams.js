// teams.js — the two clubs: names, kit colours, and the kickoff shape.
// Harbour Blues (home, attacking right) vs Ember Reds (away, attacking left).
// Original clubs made for this game; no real club is copied.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  SOCCER.TEAMS = {
    home: {
      id: 'home',
      name: 'Harbour Blues',
      short: 'HAR',
      shirt: '#2f6fe0',      // royal blue shirts
      shirtTrim: '#bcd6ff',
      shorts: '#123a7d',
      socks: '#2f6fe0',
      skinTones: ['#f2c89b', '#c98d5f', '#8a5a34', '#f6d7ae'],
      attacksRight: true,
      // Kickoff shape (fractions of the pitch, x across, y down): diamond 4-1.
      shape: [
        { role: 'GK', x: 0.04, y: 0.50 },
        { role: 'DF', x: 0.24, y: 0.28 },
        { role: 'DF', x: 0.24, y: 0.72 },
        { role: 'MF', x: 0.44, y: 0.50 },
        { role: 'FW', x: 0.58, y: 0.50 }
      ]
    },
    away: {
      id: 'away',
      name: 'Ember Reds',
      short: 'EMB',
      shirt: '#d93a2b',      // ember red shirts
      shirtTrim: '#ffd2c2',
      shorts: '#5c130c',
      socks: '#d93a2b',
      skinTones: ['#f2c89b', '#c98d5f', '#8a5a34', '#f6d7ae'],
      attacksRight: false,
      shape: [
        { role: 'GK', x: 0.96, y: 0.50 },
        { role: 'DF', x: 0.76, y: 0.28 },
        { role: 'DF', x: 0.76, y: 0.72 },
        { role: 'MF', x: 0.56, y: 0.50 },
        { role: 'FW', x: 0.42, y: 0.50 }
      ]
    }
  };

  // Squad numbers, one per outfield role.
  SOCCER.SQUAD_NUMBERS = { GK: 1, DF: 4, MF: 8, FW: 9 };
})();
