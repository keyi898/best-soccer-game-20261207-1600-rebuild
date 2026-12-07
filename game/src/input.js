// input.js — keyboard and mouse: movement keys, pass / shoot / tackle /
// sprint, pause and restart, plus the mouse aim used by click-to-shoot.

(function () {
  'use strict';

  var SOCCER = window.SOCCER || (window.SOCCER = {});

  var MOVE_KEYS = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right'
  };

  function makeInput() {
    return {
      up: false, down: false, left: false, right: false,
      sprint: false,
      passPressed: false,   // edge-triggered, consumed by the game loop
      shootPressed: false,
      tacklePressed: false,
      mouseX: 0, mouseY: 0, mouseIn: false,
      pausePressed: false,
      restartPressed: false,
      startPressed: false,
      mutePressed: false
    };
  }

  function attach(input, canvas) {
    window.addEventListener('keydown', function (e) {
      var move = MOVE_KEYS[e.code];
      if (move) { input[move] = true; e.preventDefault(); return; }
      if (e.repeat) return;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprint = true;
      else if (e.code === 'KeyX' || e.code === 'KeyJ') input.passPressed = true;
      else if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyK') { input.shootPressed = true; e.preventDefault(); }
      else if (e.code === 'KeyC' || e.code === 'KeyL') input.tacklePressed = true;
      else if (e.code === 'KeyP' || e.code === 'Escape') input.pausePressed = true;
      else if (e.code === 'KeyR') input.restartPressed = true;
      else if (e.code === 'Enter') input.startPressed = true;
      else if (e.code === 'KeyM') input.mutePressed = true;
    });
    window.addEventListener('keyup', function (e) {
      var move = MOVE_KEYS[e.code];
      if (move) input[move] = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprint = false;
    });
    canvas.addEventListener('mousemove', function (e) {
      var rect = canvas.getBoundingClientRect();
      input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
      input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
      input.mouseIn = true;
    });
    canvas.addEventListener('mousedown', function (e) {
      if (e.button === 0) input.shootPressed = true;   // click: shoot at the mouse
      if (e.button === 2) input.passPressed = true;    // right-click: pass
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('mouseleave', function () { input.mouseIn = false; });
    window.addEventListener('blur', function () {
      input.up = input.down = input.left = input.right = false;
      input.sprint = false;
    });
  }

  // The direction the player wants to move, as a unit vector (or null).
  function moveDirection(input) {
    var dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (dx === 0 && dy === 0) return null;
    var len = Math.hypot(dx, dy);
    return { x: dx / len, y: dy / len };
  }

  function clearEdges(input) {
    input.passPressed = false;
    input.shootPressed = false;
    input.tacklePressed = false;
    input.pausePressed = false;
    input.restartPressed = false;
    input.startPressed = false;
    input.mutePressed = false;
  }

  SOCCER.makeInput = makeInput;
  SOCCER.attachInput = attach;
  SOCCER.inputMoveDirection = moveDirection;
  SOCCER.clearInputEdges = clearEdges;
})();
