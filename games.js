/*
  esme-games
  Three small boards for playing against Claude inside a chat: chess, go, and five in a row.
  The README shows how a chat widget loads this file.

  chess(moves, you)       moves in SAN ("Nf3", "O-O", "e8=Q"), you = "w" or "b"
  go(moves, you, size)    moves like "D4" or "pass", Black first, you = "b" or "w", size = 9, 13 or 19
  golab(moves, size)      a go board to try things on: any stone anywhere, captures still work
  xo(moves, you)          moves as [x, y], X first, you = "x" or "o". Five or more in a row wins.

  Each one draws into the element with id "g". The board checks the rules and sends your move
  into the chat with sendPrompt(). It never picks a move. There is no computer player in here.
*/
(function () {
  'use strict';

  var OPPONENT = 'Esme';

  /* ------------------------------------------------------------------ shared */

  function make(tag, props, parent) {
    var el = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (key) { el[key] = props[key]; });
    if (parent) parent.appendChild(el);
    return el;
  }

  function makeSvg(parent, style) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('style', 'width:100%;display:block;' + (style || ''));
    parent.appendChild(svg);
    return svg;
  }

  function addStyle(id, css) {
    if (document.getElementById(id)) return;
    make('style', { id: id, textContent: css }, document.head || document.body);
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = make('script', { src: src });
      script.onload = resolve;
      script.onerror = reject;
      (document.head || document.body).appendChild(script);
    });
  }

  // The frame every game shares: a hidden heading, the board, a status line,
  // a box to say something, and the Play and Undo buttons.
  function shell(title) {
    addStyle('eg-base', '.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}');
    var root = document.getElementById('g') || make('div', { id: 'g' }, document.body);
    root.textContent = '';
    make('h2', { className: 'sr-only', textContent: title }, root);
    var board = make('div', { id: 'eg-board' }, root);
    var status = make('p', { id: 'eg-status' }, root);
    status.setAttribute('aria-live', 'polite');
    status.style.cssText = 'font-size:14px;color:var(--text-secondary);margin:8px 0';
    var talk = make('input', { id: 'eg-talk', maxLength: 200, placeholder: 'Say something (optional)' }, root);
    talk.setAttribute('aria-label', 'Say something');
    talk.style.cssText = 'width:100%;margin-bottom:8px';
    var row = make('div', {}, root);
    row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
    var buttons = [];
    function addButton(id, label) {
      var button = make('button', { id: id, type: 'button', textContent: label }, row);
      buttons.push(button);
      return button;
    }
    var sent = false;
    function send(text) {
      if (sent) return;
      sent = true;
      var said = talk.value.trim();
      var message = text + (said ? '\n"' + said + '"' : '');
      buttons.forEach(function (button) { button.disabled = true; });
      if (typeof window.sendPrompt === 'function') {
        window.sendPrompt(message);
        status.textContent = 'Sent. ' + OPPONENT + ' is thinking';
      } else {
        status.textContent = 'Send this in the chat: ' + message;
      }
    }
    return {
      board: board,
      status: status,
      play: addButton('eg-play', 'Play \u2197'),
      undo: addButton('eg-undo', 'Undo'),
      addButton: addButton,
      send: send,
      isSent: function () { return sent; }
    };
  }

  /* ------------------------------------------------------------------- chess */

  var CHESS_RULES = 'https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js';
  var CHESS_PIECES = 'https://cdn.jsdelivr.net/npm/chessground@9.2.1/assets/chessground.cburnett.css';
  var PIECE_NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  var PROMOTIONS = ['q', 'n', 'r', 'b'];

  function chess(moves, you) {
    moves = moves || [];
    you = you === 'b' ? 'b' : 'w';
    var ui = shell('Chess board against ' + OPPONENT);
    ui.status.textContent = 'Loading the board';
    addStyle('eg-chess-style',
      '.eg-chess{display:grid;grid-template:repeat(8,minmax(0,1fr))/repeat(8,minmax(0,1fr));aspect-ratio:1;' +
      'border-radius:var(--radius,8px);overflow:hidden;user-select:none;-webkit-user-select:none}' +
      '.eg-chess>div{position:relative}' +
      '.eg-chess piece{position:absolute;inset:0;background-size:100%}' +
      '.eg-chess i{position:absolute;inset:36%;border-radius:50%;background:#0004}' +
      '.eg-chess i.ring{inset:5%;background:none;border:4px solid #0004}' +
      '.eg-chess b{position:absolute;font:500 11px/1 sans-serif}');
    if (!document.getElementById('eg-chess-pieces')) {
      make('link', { id: 'eg-chess-pieces', rel: 'stylesheet', href: CHESS_PIECES }, document.head || document.body);
    }
    var ready = window.Chess ? Promise.resolve() : loadScript(CHESS_RULES);
    ready.then(function () {
      startChess(ui, moves, you);
    }, function () {
      ui.status.textContent = 'The chess rules did not load. Tell ' + OPPONENT;
    });
  }

  function startChess(ui, moves, you) {
    var game = new window.Chess();
    var bad = null;
    for (var k = 0; k < moves.length; k++) {
      if (!game.move(moves[k], { sloppy: true })) { bad = moves[k]; break; }
    }
    var selected = null;   // square of the piece you picked up
    var pending = null;    // the move you made on the board and have not sent yet
    var promotion = 0;     // which piece a pawn turns into, an index into PROMOTIONS
    var grid = ui.board;
    grid.className = 'cg-wrap eg-chess';
    var promote = ui.addButton('eg-promote', '');
    promote.hidden = true;

    function canMove() {
      return !pending && !bad && !ui.isSent() && !game.game_over() && game.turn() === you;
    }

    function label(cell, text, place, ink) {
      var mark = make('b', { textContent: text }, cell);
      mark.style.cssText = place + ';color:' + ink;
    }

    function draw() {
      var history = game.history({ verbose: true });
      var last = history[history.length - 1] || {};
      var targets = selected ? game.moves({ square: selected, verbose: true }) : [];
      var inCheck = game.in_check();
      grid.textContent = '';
      for (var row = 0; row < 8; row++) {
        for (var col = 0; col < 8; col++) drawSquare(row, col, last, targets, inCheck);
      }
      promote.hidden = !(pending && pending.promotion);
      promote.textContent = 'Promote: ' + PIECE_NAME[PROMOTIONS[promotion]];
      ui.status.textContent =
        bad ? 'Could not read the move ' + bad + '. Tell ' + OPPONENT :
        game.in_checkmate() ? 'Checkmate. ' + (game.turn() === you ? OPPONENT + ' wins' : 'You win') :
        game.game_over() ? 'Draw' :
        pending ? 'Ready: ' + pending.san + '. Tap Play' :
        game.turn() === you ? 'Your move' + (inCheck ? '. You are in check' : '') :
        OPPONENT + ' to move';
    }

    function drawSquare(row, col, last, targets, inCheck) {
      var file = 'abcdefgh'[you === 'w' ? col : 7 - col];
      var rank = you === 'w' ? 8 - row : row + 1;
      var square = file + rank;
      var piece = game.get(square);
      var light = (row + col) % 2 === 0;
      var cell = make('div', {}, grid);
      var kingInCheck = inCheck && piece && piece.type === 'k' && piece.color === game.turn();
      var marked = square === last.from || square === last.to || square === selected;
      cell.style.background = kingInCheck ? '#E86A5F' :
        marked ? (light ? '#F6F69A' : '#BACA44') : (light ? '#EEEED2' : '#769656');
      if (piece) make('piece', { className: PIECE_NAME[piece.type] + (piece.color === 'w' ? ' white' : ' black') }, cell);
      var target = null;
      for (var t = 0; t < targets.length; t++) if (targets[t].to === square) target = targets[t];
      if (target) make('i', { className: piece ? 'ring' : '' }, cell);
      var ink = light ? '#769656' : '#EEEED2';
      if (col === 0) label(cell, rank, 'top:2px;left:3px', ink);
      if (row === 7) label(cell, file, 'bottom:1px;right:3px', ink);
      cell.onclick = function () {
        if (!canMove()) return;
        if (target) {
          promotion = 0;
          pending = game.move({ from: selected, to: square, promotion: PROMOTIONS[0] });
          selected = null;
        } else {
          selected = piece && piece.color === you ? square : null;
        }
        draw();
      };
    }

    promote.onclick = function () {
      if (!pending || ui.isSent()) return;
      var from = pending.from, to = pending.to;
      game.undo();
      promotion = (promotion + 1) % PROMOTIONS.length;
      pending = game.move({ from: from, to: to, promotion: PROMOTIONS[promotion] });
      draw();
    };
    ui.play.onclick = function () {
      if (!pending) { ui.status.textContent = 'Move a piece first'; return; }
      ui.send('my move: ' + pending.san);
    };
    ui.undo.onclick = function () {
      if (pending) game.undo();
      pending = null;
      selected = null;
      draw();
    };
    window.__game = {
      kind: 'chess',
      state: function () {
        return { history: game.history(), pending: pending && pending.san, selected: selected, check: game.in_check(), bad: bad };
      }
    };
    draw();
  }

  /* ---------------------------------------------------------------------- go */

  var GO_COLUMNS = 'ABCDEFGHJKLMNOPQRST';   // no I, as on a real board
  var KOMI = 7.5;

  function go(moves, you, size) {
    moves = moves || [];
    size = size >= 5 && size <= 19 ? Math.floor(size) : 9;
    var mine = you === 'w' ? 2 : 1;          // 1 is Black, 2 is White
    var ui = shell('Go board against ' + OPPONENT);
    var pass = ui.addButton('eg-pass', 'Pass \u2197');
    var svg = makeSvg(ui.board, 'border-radius:var(--radius,8px);background:#DCB35C');

    var stones = [];
    for (var i = 0; i < size * size; i++) stones.push(0);
    var ko = -1;               // the one point that may not be retaken right now
    var captures = [0, 0, 0];  // stones taken by Black and by White
    var passes = 0;            // passes in a row
    var last = -1;             // the last stone played
    var pending = -1;          // your stone on the board that is not sent yet
    var saved = null;          // the position before your pending stone
    var bad = null;

    function neighbours(point) {
      var out = [], x = point % size;
      if (x > 0) out.push(point - 1);
      if (x < size - 1) out.push(point + 1);
      if (point >= size) out.push(point - size);
      if (point < size * size - size) out.push(point + size);
      return out;
    }

    // The chain of stones that `point` belongs to, and how many liberties it has.
    function group(point) {
      var colour = stones[point], chain = [point], liberties = 0, seen = {};
      seen[point] = true;
      for (var k = 0; k < chain.length; k++) {
        neighbours(chain[k]).forEach(function (next) {
          if (seen[next]) return;
          seen[next] = true;
          if (!stones[next]) liberties++;
          else if (stones[next] === colour) chain.push(next);
        });
      }
      return { chain: chain, liberties: liberties };
    }

    // Puts a stone down if the rules allow it. Returns false for an occupied point, ko or suicide.
    function place(point, colour) {
      if (stones[point] || point === ko) return false;
      stones[point] = colour;
      var taken = [];
      neighbours(point).forEach(function (next) {
        if (stones[next] !== 3 - colour) return;
        var enemy = group(next);
        if (enemy.liberties) return;
        enemy.chain.forEach(function (stone) { stones[stone] = 0; taken.push(stone); });
      });
      var own = group(point);
      if (!own.liberties) { stones[point] = 0; return false; }
      ko = taken.length === 1 && own.chain.length === 1 && own.liberties === 1 ? taken[0] : -1;
      captures[colour] += taken.length;
      return true;
    }

    function parse(text) {
      var col = GO_COLUMNS.indexOf(String(text).charAt(0).toUpperCase());
      var row = parseInt(String(text).slice(1), 10);
      if (col < 0 || col >= size || !(row >= 1 && row <= size)) return -1;
      return (size - row) * size + col;
    }

    function name(point) {
      return GO_COLUMNS[point % size] + (size - Math.floor(point / size));
    }

    // Area count: stones on the board plus empty areas that touch only one colour.
    function score() {
      var area = [0, 0, 0], seen = {};
      stones.forEach(function (colour, point) {
        if (colour) { area[colour]++; return; }
        if (seen[point]) return;
        var region = [point], touches = 0;
        seen[point] = true;
        for (var k = 0; k < region.length; k++) {
          neighbours(region[k]).forEach(function (next) {
            if (stones[next]) touches |= stones[next];
            else if (!seen[next]) { seen[next] = true; region.push(next); }
          });
        }
        if (touches === 1 || touches === 2) area[touches] += region.length;
      });
      return 'Black ' + area[1] + ', White ' + (area[2] + KOMI) + ' with komi';
    }

    function myTurn() {
      return !bad && !ui.isSent() && passes < 2 && moves.length % 2 + 1 === mine;
    }

    function draw(note) {
      var html = '', edge = size > 9 ? 4 : 3, middle = (size + 1) / 2;
      for (var k = 1; k <= size; k++) {
        html += '<path d="M' + k + ' 1V' + size + 'M1 ' + k + 'H' + size + '" stroke="#0009" stroke-width=".04"/>';
      }
      [[edge, edge], [size + 1 - edge, edge], [middle, middle], [edge, size + 1 - edge], [size + 1 - edge, size + 1 - edge]]
        .forEach(function (p) { html += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r=".1" fill="#0009"/>'; });
      var letters = size > 13 ? 0.46 : size > 9 ? 0.42 : 0.36;   // column letters below, row numbers on the left
      for (var n = 1; n <= size; n++) {
        html += '<text x="' + n + '" y="' + (size + 0.86) + '" font-size="' + letters + '" text-anchor="middle" fill="#000b">' + GO_COLUMNS[n - 1] + '</text>' +
          '<text x=".28" y="' + (n + letters * 0.35) + '" font-size="' + letters + '" text-anchor="middle" fill="#000b">' + (size + 1 - n) + '</text>';
      }
      stones.forEach(function (colour, point) {
        if (!colour) return;
        var x = point % size + 1, y = Math.floor(point / size) + 1;
        html += '<circle cx="' + x + '" cy="' + y + '" r=".46" fill="' + (colour === 1 ? '#151515' : '#f4f4f4') +
          '" stroke="#0007" stroke-width=".04" opacity="' + (point === pending ? 0.6 : 1) + '"/>';
        if (point === last || point === pending) {
          html += '<circle cx="' + x + '" cy="' + y + '" r=".14" fill="' + (colour === 1 ? '#fff' : '#151515') + '"/>';
        }
      });
      svg.setAttribute('viewBox', '0 0 ' + (size + 1) + ' ' + (size + 1));
      svg.innerHTML = html;
      var line =
        bad ? 'Could not read the move ' + bad + '. Tell ' + OPPONENT :
        passes > 1 ? 'Game over. ' + score() :
        pending >= 0 ? 'Ready: ' + name(pending) + '. Tap Play' :
        moves.length % 2 + 1 === mine ? 'Your move' + (passes ? '. ' + OPPONENT + ' passed' : '') :
        OPPONENT + ' to move';
      ui.status.textContent = note || (bad ? line : line + '. Captures: black ' + captures[1] + ', white ' + captures[2]);
    }

    function takeBack() {
      if (pending < 0) return;
      stones = saved.stones; ko = saved.ko; captures = saved.captures;
      pending = -1;
    }

    for (var m = 0; m < moves.length; m++) {
      if (/^pass$/i.test(moves[m])) { passes++; ko = -1; last = -1; continue; }
      var point = parse(moves[m]);
      if (point < 0 || !place(point, m % 2 + 1)) { bad = moves[m]; break; }
      passes = 0;
      last = point;
    }

    svg.onclick = function (event) {
      var box = svg.getBoundingClientRect(), unit = (size + 1) / box.width;
      var x = Math.round((event.clientX - box.left) * unit) - 1;
      var y = Math.round((event.clientY - box.top) * unit) - 1;
      if (x < 0 || x >= size || y < 0 || y >= size || !myTurn()) return;
      takeBack();
      saved = { stones: stones.slice(), ko: ko, captures: captures.slice() };
      if (place(y * size + x, mine)) { pending = y * size + x; draw(); }
      else draw('You cannot play there');
    };
    ui.play.onclick = function () {
      if (pending < 0) { draw('Tap a point first'); return; }
      ui.send('go: ' + name(pending));
    };
    ui.undo.onclick = function () { takeBack(); draw(); };
    pass.onclick = function () {
      if (!myTurn()) return;
      takeBack();
      draw();
      ui.send('go: pass');
    };
    window.__game = {
      kind: 'go',
      state: function () {
        return { stones: stones.slice(), ko: ko, koName: ko >= 0 ? name(ko) : null, captures: captures.slice(),
          pending: pending, pendingName: pending >= 0 ? name(pending) : null, passes: passes, bad: bad };
      }
    };
    draw();
  }

  /* ------------------------------------------------------------------ golab */

  // A go board to try things on. Put any stone anywhere; captures still work.
  // Tap a stone to see the breaths (liberties) of everything it is joined to.
  function golab(moves, size) {
    moves = moves || [];
    size = size >= 5 && size <= 19 ? Math.floor(size) : 9;
    addStyle('eg-base', '.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}');
    addStyle('eg-lab', '#g button[aria-pressed="true"]{outline:2px solid currentColor;outline-offset:-2px}');
    var root = document.getElementById('g') || make('div', { id: 'g' }, document.body);
    root.textContent = '';
    make('h2', { className: 'sr-only', textContent: 'Go practice board' }, root);
    var svg = makeSvg(root, 'border-radius:var(--radius,8px);background:#DCB35C');
    var status = make('p', { id: 'eg-status' }, root);
    status.setAttribute('aria-live', 'polite');
    status.style.cssText = 'font-size:15px;line-height:1.45;min-height:44px;margin:10px 0';

    var stones = [], turn = 1, ko = -1, last = -1, shown = -1, past = [], tool = 'turns', start = null;
    for (var i = 0; i < size * size; i++) stones.push(0);

    function neighbours(point) {
      var out = [], x = point % size;
      if (x > 0) out.push(point - 1);
      if (x < size - 1) out.push(point + 1);
      if (point >= size) out.push(point - size);
      if (point < size * size - size) out.push(point + size);
      return out;
    }

    function group(board, point) {
      var chain = [point], breaths = [], seen = {};
      seen[point] = true;
      for (var k = 0; k < chain.length; k++) {
        neighbours(chain[k]).forEach(function (next) {
          if (seen[next]) return;
          seen[next] = true;
          if (!board[next]) breaths.push(next);
          else if (board[next] === board[point]) chain.push(next);
        });
      }
      return { chain: chain, breaths: breaths };
    }

    // Tries a stone. Returns the new position, or a string that says why it is not allowed.
    function tryStone(point, colour, checkKo) {
      if (checkKo && point === ko) return 'Ko. You can\u2019t take that back right away. Play somewhere else first.';
      var board = stones.slice(), taken = [];
      board[point] = colour;
      neighbours(point).forEach(function (next) {
        if (board[next] !== 3 - colour) return;
        var enemy = group(board, next);
        if (enemy.breaths.length) return;
        enemy.chain.forEach(function (stone) { board[stone] = 0; taken.push(stone); });
      });
      var own = group(board, point);
      if (!own.breaths.length) return 'Not allowed. No breath there, and it doesn\u2019t kill anything.';
      return {
        board: board, taken: taken.length,
        ko: taken.length === 1 && own.chain.length === 1 && own.breaths.length === 1 ? taken[0] : -1
      };
    }

    function parse(text) {
      var col = GO_COLUMNS.indexOf(String(text).charAt(0).toUpperCase());
      var row = parseInt(String(text).slice(1), 10);
      return col < 0 || col >= size || !(row >= 1 && row <= size) ? -1 : (size - row) * size + col;
    }
    function name(point) { return GO_COLUMNS[point % size] + (size - Math.floor(point / size)); }
    function word(colour) { return colour === 1 ? 'Black' : 'White'; }
    function count(n, noun) { return n + ' ' + noun + (n === 1 ? '' : 's'); }
    function position() { return { stones: stones, turn: turn, ko: ko, last: last }; }
    function restore(p) { stones = p.stones.slice(); turn = p.turn; ko = p.ko; last = p.last; shown = -1; }
    function remember() { past.push(position()); if (past.length > 300) past.shift(); }

    function draw(note) {
      var html = '', edge = size > 9 ? 4 : 3, middle = (size + 1) / 2, letters = size > 13 ? 0.46 : size > 9 ? 0.42 : 0.36;
      for (var k = 1; k <= size; k++) {
        html += '<path d="M' + k + ' 1V' + size + 'M1 ' + k + 'H' + size + '" stroke="#0009" stroke-width=".04"/>' +
          '<text x="' + k + '" y="' + (size + 0.86) + '" font-size="' + letters + '" text-anchor="middle" fill="#000b">' + GO_COLUMNS[k - 1] + '</text>' +
          '<text x=".28" y="' + (k + letters * 0.35) + '" font-size="' + letters + '" text-anchor="middle" fill="#000b">' + (size + 1 - k) + '</text>';
      }
      [[edge, edge], [size + 1 - edge, edge], [middle, middle], [edge, size + 1 - edge], [size + 1 - edge, size + 1 - edge]]
        .forEach(function (p) { html += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r=".1" fill="#0009"/>'; });
      var picked = shown >= 0 && stones[shown] ? group(stones, shown) : null;
      stones.forEach(function (colour, point) {
        if (!colour) return;
        var x = point % size + 1, y = Math.floor(point / size) + 1;
        var lit = picked && picked.chain.indexOf(point) >= 0, atari = group(stones, point).breaths.length === 1;
        html += '<circle cx="' + x + '" cy="' + y + '" r=".44" fill="' + (colour === 1 ? '#151515' : '#f4f4f4') +
          '" stroke="' + (lit ? '#ffd21f' : atari ? '#e0392b' : '#0007') + '" stroke-width="' + (lit || atari ? 0.11 : 0.04) + '"/>';
        if (point === last) html += '<circle cx="' + x + '" cy="' + y + '" r=".13" fill="' + (colour === 1 ? '#fff' : '#151515') + '"/>';
      });
      if (picked) picked.breaths.forEach(function (point) {
        html += '<circle cx="' + (point % size + 1) + '" cy="' + (Math.floor(point / size) + 1) + '" r=".22" fill="#0a8a3a"/>';
      });
      svg.setAttribute('viewBox', '0 0 ' + (size + 1) + ' ' + (size + 1));
      svg.innerHTML = html;
      status.textContent = note || (tool === 'erase' ? 'Tap a stone to remove it.' :
        tool === 'turns' ? word(turn) + ' to play. Tap a stone to see its breaths.' :
        'Placing ' + tool + '. Tap a stone to see its breaths.');
      back.disabled = !past.length;
    }

    function row() {
      var el = make('div', {}, root);
      el.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px';
      return el;
    }
    var tools = row(), actions = row(), toolButtons = [];
    [['turns', 'Take turns'], ['black', 'Black'], ['white', 'White'], ['erase', 'Erase']].forEach(function (t) {
      var button = make('button', { id: 'eg-tool-' + t[0], type: 'button', textContent: t[1] }, tools);
      toolButtons.push(button);
      button.onclick = function () { pick(t[0]); draw(); };
    });
    function pick(which) {
      tool = which;
      toolButtons.forEach(function (button) { button.setAttribute('aria-pressed', String(button.id === 'eg-tool-' + which)); });
    }
    var back = make('button', { id: 'eg-undo', type: 'button', textContent: 'Undo' }, actions);
    back.onclick = function () { if (past.length) { restore(past.pop()); draw(); } };
    if (moves.length) {
      make('button', { id: 'eg-reset', type: 'button', textContent: 'Our game' }, actions).onclick = function () {
        remember(); restore(start); draw('Back to our game.');
      };
    }
    make('button', { id: 'eg-clear', type: 'button', textContent: 'Empty board' }, actions).onclick = function () {
      remember();
      restore({ stones: stones.map(function () { return 0; }), turn: 1, ko: -1, last: -1 });
      draw();
    };
    make('button', { id: 'eg-ask', type: 'button', textContent: 'Show ' + OPPONENT + ' \u2197' }, actions).onclick = function () {
      function list(colour) {
        return stones.map(function (c, p) { return c === colour ? name(p) : ''; }).filter(Boolean).join(' ') || 'none';
      }
      var message = 'go lab: black ' + list(1) + '; white ' + list(2) + '; ' + word(turn).toLowerCase() + ' to play';
      if (typeof window.sendPrompt === 'function') window.sendPrompt(message);
      else status.textContent = 'Send this in the chat: ' + message;
    };

    svg.onclick = function (event) {
      var box = svg.getBoundingClientRect(), unit = (size + 1) / box.width;
      var x = Math.round((event.clientX - box.left) * unit) - 1, y = Math.round((event.clientY - box.top) * unit) - 1;
      if (x < 0 || x >= size || y < 0 || y >= size) return;
      var point = y * size + x;
      if (tool === 'erase') {
        if (!stones[point]) return;
        remember();
        stones = stones.slice(); stones[point] = 0; ko = -1; shown = -1;
        if (last === point) last = -1;
        draw();
        return;
      }
      if (stones[point]) {
        if (shown === point) { shown = -1; draw(); return; }
        shown = point;
        var g = group(stones, point);
        draw(word(stones[point]) + ': ' + (g.chain.length === 1 ? '1 stone' : count(g.chain.length, 'joined stone')) + ', ' +
          count(g.breaths.length, 'breath') + (g.breaths.length === 1 ? '. Atari!' : '.'));
        return;
      }
      var colour = tool === 'turns' ? turn : tool === 'black' ? 1 : 2;
      var result = tryStone(point, colour, tool === 'turns');
      if (typeof result === 'string') { draw(result); return; }
      remember();
      stones = result.board; ko = result.ko; last = point; turn = 3 - colour; shown = -1;
      draw(result.taken ? word(colour) + ' took ' + count(result.taken, 'stone') + '.' : null);
    };

    moves.some(function (move, m) {
      var colour = m % 2 + 1;
      turn = 3 - colour;
      if (/^pass$/i.test(move)) { ko = -1; last = -1; return false; }
      var point = parse(move), result = point < 0 || stones[point] ? 'bad' : tryStone(point, colour, true);
      if (typeof result === 'string') return true;
      stones = result.board; ko = result.ko; last = point;
      return false;
    });
    start = position();
    start.stones = stones.slice();
    pick('turns');
    window.__game = {
      kind: 'golab',
      state: function () { return { stones: stones.slice(), turn: turn, ko: ko, tool: tool, past: past.length }; }
    };
    draw();
  }

  /* ---------------------------------------------------------------------- xo */

  var XO_MARGIN = 4;      // empty squares kept around the marks
  var XO_SMALLEST = 13;   // the board never shows fewer squares than this per side
  var XO_LINES = [[1, 0], [0, 1], [1, 1], [1, -1]];

  function xo(moves, you) {
    moves = moves || [];
    var mine = you === 'o' ? 1 : 0;           // 0 is X, 1 is O. X moves first.
    var ui = shell('Five in a row against ' + OPPONENT);
    var svg = makeSvg(ui.board, '');
    var marks = {};        // "x,y" -> 0 or 1
    var pending = null;    // your square that is not sent yet
    var winner = null;     // the five (or more) squares that won
    var bad = null;

    moves.forEach(function (move) {
      if (bad) return;
      if (!move || move.length !== 2 || String(move) in marks) { bad = String(move); return; }
      marks[String(move)] = Object.keys(marks).length % 2;
    });

    // The part of the endless board that is shown: the marks plus a margin.
    function span(values) {
      if (!values.length) values = [0];
      var low = Math.min.apply(null, values) - XO_MARGIN;
      var high = Math.max.apply(null, values) + XO_MARGIN;
      var missing = XO_SMALLEST - (high - low + 1);
      if (missing > 0) { low -= Math.floor(missing / 2); high += missing - Math.floor(missing / 2); }
      return { start: low, count: high - low + 1 };
    }
    var cols = span(moves.map(function (move) { return move[0]; }));
    var rows = span(moves.map(function (move) { return move[1]; }));

    moves.forEach(function (move) {
      var owner = marks[String(move)];
      XO_LINES.forEach(function (step) {
        if (marks[[move[0] - step[0], move[1] - step[1]]] === owner) return;   // not the start of this line
        var line = [move];
        for (var k = 1; marks[[move[0] + step[0] * k, move[1] + step[1] * k]] === owner; k++) {
          line.push([move[0] + step[0] * k, move[1] + step[1] * k]);
        }
        if (line.length >= 5) winner = line;
      });
    });

    function myTurn() {
      return !bad && !winner && !ui.isSent() && moves.length % 2 === mine;
    }

    function draw(note) {
      var html = '', path = '', k;
      var tint = function (square, colour) {
        html += '<rect x="' + square[0] + '" y="' + square[1] + '" width="1" height="1" fill="' + colour + '"/>';
      };
      if (winner) winner.forEach(function (square) { tint(square, '#EF9F2788'); });
      else if (moves.length) tint(moves[moves.length - 1], '#8885');
      for (k = 0; k <= cols.count; k++) path += 'M' + (cols.start + k) + ' ' + rows.start + 'v' + rows.count;
      for (k = 0; k <= rows.count; k++) path += 'M' + cols.start + ' ' + (rows.start + k) + 'h' + cols.count;
      html += '<path d="' + path + '" style="stroke:var(--border-strong,#8886)" stroke-width=".04" fill="none"/>';
      moves.concat(pending ? [pending] : []).forEach(function (move, index) {
        var x = move[0], y = move[1], faint = move === pending ? 0.5 : 1;
        if (index % 2) {
          html += '<circle cx="' + (x + 0.5) + '" cy="' + (y + 0.5) + '" r=".3" fill="none" stroke="#D85A30" stroke-width=".13" opacity="' + faint + '"/>';
        } else {
          html += '<path d="M' + (x + 0.24) + ' ' + (y + 0.24) + 'l.52 .52m0-.52l-.52 .52" stroke="#378ADD" stroke-width=".13" stroke-linecap="round" opacity="' + faint + '"/>';
        }
      });
      svg.setAttribute('viewBox', [cols.start - 0.05, rows.start - 0.05, cols.count + 0.1, rows.count + 0.1].join(' '));
      svg.innerHTML = html;
      ui.status.textContent = note || (
        bad ? 'Could not read the move ' + bad + '. Tell ' + OPPONENT :
        winner ? (marks[String(winner[0])] === mine ? 'You win' : OPPONENT + ' wins') + ' with five in a row' :
        pending ? 'Ready. Tap Play' :
        moves.length % 2 === mine ? 'Your move. You are ' + (mine ? 'O' : 'X') :
        OPPONENT + ' to move');
    }

    svg.onclick = function (event) {
      if (!myTurn()) return;
      var box = svg.getBoundingClientRect();
      var x = Math.floor((event.clientX - box.left) / box.width * (cols.count + 0.1) - 0.05) + cols.start;
      var y = Math.floor((event.clientY - box.top) / box.height * (rows.count + 0.1) - 0.05) + rows.start;
      if (x < cols.start || x >= cols.start + cols.count || y < rows.start || y >= rows.start + rows.count) return;
      if (String([x, y]) in marks) return;
      pending = [x, y];
      draw();
    };
    ui.play.onclick = function () {
      if (!pending) { draw('Tap a square first'); return; }
      ui.send('xo: ' + pending[0] + ',' + pending[1]);
    };
    ui.undo.onclick = function () { pending = null; draw(); };
    window.__game = {
      kind: 'xo',
      state: function () {
        return { pending: pending, winner: winner, view: [cols.start, rows.start, cols.count, rows.count], bad: bad };
      }
    };
    draw();
  }

  window.chess = chess;
  window.go = go;
  window.golab = golab;
  window.xo = xo;
})();
