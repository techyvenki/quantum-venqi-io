/* Data-driven lesson player. A lesson file sets window.VENQI_LESSON = { id, goals, scenes }.
   Each scene: { short, title, tag, text, key, quiz, say[], legend[[label,colour]], draw(api) }.
   Lesson text is rendered as HTML, so lesson files must only ever hold your own trusted content. */
(function () {
  'use strict';
  var $ = function (role) { return document.querySelector('[data-role="' + role + '"]'); };
  var root = document.documentElement;
  function paintTheme() { $('theme').textContent = root.dataset.theme === 'dark' ? 'Light' : 'Dark'; }
  try {
    var theme = localStorage.getItem('venqi-course-theme');
    if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  } catch (e) {}
  paintTheme();

  var lesson = window.VENQI_LESSON;
  if (!lesson) return;

  var player = $('player'), svg = $('svg'), caption = $('caption'), jump = $('jump');
  var track = $('track'), reading = $('reading'), drawer = $('drawer'), modules = $('modules');
  var scenes = lesson.scenes, idx = 0, speeds = [1, 1.25, 1.5, 0.75], speed = 1;
  var playing = false, voice = false, cc = false, line = 0, timer = null, run = 0, painted = false;
  var progressKey = 'venqi-course-' + lesson.id;
  var seen = load(progressKey, {}), done = load('venqi-course-done', []);
  var links = Array.prototype.slice.call(modules.querySelectorAll('a[data-lesson]'));
  var here = modules.querySelector('[aria-current]');
  var nextLesson = links[links.indexOf(here) + 1];

  /* Stored values are only trusted if they still have the expected shape. */
  function load(k, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(k));
      return v && typeof v === 'object' && Array.isArray(v) === Array.isArray(fallback) ? v : fallback;
    } catch (e) { return fallback; }
  }
  function save(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* ---------- diagram helpers: quantum-circuit symbols and Bloch spheres, drawn here ---------- */
  var ink = { violet: '#7a5cf0', teal: '#14a091', amber: '#c8901c', blue: '#3d7be0', grey: '#7d849c', pink: '#d6488a' };
  var draw = {
    text: function (x, y, value, cls, extra) {
      return '<text x="' + x + '" y="' + y + '" text-anchor="middle" class="' + (cls || 'lbl') + '" ' + (extra || '') + '>' + esc(value) + '</text>';
    },
    /* A circuit gate box centred on (x, y). */
    gate: function (x, y, color, glyph, label, sub, size) {
      var w = size || 64, f = w > 40 ? w / 3.4 : 17;
      return '<g class="pop"><rect class="gate" x="' + (x - w / 2) + '" y="' + (y - w / 2) + '" width="' + w + '" height="' + w + '" rx="6" stroke="' + ink[color] + '"/>' +
        (glyph ? draw.text(x, y + f / 3, glyph, 'glyph', 'style="font-size:' + f + 'px;fill:' + ink[color] + '"') : '') + '</g>' +
        (label ? draw.text(x, y + w / 2 + 22, label) : '') + (sub ? draw.text(x, y + w / 2 + 39, sub, 'sub') : '');
    },
    /* The standard circuit symbol for measurement. */
    meter: function (x, y, label, sub) {
      return draw.gate(x, y, 'grey', '', label, sub) +
        '<path d="M' + (x - 19) + ' ' + (y + 10) + 'A19 19 0 0 1 ' + (x + 19) + ' ' + (y + 10) + 'M' + x + ' ' + (y + 10) + 'L' + (x + 14) + ' ' + (y - 17) + '" fill="none" stroke="' + ink.grey + '" stroke-width="2.5" stroke-linecap="round"/>';
    },
    /* Bloch sphere for the qubit a|0> + b|1>, amplitudes as [re, im]. |+> points to the front, |-> to the back. */
    sphere: function (x, y, r, a, b, label, sub, poles) {
      var bx = 2 * (a[0] * b[0] + a[1] * b[1]), by = 2 * (a[0] * b[1] - a[1] * b[0]);
      var bz = a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1];
      var tx = x + r * (by - 0.45 * bx), ty = y - r * (bz - 0.35 * bx);
      return '<g class="pop"><circle class="sphere" cx="' + x + '" cy="' + y + '" r="' + r + '"/>' +
        '<ellipse class="wire dashed" cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + r * 0.3 + '"/>' +
        '<path class="axis" d="M' + x + ' ' + (y - r) + 'V' + (y + r) + 'M' + x + ' ' + y + 'H' + (x + r) + 'M' + x + ' ' + y + 'l' + -0.45 * r + ' ' + 0.35 * r + '"/>' +
        '<path d="M' + x + ' ' + y + 'L' + tx + ' ' + ty + '" stroke="#f08c4b" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="' + tx + '" cy="' + ty + '" r="7" fill="#f08c4b" stroke="#fff" stroke-width="2"/></g>' +
        draw.text(x, y - r - 9, '|0⟩', 'val') + draw.text(x, y + r + 17, '|1⟩', 'val') +
        (poles ? draw.text(x - 0.6 * r - 16, y + 0.47 * r + 14, '|+⟩', 'val') + draw.text(x + 0.6 * r + 16, y - 0.47 * r - 6, '|−⟩', 'val') : '') +
        (label ? draw.text(x, y + r + 40, label) : '') + (sub ? draw.text(x, y + r + 57, sub, 'sub') : '');
    },
    /* A probability bar standing on the y = 266 baseline. */
    bar: function (x, p, color, label) {
      var height = 3 + p * 150;
      return '<rect class="col" x="' + (x - 24) + '" y="' + (266 - height) + '" width="48" height="' + height + '" fill="' + ink[color] + '"/>' +
        draw.text(x, 258 - height, Math.round(p * 100) + '%', 'val') + draw.text(x, 288, label);
    },
    chip: function (x, y, value) {
      var w = value.length * 8 + 20;
      return '<g class="pop"><rect class="panel" x="' + (x - w / 2) + '" y="' + (y - 15) + '" width="' + w + '" height="24" rx="4"/>' + draw.text(x, y + 2, value, 'val') + '</g>';
    },
    card: function (x, y, title, rows) {
      var w = Math.max(title.length * 9, Math.max.apply(null, rows.map(function (r) { return r.length; })) * 8) + 26;
      return '<g class="pop"><rect class="panel" x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + (34 + rows.length * 19) + '" rx="6"/>' +
        draw.text(x, y + 19, title.toUpperCase(), 'sub') +
        rows.map(function (r, i) { return draw.text(x, y + 40 + i * 19, r, 'val', 'xml:space="preserve"'); }).join('') + '</g>';
    },
    /* A circuit wire with right-angle bends; a colour adds a moving signal. classical = double line, as after a measurement. */
    wire: function (x1, y1, x2, y2, color, classical) {
      var path = function (dy) { return 'M' + x1 + ' ' + (y1 + dy) + 'H' + (x1 + x2) / 2 + 'V' + (y2 + dy) + 'H' + x2; };
      return '<path class="wire" d="' + (classical ? path(-3) + path(3) : path(0)) + '"/>' +
        (color ? '<path class="signal" stroke="' + color + '" d="' + path(0) + '"/>' : '');
    }
  };

  var api = {
    draw: draw,
    svg: function (markup) {
      svg.classList.toggle('still', painted);
      svg.innerHTML = markup;
      if (!painted) fit();
      painted = true;
    },
    controls: function (markup) {
      var el = $('controls');
      el.onclick = null;
      el.innerHTML = markup;
      return el;
    },
    /* A row of [value, label] buttons; pass current = null for actions without a selected state. */
    buttons: function (list, current, onPick) {
      var el = api.controls(list.map(function (b) {
        return '<button type="button" data-v="' + b[0] + '"' + (current === null ? '' : ' aria-pressed="' + (b[0] === current) + '"') + '>' + b[1] + '</button>';
      }).join(''));
      el.onclick = function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        onPick(b.dataset.v);
        /* if onPick redrew the row, keep keyboard focus on the same choice */
        var again = el.querySelector('[data-v="' + b.dataset.v + '"]');
        if (again && again !== b) again.focus();
      };
    },
    say: function (message) { $('feedback').textContent = message; },
    stats: function (pairs) {
      $('stats').innerHTML = pairs.map(function (p) { return '<div><dt>' + esc(p[0]) + '</dt><dd>' + esc(p[1]) + '</dd></div>'; }).join('');
    }
  };

  /* ---------- rendering ---------- */
  /* Crop the empty sides so the diagram stays as large as possible on any screen width. */
  function fit() {
    var box = svg.getBBox();
    svg.setAttribute('viewBox', (box.x - 14) + ' 0 ' + (box.width + 28) + ' 340');
  }

  function renderReading() {
    var s = scenes[idx];
    var quiz = s.quiz ? '<fieldset class="quiz"><legend>Quick check</legend><p>' + esc(s.quiz.q) + '</p>' +
      s.quiz.options.map(function (o, i) { return '<button type="button" data-answer="' + i + '">' + esc(o) + '</button>'; }).join('') +
      '<p data-role="why" role="status"></p></fieldset>' : '';
    var goals = idx === 0 ? '<p class="step">After this lesson you can</p><ul>' + lesson.goals.map(function (g) {
      return '<li>' + esc(g[1]) + ' (step ' + g[0] + ')</li>';
    }).join('') + '</ul>' : '';
    reading.innerHTML = '<div class="read-main">' + s.text + '</div><div class="read-side">' +
      '<div class="take"><strong>Takeaway</strong><p>' + s.key + '</p></div>' + quiz + goals +
      '<p class="keys">Keys: ← → change step · Space auto-play · / find a topic</p></div>';
  }

  function renderProgress() {
    track.querySelectorAll('button').forEach(function (b, i) {
      b.className = seen[i] ? 'done' : '';
      if (i === idx) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    jump.value = idx;
    var viewed = scenes.filter(function (s, i) { return seen[i]; }).length;
    if (here && viewed === scenes.length && done.indexOf(here.pathname) < 0) {
      done.push(here.pathname);
      save('venqi-course-done', done);
    }
    var total = 0, complete = 0;
    links.forEach(function (a) {
      var p = done.indexOf(a.pathname) >= 0 ? 1 : (a === here ? viewed / scenes.length : 0);
      total += p;
      if (p === 1) complete++;
      a.querySelector('.mark').style.setProperty('--p', p * 100);
    });
    $('course-count').textContent = complete + ' of ' + links.length + ' lessons done';
    $('course-bar').style.width = (total / links.length * 100) + '%';
  }

  function go(next) {
    stopNarration();
    idx = (next + scenes.length) % scenes.length;
    line = 0;
    seen[idx] = 1;
    save(progressKey, seen);
    try { history.replaceState(null, '', '#step-' + (idx + 1)); } catch (e) {}
    var s = scenes[idx], last = idx === scenes.length - 1;
    $('now').innerHTML = '<span>' + esc(s.tag) + ' · step ' + (idx + 1) + ' of ' + scenes.length + '</span><h2>' + esc(s.title) + '</h2>';
    $('legend').innerHTML = (s.legend || []).map(function (l) { return '<li style="--c:' + l[1] + '">' + esc(l[0]) + '</li>'; }).join('');
    $('prev').disabled = idx === 0;
    $('next').textContent = !last ? 'Continue →' : (nextLesson ? 'Next lesson →' : 'Start over');
    api.say('');
    api.controls('');
    api.stats([]);
    painted = false;
    svg.setAttribute('aria-label', 'Diagram: ' + s.title);
    s.draw(api);
    renderReading();
    renderProgress();
    if (playing) narrate(); else showCaption();
  }

  /* ---------- auto-play and narration ---------- */
  function showCaption() {
    caption.textContent = scenes[idx].say[Math.min(line, scenes[idx].say.length - 1)];
    caption.hidden = !cc;
  }
  function stopNarration() {
    run++;
    clearTimeout(timer);
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  function narrate() {
    stopNarration();
    var mine = run, say = scenes[idx].say;
    if (line >= say.length) line = 0;
    showCaption();
    var finished = function () {
      if (mine !== run) return;
      line++;
      if (line < say.length) narrate();
      else if (idx < scenes.length - 1) timer = setTimeout(function () { if (mine === run) go(idx + 1); }, 1400 / speed);
      else setPlaying(false);
    };
    var duration = Math.max(2600, say[line].split(' ').length * 380) / speed;
    if (voice && window.speechSynthesis) {
      var u = new SpeechSynthesisUtterance(say[line]);
      u.lang = 'en-US';
      u.rate = speed;
      u.onend = finished;
      /* no usable voice: fall back to caption timing instead of racing ahead */
      u.onerror = function () { if (mine === run) timer = setTimeout(finished, duration); };
      speechSynthesis.speak(u);
    } else {
      timer = setTimeout(finished, duration);
    }
  }
  function setPlaying(on) {
    playing = on;
    $('play').setAttribute('aria-pressed', on);
    if (on) narrate(); else stopNarration();
  }
  function toggle(button, on) {
    button.setAttribute('aria-pressed', on);
    return on;
  }

  /* ---------- controls ---------- */
  track.innerHTML = scenes.map(function (s, i) {
    var name = esc((i + 1) + '. ' + s.short);
    return '<li><button type="button" data-step="' + i + '" title="' + name + '" aria-label="Step ' + name + '"></button></li>';
  }).join('');
  jump.innerHTML = scenes.map(function (s, i) { return '<option value="' + i + '">' + (i + 1) + '. ' + esc(s.short) + '</option>'; }).join('');
  jump.addEventListener('change', function () { go(Number(this.value)); });
  track.addEventListener('click', function (e) {
    var b = e.target.closest('[data-step]');
    if (b) go(Number(b.dataset.step));
  });
  $('prev').addEventListener('click', function () { if (idx) go(idx - 1); });
  $('next').addEventListener('click', function () {
    if (idx === scenes.length - 1 && nextLesson) location.assign(nextLesson.pathname);
    else go(idx + 1);
  });
  $('play').addEventListener('click', function () { setPlaying(!playing); });
  $('restart').addEventListener('click', function () { go(0); });
  $('voice').addEventListener('click', function () {
    voice = toggle(this, !voice);
    if (voice && !playing) setPlaying(true); else if (playing) narrate(); else stopNarration();
  });
  $('cc').addEventListener('click', function () {
    cc = toggle(this, !cc);
    showCaption();
  });
  $('speed').addEventListener('click', function () {
    speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    this.textContent = speed + '×';
    if (playing) narrate();
  });
  $('full').addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (player.requestFullscreen) player.requestFullscreen();
  });
  /* Using the diagram hands control to the learner, so auto-play stops. */
  $('controls').addEventListener('pointerdown', function () { if (playing) setPlaying(false); });
  $('controls').addEventListener('keydown', function () { if (playing) setPlaying(false); });

  reading.addEventListener('click', function (e) {
    var answer = e.target.closest('[data-answer]');
    if (!answer) return;
    if (playing) setPlaying(false);
    var quiz = scenes[idx].quiz, right = Number(answer.dataset.answer) === quiz.answer;
    answer.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.remove('right', 'wrong'); });
    answer.classList.add(right ? 'right' : 'wrong');
    answer.parentNode.querySelector('[data-role="why"]').textContent = right ? 'Correct. ' + quiz.why : 'Not quite. Try again.';
  });

  /* ---------- course map ---------- */
  function openMap(open) {
    drawer.hidden = !open;
    $('map').setAttribute('aria-expanded', open);
    $('map').textContent = open ? '✕ Close' : '☰ Course map';
  }
  $('map').addEventListener('click', function () { openMap(drawer.hidden); });
  modules.addEventListener('click', function (e) {
    var b = e.target.closest('.module > button');
    if (!b) return;
    var open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', open);
    b.nextElementSibling.hidden = !open;
  });
  $('search').addEventListener('input', function () {
    var q = this.value.trim().toLowerCase();
    modules.querySelectorAll('.module').forEach(function (m) {
      var any = false;
      m.querySelectorAll('li').forEach(function (li) {
        li.hidden = li.textContent.toLowerCase().indexOf(q) < 0;
        any = any || !li.hidden;
      });
      var open = q ? any : !!m.querySelector('[aria-current]');
      m.hidden = !any;
      m.querySelector('ul').hidden = !open;
      m.querySelector('button').setAttribute('aria-expanded', open);
    });
  });

  $('theme').addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save('venqi-course-theme', root.dataset.theme);
    paintTheme();
  });

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = e.target.tagName;
    if (e.key === 'Escape') { openMap(false); return; }
    if (tag === 'INPUT' || tag === 'SELECT') return;
    if (e.key === '/') { e.preventDefault(); openMap(true); $('search').focus(); }
    else if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') { e.preventDefault(); setPlaying(!playing); }
    else if (e.key === 'ArrowRight') go(idx + 1);
    else if (e.key === 'ArrowLeft' && idx) go(idx - 1);
  });

  document.addEventListener('visibilitychange', function () { if (document.hidden && playing) setPlaying(false); });

  var start = /^#step-(\d+)$/.exec(location.hash);
  go(start ? Math.min(scenes.length, Math.max(1, Number(start[1]))) - 1 : 0);
})();
