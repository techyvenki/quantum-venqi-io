/* Lesson data: single systems. Topic order follows IBM Quantum "Basics of Quantum Information",
   Lesson 1; all wording, examples and diagrams are original to venqi.io. */
(function () {
  'use strict';
  var R = Math.SQRT1_2;
  var state = { p: 75, zeros: 0, ones: 0, last: '—', op: 'not', theta: 90, sign: 1, preset: 'plus', q: [[1, 0], [0, 0]], gates: [], key: [] };

  /* complex numbers as [re, im] */
  function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
  function mul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
  function prob(a) { return a[0] * a[0] + a[1] * a[1]; }
  function apply(m, v) { return [add(mul(m[0][0], v[0]), mul(m[0][1], v[1])), add(mul(m[1][0], v[0]), mul(m[1][1], v[1]))]; }
  function num(x) { return (Math.abs(x) < 0.0005 ? 0 : x).toFixed(2); }
  function amp(a) {
    var re = num(a[0]), im = num(a[1]);
    if (+im === 0) return re;
    var i = im.replace('-', '') + 'i';
    if (+re === 0) return (+im < 0 ? '-' : '') + i;
    return re + (+im < 0 ? '-' : '+') + i;
  }
  function percent(x) { return Math.round(x * 100) + '%'; }
  function sample(p0) {
    var u = new Uint32Array(1);
    window.crypto.getRandomValues(u);
    return u[0] / 4294967296 < p0 ? 0 : 1;
  }

  var Z = [0, 0], one = [1, 0];
  var gates = {
    X: [[Z, one], [one, Z]],
    Y: [[Z, [0, -1]], [[0, 1], Z]],
    Z: [[one, Z], [Z, [-1, 0]]],
    H: [[[R, 0], [R, 0]], [[R, 0], [-R, 0]]],
    S: [[one, Z], [Z, [0, 1]]],
    T: [[one, Z], [Z, [R, R]]]
  };
  var presets = {
    plus: { label: '|+⟩', v: [[R, 0], [R, 0]] },
    minus: { label: '|−⟩', v: [[R, 0], [-R, 0]] },
    zero: { label: '|0⟩', v: [[1, 0], [0, 0]] },
    other: { label: '(1+2i)/3 |0⟩ − 2/3 |1⟩', v: [[1 / 3, 2 / 3], [-2 / 3, 0]] }
  };
  var ops = {
    not: { label: 'NOT', m: [[0, 1], [1, 0]], note: 'Swaps the two values.' },
    keep: { label: 'Keep', m: [[1, 0], [0, 1]], note: 'Leaves the bit alone (identity).' },
    reset: { label: 'Set to 0', m: [[1, 1], [0, 0]], note: 'Whatever comes in, 0 goes out.' },
    set: { label: 'Set to 1', m: [[0, 0], [1, 1]], note: 'Whatever comes in, 1 goes out.' },
    noisy: { label: 'Noisy flip', m: [[1, 0.5], [0, 0.5]], note: 'Random: 0 stays 0; 1 flips half of the time.' }
  };

  function columns(d, x, p0, p1, labels) {
    return '<path class="wire" d="M' + (x - 42) + ' 266h184"/>' + d.bar(x, p0, 'teal', labels[0]) + d.bar(x + 100, p1, 'violet', labels[1]);
  }
  var plus = [[R, 0], [R, 0]];

  var scenes = [
    {
      short: 'The problem', tag: 'Why',
      title: 'A bank needs a key nobody can guess',
      text: '<p>Your banking app protects a payment with a <strong>secret key</strong>: a long string of 0s and 1s. If anyone can predict those bits, the protection is gone.</p><p>Ordinary programs follow rules, so they need an unpredictable ingredient from somewhere. A single <strong>qubit</strong> can supply one. We will build that idea step by step.</p>',
      key: 'One idea carries the whole lesson: <b>how do we describe, change and read one system that holds information?</b>',
      quiz: { q: 'What makes a secret key safe?', options: ['It is short and easy to remember', 'Its bits cannot be predicted', 'It is the same for every payment'], answer: 1, why: 'Unpredictability is the point.' },
      say: ['Your banking app needs a secret key made of zeros and ones.', 'The bits must be impossible to guess.', 'A single qubit can help. Let us see how.'],
      legend: [['request', '#f08c4b'], ['key bits', '#8d73ff']],
      draw: function (api) {
        var d = api.draw;
        api.stats([['Bits needed', '256'], ['Possible keys', '2²⁵⁶']]);
        api.svg(d.wire(162, 150, 310, 150, '#f08c4b') + d.wire(450, 150, 598, 150, '#8d73ff') +
          d.gate(130, 150, 'pink', 'app', 'Your bank app', 'asks for a secret key') +
          d.sphere(380, 150, 70, plus[0], plus[1], 'Qubit', 'a source of randomness') +
          d.gate(630, 150, 'amber', 'key', 'Secret key', '0110 1001 …'));
      }
    },
    {
      short: 'Bits', tag: 'Idea',
      title: 'A system is in one of a set of classical states',
      text: '<p>Call the thing that stores information <strong>X</strong>. The list of values it can hold is its <strong>classical state set</strong>, written Σ (sigma).</p><div class="math">bit      Σ = {0, 1}\ndie      Σ = {1,2,3,4,5,6}\nfan dial Σ = {off,low,med,high}</div><p>Σ is finite and needs at least two values, otherwise there is nothing to tell apart.</p>',
      key: 'A classical state is one clear, distinguishable setting. A bit is the smallest useful one.',
      quiz: { q: 'What is Σ for a light switch?', options: ['{on, off}', '{on}', 'All real numbers'], answer: 0, why: 'Two distinguishable settings, just like a bit.' },
      say: ['Call the information holder X.', 'The values it can take form its classical state set, sigma.', 'For a bit, sigma is zero and one.'],
      legend: [['possible values', '#63c0b3']],
      draw: function (api) {
        var d = api.draw;
        api.stats([['Bit states', '2'], ['Die states', '6'], ['Fan states', '4']]);
        api.svg(d.gate(150, 150, 'teal', '0 1', 'Bit', '{0, 1}', 80) +
          d.gate(360, 150, 'violet', '⚄', 'Die', '{1 … 6}', 100) +
          d.gate(570, 150, 'amber', '✳', 'Fan dial', 'off · low · med · high', 80));
      }
    },
    {
      short: 'Probability', tag: 'Try it',
      title: 'Not sure? Write a probability vector',
      text: '<p>If you do not know the value of a bit, describe your knowledge with probabilities. Stack them in a column, one entry per state:</p><div class="math">    ⎡ Pr(X = 0) ⎤\nv = ⎣ Pr(X = 1) ⎦</div><p>Every entry is <strong>zero or more</strong>, and together they <strong>add up to 1</strong>. Move the slider and watch both rules hold.</p>',
      key: 'A probability vector describes <b>what we know</b>. The bit itself still holds one value.',
      quiz: { q: 'Which is a valid probability vector?', options: ['[0.7, 0.7]', '[1.2, −0.2]', '[0.25, 0.75]'], answer: 2, why: 'No negative entries, and the sum is 1.' },
      say: ['When we are unsure, we list a probability for each state.', 'No entry can be negative, and they add up to one.', 'Move the slider to change what we know.'],
      legend: [['outcome 0', '#63c0b3'], ['outcome 1', '#927ce8']],
      draw: function (api) {
        var d = api.draw;
        function paint() {
          var p = state.p / 100;
          api.stats([['Pr(0)', p.toFixed(2)], ['Pr(1)', (1 - p).toFixed(2)], ['Sum', '1.00']]);
          api.svg(columns(d, 210, p, 1 - p, ['state 0', 'state 1']) + d.card(530, 110, 'vector v', ['⎡ ' + p.toFixed(2) + ' ⎤', '⎣ ' + (1 - p).toFixed(2) + ' ⎦']));
        }
        var el = api.controls('<label>Chance of 0 <input type="range" min="0" max="100" value="' + state.p + '"><output>' + state.p + '%</output></label>');
        el.querySelector('input').oninput = function () {
          state.p = Number(this.value);
          el.querySelector('output').textContent = this.value + '%';
          paint();
        };
        paint();
      }
    },
    {
      short: 'Kets', tag: 'Idea',
      title: 'Dirac notation: a short name for vectors',
      text: '<p>A <strong>ket</strong> |a⟩ is a column with a 1 in position a and 0 elsewhere. It means “definitely in state a”.</p><div class="math">|0⟩ = ⎡1⎤   |1⟩ = ⎡0⎤\n      ⎣0⎦         ⎣1⎦\n\n⎡3/4⎤ = 3/4|0⟩ + 1/4|1⟩\n⎣1/4⎦</div><p>A <strong>bra</strong> ⟨a| is the matching row. ⟨a|b⟩ is 1 when a = b and 0 otherwise.</p>',
      key: 'Every vector is a mix of kets. |0⟩ and |1⟩ are the <b>standard basis</b> for a bit.',
      quiz: { q: 'What is ⟨0|1⟩?', options: ['1', '0', '|01⟩'], answer: 1, why: 'Different labels give 0.' },
      say: ['A ket is a column vector for one definite state.', 'Ket zero is one, zero. Ket one is zero, one.', 'Any probability vector is a weighted sum of kets.'],
      legend: [['weighted kets', '#f08c4b']],
      draw: function (api) {
        var d = api.draw;
        api.stats([['⟨0|0⟩', '1'], ['⟨0|1⟩', '0']]);
        api.svg(d.wire(202, 90, 510, 150, '#f08c4b') + d.wire(202, 230, 510, 180, '#f08c4b') +
          d.gate(170, 90, 'teal', '|0⟩', '|0⟩ = [1, 0]') + d.gate(170, 230, 'violet', '|1⟩', '|1⟩ = [0, 1]') +
          d.gate(560, 165, 'blue', 'v', 'v = ¾|0⟩ + ¼|1⟩', 'one vector, two weights', 100) +
          d.chip(276, 90, '× ¾') + d.chip(276, 230, '× ¼'));
      }
    },
    {
      short: 'Measure', tag: 'Try it',
      title: 'Looking gives one value, and updates what you know',
      text: '<p>Measuring the bit shows <strong>one</strong> state, picked with the probabilities in the vector. You never see “0.75 of a zero”.</p><p>Once you have seen value a, you are certain, so your vector becomes <strong>|a⟩</strong>. Measuring the same bit again gives the same answer.</p><p>The counts here come from many fresh copies, each prepared as ¾, ¼.</p>',
      key: 'Probabilities show up only across <b>many trials</b>. A single trial is just 0 or 1.',
      quiz: { q: 'You measured the bit and saw 1. What is your vector now?', options: ['[0.75, 0.25]', '|1⟩', '[0.5, 0.5]'], answer: 1, why: 'You now know the value for certain.' },
      say: ['Measuring shows exactly one value.', 'After you see it, your vector becomes that ket.', 'Measure many fresh copies and the pattern appears.'],
      legend: [['count of 0', '#63c0b3'], ['count of 1', '#927ce8']],
      draw: function (api) {
        var d = api.draw;
        function paint() {
          var n = state.zeros + state.ones;
          api.stats([['Shots', n], ['Zeros', state.zeros], ['Ones', state.ones], ['Last', state.last]]);
          api.svg(d.wire(132, 170, 288, 170, '#f08c4b') + d.wire(352, 170, 464, 170, null, true) +
            d.gate(100, 170, 'amber', '?', 'Fresh bit', '¾ zero, ¼ one') +
            d.meter(320, 170, 'Measure', 'last: ' + state.last) +
            columns(d, 510, n ? state.zeros / n : 0, n ? state.ones / n : 0, ['saw 0', 'saw 1']));
        }
        api.buttons([['1', 'Measure once'], ['100', 'Measure 100'], ['0', 'Clear']], null, function (v) {
          if (v === '0') { state.zeros = state.ones = 0; state.last = '—'; }
          for (var i = 0; i < Number(v); i++) {
            state.last = sample(0.75);
            if (state.last) state.ones++; else state.zeros++;
          }
          paint();
          api.say(v === '1' ? 'Saw ' + state.last + ', so this copy is now |' + state.last + '⟩.' : '');
        });
        paint();
      }
    },
    {
      short: 'Operations', tag: 'Try it',
      title: 'Operations are matrices',
      text: '<p>Changing a bit is a matrix times its vector: <strong>v → Mv</strong>.</p><p>A <strong>deterministic</strong> operation has exactly one 1 in each column. A <strong>probabilistic</strong> one is a <strong>stochastic matrix</strong>: no negative entries and every column adds to 1.</p><p>Doing M₁ and then M₂ is the matrix <strong>M₂M₁</strong>. Order matters.</p>',
      key: 'A column answers: “if the input is this state, where can the output go?”',
      quiz: { q: 'Apply M₁ first, then M₂. Which matrix is that?', options: ['M₁M₂', 'M₂M₁', 'M₁ + M₂'], answer: 1, why: 'The first operation sits next to the vector: M₂(M₁v).' },
      say: ['An operation is a matrix that multiplies the vector.', 'Pick one and watch the output change.', 'When you chain operations, order matters.'],
      legend: [['input', '#f08c4b'], ['output', '#8d73ff']],
      draw: function (api) {
        var d = api.draw;
        function paint() {
          var op = ops[state.op], m = op.m, p = 0.75;
          var out = '[' + (m[0][0] * p + m[0][1] * (1 - p)).toFixed(2) + ', ' + (m[1][0] * p + m[1][1] * (1 - p)).toFixed(2) + ']';
          api.stats([['Input', '[.75, .25]'], ['Output', out]]);
          api.svg(d.wire(142, 190, 315, 190, '#f08c4b') + d.wire(405, 190, 578, 190, '#8d73ff') +
            d.gate(110, 190, 'amber', 'v', 'Input v', '[0.75, 0.25]') +
            d.gate(360, 190, 'violet', 'M', op.label, 'matrix M', 90) +
            d.gate(610, 190, 'teal', 'Mv', 'Output Mv', out) +
            d.card(360, 40, 'M', ['⎡ ' + m[0][0] + '  ' + m[0][1] + ' ⎤', '⎣ ' + m[1][0] + '  ' + m[1][1] + ' ⎦']));
          api.say(op.note);
        }
        function show() {
          api.buttons(Object.keys(ops).map(function (k) { return [k, ops[k].label]; }), state.op, function (v) { state.op = v; show(); });
          paint();
        }
        show();
      }
    },
    {
      short: 'Qubit', tag: 'Try it',
      title: 'A qubit uses amplitudes, not probabilities',
      text: '<p>A <strong>quantum state</strong> is also a column vector, but its entries are <strong>amplitudes</strong>. They can be negative or complex.</p><div class="math">|ψ⟩ = α|0⟩ + β|1⟩\n|α|² + |β|² = 1</div><p>Two famous states:</p><div class="math">|+⟩ = (|0⟩ + |1⟩) / √2\n|−⟩ = (|0⟩ − |1⟩) / √2</div><p>The <strong>Bloch sphere</strong> maps every qubit state: |0⟩ at the top, |1⟩ at the bottom, |+⟩ in front, |−⟩ behind. The slider and sign button explore the slice with real amplitudes.</p>',
      key: 'The new ingredient is the <b>sign (phase)</b> of an amplitude. Probabilities can never be negative.',
      quiz: { q: 'Which rule must a qubit state obey?', options: ['α + β = 1', '|α|² + |β|² = 1', 'α and β are positive'], answer: 1, why: 'The squared sizes add to 1.' },
      say: ['A qubit state holds two amplitudes.', 'Their squared sizes add up to one.', 'Unlike probabilities, an amplitude can be negative.'],
      legend: [['state arrow', '#f08c4b'], ['|0⟩ share', '#63c0b3'], ['|1⟩ share', '#927ce8']],
      draw: function (api) {
        var d = api.draw;
        function paint() {
          var t = state.theta * Math.PI / 360, a = Math.cos(t), b = state.sign * Math.sin(t);
          api.stats([['α', num(a)], ['β', num(b)], ['|α|² + |β|²', '1.00']]);
          api.svg(d.sphere(230, 165, 115, [a, 0], [b, 0], '', '', true) + columns(d, 470, a * a, b * b, ['|α|²', '|β|²']));
        }
        var el = api.controls('<label>Tilt <input type="range" min="0" max="180" value="' + state.theta + '" aria-label="Tilt from ket 0 toward ket 1"></label><button type="button" aria-pressed="' + (state.sign < 0) + '">Negative β</button>');
        el.querySelector('input').oninput = function () { state.theta = Number(this.value); paint(); };
        el.querySelector('button').onclick = function () {
          state.sign = -state.sign;
          this.setAttribute('aria-pressed', state.sign < 0);
          paint();
        };
        paint();
      }
    },
    {
      short: 'Born rule', tag: 'Try it',
      title: 'Measuring a qubit: square the size',
      text: '<p>A standard-basis measurement returns 0 or 1. The chance of each is the <strong>absolute value squared</strong> of its amplitude. This is often called the <strong>Born rule</strong>.</p><p>Afterwards the qubit <strong>is</strong> |0⟩ or |1⟩. The old amplitudes are gone.</p><p>Compare |+⟩ and |−⟩: both give 50 / 50. This measurement alone cannot tell them apart. The next step can.</p>',
      key: '<b>Pr(a) = |amplitude of a|²</b>. Signs vanish when squared, at least for now.',
      quiz: { q: 'What is Pr(0) for (1+2i)/3 |0⟩ − 2/3 |1⟩?', options: ['1/3', '5/9', '4/9'], answer: 1, why: '(1² + 2²) / 3² = 5/9.' },
      say: ['To get a probability, square the size of the amplitude.', 'After measuring, the qubit is left in the state you saw.', 'Plus and minus look identical here.'],
      legend: [['outcome 0', '#63c0b3'], ['outcome 1', '#927ce8']],
      draw: function (api) {
        var d = api.draw, shots = null;
        function paint() {
          var s = presets[state.preset], p0 = prob(s.v[0]), p1 = prob(s.v[1]);
          api.stats([['Pr(0)', percent(p0)], ['Pr(1)', percent(p1)], ['0s / 1s', shots === null ? '—' : shots + ' / ' + (1000 - shots)]]);
          api.svg(d.wire(195, 150, 308, 150, '#f08c4b') + d.wire(372, 150, 474, 150, null, true) +
            d.sphere(125, 150, 70, s.v[0], s.v[1], 'Qubit', s.label) +
            d.meter(340, 150, 'Measure', 'standard basis') + columns(d, 520, p0, p1, ['reads 0', 'reads 1']));
        }
        function show() {
          api.buttons([['plus', '|+⟩'], ['minus', '|−⟩'], ['zero', '|0⟩'], ['other', 'complex state'], ['run', 'Run 1000 shots']], state.preset, function (v) {
            if (v === 'run') {
              var p0 = prob(presets[state.preset].v[0]);
              shots = 0;
              for (var i = 0; i < 1000; i++) if (sample(p0) === 0) shots++;
              paint();
              return;
            }
            state.preset = v;
            shots = null;
            show();
          });
          document.querySelector('[data-role="controls"] [data-v="run"]').removeAttribute('aria-pressed');
          paint();
        }
        show();
      }
    },
    {
      short: 'Gates', tag: 'Try it',
      title: 'Unitary gates change the amplitudes',
      text: '<p>Allowed quantum operations are <strong>unitary matrices</strong> (U†U = I). They keep the total probability at 1, and each can be undone.</p><p><strong>X</strong> flips 0 and 1. <strong>Z</strong> flips the sign of |1⟩. <strong>H</strong> (Hadamard) creates and undoes superpositions. <strong>S</strong> and <strong>T</strong> turn the phase.</p><p>Try it: <strong>H</strong> gives |+⟩. Press H again to get |0⟩ back. Reset, then try H, Z, H and see 1 with certainty.</p>',
      key: 'Amplitudes can <b>cancel or reinforce</b> (interference). That is how H tells |+⟩ from |−⟩.',
      quiz: { q: 'What is H|−⟩?', options: ['|0⟩', '|1⟩', 'A 50/50 mix'], answer: 1, why: 'The |0⟩ parts cancel and only |1⟩ remains.' },
      say: ['Quantum gates are unitary matrices.', 'Start with ket zero and press H, then H again.', 'Now try H, Z, H. Interference flips the answer.'],
      legend: [['|0⟩', '#63c0b3'], ['|1⟩', '#927ce8'], ['applied gates', '#d9ae57']],
      draw: function (api) {
        var d = api.draw;
        function paint() {
          var a = state.q[0], b = state.q[1], path = state.gates.slice(-6);
          api.stats([['α', amp(a)], ['β', amp(b)], ['Pr(1)', percent(prob(b))]]);
          var chain = path.map(function (g, i) { return d.gate(100 + i * 56, 36, 'amber', g, '', '', 36); }).join('');
          api.svg('<path class="wire" d="M60 36H' + Math.max(96, 100 + (path.length - 1) * 56) + '"/>' +
            d.text(40, 41, '|0⟩', 'val') + chain + d.card(610, 120, 'state', ['α = ' + amp(a), 'β = ' + amp(b)]) +
            d.sphere(170, 190, 80, a, b) + columns(d, 360, prob(a), prob(b), ['reads 0', 'reads 1']));
        }
        api.buttons(['X', 'Y', 'Z', 'H', 'S', 'T'].map(function (g) { return [g, g]; }).concat([['reset', 'Reset']]), null, function (v) {
          if (v === 'reset') { state.q = [[1, 0], [0, 0]]; state.gates = []; }
          else { state.q = apply(gates[v], state.q); state.gates.push(v); }
          paint();
          api.say(state.gates.length ? 'Applied ' + state.gates.slice(-10).join(' → ') : '');
        });
        paint();
      }
    },
    {
      short: 'Random key', tag: 'Apply',
      title: 'Put it together: a quantum random bit source',
      text: '<p>Back to the bank. Start a qubit in |0⟩, apply <strong>H</strong>, then measure. By the Born rule you get 0 or 1 with equal chance. Repeat for every bit of the key.</p><div class="math">|0⟩ ─ H ─ measure ─ 0 or 1</div><p><strong>Honest note:</strong> this page only simulates the circuit using your browser’s random generator. Do not use these bits as a real key. Real quantum random generators use hardware, and must also deal with noise and bias.</p>',
      key: 'Prepare → operate → measure. That three-step shape is the backbone of <b>quantum circuits</b>.',
      quiz: { q: 'Why apply H before measuring |0⟩?', options: ['To make the result 50/50', 'To copy the qubit', 'To avoid measuring'], answer: 0, why: 'Without H the answer is always 0.' },
      say: ['Start with ket zero and apply Hadamard.', 'Measure to get one unpredictable bit.', 'Repeat to build a key. This page is only a simulation.'],
      legend: [['qubit', '#f08c4b'], ['random bit', '#8d73ff']],
      draw: function (api) {
        var d = api.draw;
        function paint() {
          var n = state.key.length, ones = state.key.reduce(function (s, b) { return s + b; }, 0);
          api.stats([['Key bits', n], ['Zeros', n - ones], ['Ones', ones]]);
          var shown = state.key.slice(-32).join('').replace(/(.{8})/g, '$1 ').trim();
          api.svg(d.wire(150, 120, 258, 120, '#f08c4b') + d.wire(322, 120, 428, 120, '#f08c4b') + d.wire(492, 120, 598, 120, '#8d73ff', true) +
            d.sphere(100, 120, 50, [1, 0], [0, 0], 'Prepare', '|0⟩') + d.gate(290, 120, 'violet', 'H', 'Hadamard', 'superposition') +
            d.meter(460, 120, 'Measure', '0 or 1') + d.gate(630, 120, 'amber', 'key', 'Key', n + ' bits') +
            d.card(360, 250, 'latest bits', [shown || 'press “Generate 8 bits”']));
        }
        api.buttons([['8', 'Generate 8 bits'], ['256', 'Fill to 256 bits'], ['0', 'Clear']], null, function (v) {
          if (v === '0') state.key = [];
          var count = v === '256' ? 256 - state.key.length : Number(v);
          for (var i = 0; i < count; i++) state.key.push(sample(0.5));
          paint();
          api.say(state.key.length >= 256 ? 'Simulated 256-bit string complete. Demo only, not a real key.' : '');
        });
        paint();
      }
    }
  ];

  window.VENQI_LESSON = {
    id: 'single-systems',
    scenes: scenes,
    goals: [[3, 'Describe uncertainty with a probability vector'], [4, 'Read kets and bras'], [8, 'Predict measurement results'], [10, 'Use a qubit to make random bits']]
  };
})();
