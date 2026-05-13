const state = {
  completed: new Set(),
  factStep: 0,
  currentGame: null,
  totalGames: 5,
  soundOn: true,
  hangman: { phrase: 'HAPPY-BIRTHDAY-FATTYBOI', guessed: new Set(['-']), wrong: 0, maxWrong: 6 },
};

const facts = [
  {
    eyebrow: 'wish processing',
    title: 'Wish noted!',
    text: 'Your wish has been received. The birthday system stamped it with a giant pink seal.',
    image: 'assets/wish_noted.png',
    showSky: false
  },
  {
    eyebrow: 'random fact no. 1',
    title: 'Did you know?',
    text: 'It is physically impossible for pigs to look up into the sky. Have you ever seen sky? Here is what a beautiful sky looks like.',
    image: 'assets/pig.webp',
    showSky: true
  },
  {
    eyebrow: 'knowledge blast',
    title: 'Knowledge is power',
    text: 'Behold the sacred sticker of wisdom before you continue to your mini games.',
    image: 'assets/knowledge_power.png',
    showSky: false
  },
  {
    eyebrow: 'random fact no. 2',
    title: 'Another fun fact',
    text: 'Kangaroos have three vaginas and two uteri. Nature really went wild with that one.',
    image: 'assets/kangaroo_fact.png',
    showSky: false
  },
];

const screens = {
  start: document.getElementById('startScreen'),
  hangman: document.getElementById('hangmanScreen'),
  wish: document.getElementById('wishScreen'),
  loading: document.getElementById('loadingScreen'),
  fact: document.getElementById('factScreen'),
  hub: document.getElementById('gamesHub'),
  final: document.getElementById('finalScreen'),
};

const factImage = document.getElementById('factImage');
const factEyebrow = document.getElementById('factEyebrow');
const factTitle = document.getElementById('factTitle');
const factText = document.getElementById('factText');
const factNextBtn = document.getElementById('factNextBtn');
const skyPreview = document.getElementById('skyPreview');
const gamesDone = document.getElementById('gamesDone');
const finalRevealBtn = document.getElementById('finalRevealBtn');
const gameModal = document.getElementById('gameModal');
const gameContent = document.getElementById('gameContent');
const toast = document.getElementById('toast');
const hangmanWord = document.getElementById('hangmanWord');
const wrongCount = document.getElementById('wrongCount');
const letterBank = document.getElementById('letterBank');
const hangmanStatus = document.getElementById('hangmanStatus');
const continueFromHangman = document.getElementById('continueFromHangman');
const hangmanParts = Array.from(document.querySelectorAll('.part'));
const makeWishBtn = document.getElementById('makeWishBtn');
const cakeStage = document.getElementById('cakeStage');
const cakeTapBtn = document.getElementById('cakeTapBtn');
const cakeSparkles = document.getElementById('cakeSparkles');
const easyBtnCard = document.getElementById('easyBtnCard');
const loaderFill = document.getElementById('loaderFill');
const loaderText = document.getElementById('loaderText');

let audioContext;
let cleanupFns = [];

function addCleanup(fn) {
  cleanupFns.push(fn);
}

function runCleanup() {
  cleanupFns.forEach(fn => {
    try {
      fn();
    } catch (_) {}
  });
  cleanupFns = [];
}

function getAudio() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioContext;
}

function tone(freq, duration = 0.1, type = 'sine', volume = 0.06) {
  if (!state.soundOn) return;

  const ctx = getAudio();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.value = freq;

  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function clickSound() {
  tone(640, 0.08, 'triangle');
  setTimeout(() => tone(820, 0.08, 'triangle'), 60);
}

function winSound() {
  [523, 659, 784, 988].forEach((n, i) => {
    setTimeout(() => tone(n, 0.16, 'sine', 0.07), i * 140);
  });
}

function failSound() {
  tone(220, 0.12, 'square', 0.045);
}

function sparkleSound() {
  [900, 1100, 1300].forEach((n, i) => {
    setTimeout(() => tone(n, 0.12, 'triangle', 0.05), i * 80);
  });
}

function birthdayJingle() {
  const melody = [
    [392, 360], [392, 360], [440, 720], [392, 720], [523, 720], [494, 1100],
    [392, 360], [392, 360], [440, 720], [392, 720], [587, 720], [523, 1100],
    [392, 360], [392, 360], [784, 720], [659, 720], [523, 720], [494, 720], [440, 1200],
    [698, 360], [698, 360], [659, 720], [523, 720], [587, 720], [523, 1300]
  ];

  let t = 0;

  melody.forEach(([freq, dur]) => {
    setTimeout(() => tone(freq, dur / 1000, 'triangle', 0.055), t);
    t += dur + 80;
  });

  return t;
}

let birthdayLoopTimer = null;

function startBirthdayLoop() {
  if (birthdayLoopTimer) return;

  const cycle = birthdayJingle() + 1200;
  birthdayLoopTimer = setInterval(() => birthdayJingle(), cycle);
}

function stopBirthdayLoop() {
  if (birthdayLoopTimer) {
    clearInterval(birthdayLoopTimer);
    birthdayLoopTimer = null;
  }
}

function askFullscreen() {
  const root = document.documentElement;

  if (root.requestFullscreen && !document.fullscreenElement) {
    root.requestFullscreen().catch(() => {});
  }
}

function showFullScreenReveal({ title = '', image, message = '', duration = 5000, extraClass = '', shake = false }) {
  const overlay = document.createElement('div');
  overlay.className = `full-screen-reveal ${extraClass}`;

  overlay.innerHTML = `
    <div class="full-reveal-content">
      ${title ? `<h2>${title}</h2>` : ''}
      <img src="${image}" alt="">
      ${message ? `<p>${message}</p>` : ''}
    </div>
  `;

  document.body.appendChild(overlay);

  if (shake) document.body.classList.add('browser-shake');

  confettiBurst(120);

  const timeout = setTimeout(() => {
    overlay.remove();
    if (shake) document.body.classList.remove('browser-shake');
  }, duration);

  addCleanup(() => {
    clearTimeout(timeout);
    overlay.remove();
    if (shake) document.body.classList.remove('browser-shake');
  });

  return overlay;
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove('hidden');

  setTimeout(() => {
    toast.classList.add('hidden');
  }, 1900);
}

function showScreen(key) {
  Object.values(screens).forEach(s => s.classList.add('hidden'));
  screens[key].classList.remove('hidden');
}

function confettiBurst(count = 70) {
  const colors = ['#ff6ca8', '#ffd166', '#8ce99a', '#86e0ff', '#b197fc', '#ff9fef'];

  for (let i = 0; i < count; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.animationDuration = (2.2 + Math.random() * 1.7) + 's';
    c.style.transform = `translateY(-20px) rotate(${Math.random() * 360}deg)`;

    document.body.appendChild(c);

    setTimeout(() => c.remove(), 4200);
  }
}

function renderFact() {
  const fact = facts[state.factStep];

  factEyebrow.textContent = fact.eyebrow;
  factTitle.textContent = fact.title;
  factText.textContent = fact.text;
  factImage.src = fact.image;

  skyPreview.classList.toggle('hidden', !fact.showSky);

  factNextBtn.textContent =
    state.factStep === 2 ? 'Go To Games' :
    state.factStep === 3 ? 'Continue' :
    'Go Next Go Next';
}

function markGameDone(game) {
  if (state.completed.has(game)) return;

  state.completed.add(game);
  gamesDone.textContent = state.completed.size;

  const pill = document.getElementById(`done-${game}`);
  if (pill) pill.textContent = 'Done ✅';

  if (game === 'starpop') {
    easyBtnCard.classList.remove('hidden');
    showToast('A new game just appeared 👀');
  }

  if (state.completed.size === state.totalGames) {
    finalRevealBtn.classList.remove('hidden');
  }

  confettiBurst(40);
}

function setupHangman() {
  state.hangman.guessed = new Set(['-']);
  state.hangman.wrong = 0;

  wrongCount.textContent = '0';
  continueFromHangman.classList.add('hidden');
  hangmanStatus.textContent = 'Pick letters below.';

  hangmanParts.forEach(part => part.classList.add('hidden'));

  renderHangmanWord();
  renderLetterBank();
}

function renderHangmanWord() {
  const phrase = state.hangman.phrase;
  const words = phrase.split('-');

  hangmanWord.innerHTML = words.map(word => `
    <div class="hangman-line">
      ${[...word].map(ch =>
        state.hangman.guessed.has(ch)
          ? `<span class="hangman-letter revealed">${ch}</span>`
          : '<span class="hangman-letter">_</span>'
      ).join('')}
    </div>
  `).join('');
}

function renderLetterBank() {
  letterBank.innerHTML = '';

  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(letter => {
    const btn = document.createElement('button');

    btn.className = 'letter-btn';
    btn.textContent = letter;
    btn.disabled = state.hangman.guessed.has(letter);

    if (btn.disabled) btn.classList.add('used');

    btn.addEventListener('click', () => guessLetter(letter, btn));

    letterBank.appendChild(btn);
  });
}

function guessLetter(letter, btn) {
  if (state.hangman.guessed.has(letter)) return;

  state.hangman.guessed.add(letter);
  btn.classList.add('used');
  btn.disabled = true;

  if (state.hangman.phrase.includes(letter)) {
    clickSound();
    renderHangmanWord();

    const complete = [...state.hangman.phrase].every(ch =>
      ch === '-' || state.hangman.guessed.has(ch)
    );

    if (complete) {
      hangmanStatus.textContent = 'You solved it: HAPPY-BIRTHDAY-FATTYBOI';
      continueFromHangman.classList.remove('hidden');
      winSound();
      confettiBurst(50);
    }
  } else {
    state.hangman.wrong++;
    wrongCount.textContent = state.hangman.wrong;

    if (hangmanParts[state.hangman.wrong - 1]) {
      hangmanParts[state.hangman.wrong - 1].classList.remove('hidden');
    }

    failSound();

    if (state.hangman.wrong >= state.hangman.maxWrong) {
      hangmanStatus.textContent = 'Hangman got you. Restarting the phrase…';
      setTimeout(setupHangman, 900);
    }
  }
}

function openLoadingThenFacts() {
  showScreen('loading');

  loaderFill.style.width = '1%';
  loaderText.textContent = '1%';

  const timers = [];
  const intervals = [];

  function setProgress(value) {
    loaderFill.style.width = `${value}%`;
    loaderText.textContent = `${value}%`;
  }

  function animateCount(from, to, duration) {
    intervals.forEach(i => clearInterval(i));
    intervals.length = 0;

    let current = from;
    const steps = Math.max(1, Math.abs(to - from));
    const direction = to >= from ? 1 : -1;
    const stepTime = duration / steps;

    setProgress(from);

    const int = setInterval(() => {
      current += direction;
      setProgress(current);

      if (current === to) {
        clearInterval(int);
      }
    }, stepTime);

    intervals.push(int);
  }

  animateCount(1, 99, 10000);

  timers.push(setTimeout(() => {
    intervals.forEach(i => clearInterval(i));
    setProgress(99);
  }, 10000));

  timers.push(setTimeout(() => {
    setProgress(1);
    showToast('Oops... back to 1% 😭');
  }, 15000));

  timers.push(setTimeout(() => {
    animateCount(1, 99, 10000);
  }, 25000));

  timers.push(setTimeout(() => {
    intervals.forEach(i => clearInterval(i));
    setProgress(99);
  }, 35000));

  timers.push(setTimeout(() => {
    setProgress(100);
    clickSound();
  }, 40000));

  timers.push(setTimeout(() => {
    state.factStep = 0;
    renderFact();
    showScreen('fact');
  }, 41000));

  addCleanup(() => {
    timers.forEach(t => clearTimeout(t));
    intervals.forEach(i => clearInterval(i));
  });
}

cakeTapBtn.addEventListener('click', () => {
  getAudio();
  clickSound();
  sparkleSound();

  cakeStage.classList.add('active');
  cakeSparkles.classList.remove('hidden');

  document.querySelectorAll('.flame').forEach(el => {
    el.textContent = '🔥';
  });

  makeWishBtn.classList.remove('hidden');
  confettiBurst(24);
});

makeWishBtn.addEventListener('click', () => {
  clickSound();
  openLoadingThenFacts();
});

factNextBtn.addEventListener('click', () => {
  clickSound();

  if (state.factStep < 2) {
    state.factStep++;
    renderFact();
  } else if (state.factStep === 2) {
    showScreen('hub');
  } else {
    showScreen('final');
  }
});

document.getElementById('startBtn').addEventListener('click', () => {
  getAudio();
  askFullscreen();
  clickSound();

  // Happy Birthday song does NOT start here anymore.
  setupHangman();
  showScreen('hangman');
});

continueFromHangman.addEventListener('click', () => {
  clickSound();
  showScreen('wish');
});

finalRevealBtn.addEventListener('click', () => {
  clickSound();
  state.factStep = 3;
  renderFact();
  showScreen('fact');
});

document.getElementById('changeBackBtn').addEventListener('click', () => {
  // Final page: only start looping Happy Birthday here.
  stopBirthdayLoop();
  startBirthdayLoop();

  confettiBurst(100);

  document.getElementById('finalPhase1').classList.add('hidden');
  document.getElementById('finalPhase2').classList.remove('hidden');
});

document.getElementById('restartBtn').addEventListener('click', () => {
  window.location.reload();
});

document.querySelectorAll('.open-game').forEach(btn => {
  btn.addEventListener('click', () => openGame(btn.dataset.game));
});

document.getElementById('closeModalBtn').addEventListener('click', closeModal);

gameModal.addEventListener('click', (e) => {
  if (e.target === gameModal) closeModal();
});

function closeModal() {
  gameModal.classList.add('hidden');
  gameContent.innerHTML = '';
  state.currentGame = null;
  document.onkeydown = null;
  document.body.classList.remove('browser-shake');
  runCleanup();
}

function openGame(game) {
  state.currentGame = game;
  gameModal.classList.remove('hidden');

  if (game === 'starpop') renderStarPop();
  if (game === 'easybtn') renderEasyButton();
  if (game === 'snake') renderSnake();
  if (game === 'memory') renderMemory();
  if (game === 'catch') renderCatch();
}

function completeGame(game, msg, delay = 1200) {
  winSound();
  markGameDone(game);
  showToast(msg || 'Game complete!');

  setTimeout(closeModal, delay);
}

function randomPos(stage, size = 88) {
  return {
    left: Math.random() * (stage.clientWidth - size - 20) + 10,
    top: Math.random() * (stage.clientHeight - size - 20) + 10
  };
}

function renderStarPop() {
  let score = 0;
  const needed = 12;
  let target = 'dual';
  let lastPicked = null;

  gameContent.innerHTML = `
    <div class="game-stage">
      <div class="game-topline">
        <div>
          <h3>Star Pop</h3>
          <p>Collect 12 stars.</p>
        </div>
        <div class="note-box">Collected: <strong id="starScore">0</strong>/${needed}</div>
      </div>
      <div class="star-stage" id="starStage"></div>
    </div>
  `;

  const stage = document.getElementById('starStage');
  const counter = document.getElementById('starScore');

  function drawStars() {
    stage.innerHTML = '';

    [
      ['dual', 'assets/star_dual.webp'],
      ['green', 'assets/star_green.webp']
    ].forEach(([kind, src]) => {
      const img = document.createElement('img');

      img.src = src;
      img.className = 'pop-star';

      const p = randomPos(stage, 88);

      img.style.left = p.left + 'px';
      img.style.top = p.top + 'px';
      img.dataset.kind = kind;

      img.addEventListener('click', () => {
        const picked = img.dataset.kind;

        if (picked === target && picked !== lastPicked) {
          score++;
          lastPicked = picked;
          target = target === 'dual' ? 'green' : 'dual';
          clickSound();
        } else {
          score = 0;
          lastPicked = picked;
          failSound();
          showToast('Oops, back to 0');
        }

        counter.textContent = score;

        if (score >= needed) {
          completeGame('starpop', 'Star Pop cleared!');
          return;
        }

        drawStars();
      });

      stage.appendChild(img);
    });
  }

  drawStars();
}

function renderEasyButton() {
  const taunts = [
    'Almost there 😭',
    'Brain Gap🧠',
    'Brain Missing?🧠',
    'Too slow, birthday gremlin.',
    'too fat to catch',
    'Catch Me Outside, How Bout Dat?',
    'Skill issue.',
    'hurry fattyboom😭',
    'The button is embarrassed for you.',
    'Fine. You can click it now.'
  ];

  let count = 0;
  let active = true;
  let cooldown = false;

  gameContent.innerHTML = `
    <div class="game-stage">
      <div class="game-topline">
        <div>
          <h3>Click Me To Win</h3>
          <p>There is definitely no trick here.</p>
        </div>
        <div class="note-box">Escapes: <strong id="easyCount">0</strong>/10</div>
      </div>

      <div class="easy-stage" id="easyStage">
        <div id="fakePopupLayer" class="fake-popup-layer"></div>
        <button id="easyButton" class="primary-btn easy-button">Click me to win</button>
      </div>
    </div>
  `;

  const stage = document.getElementById('easyStage');
  const button = document.getElementById('easyButton');
  const countEl = document.getElementById('easyCount');
  const popupLayer = document.getElementById('fakePopupLayer');

  button.style.left = (stage.clientWidth / 2 - 75) + 'px';
  button.style.top = (stage.clientHeight / 2 - 25) + 'px';

  function fakePopup(text) {
    const pop = document.createElement('div');

    pop.className = 'fake-popup';
    pop.textContent = text;
    pop.style.left = `${Math.random() * 62 + 8}%`;
    pop.style.top = `${Math.random() * 58 + 18}%`;

    popupLayer.appendChild(pop);

    setTimeout(() => pop.remove(), 1550);
  }

  function moveButtonFar(e) {
    const sx = stage.getBoundingClientRect();
    const relX = (e.clientX || sx.left + sx.width / 2) - sx.left;
    const relY = (e.clientY || sx.top + sx.height / 2) - sx.top;
    const margin = 46;
    const btnW = button.offsetWidth;
    const btnH = button.offsetHeight;

    const x = relX < sx.width / 2
      ? sx.width - btnW - margin - Math.random() * 150
      : margin + Math.random() * 150;

    const y = relY < sx.height / 2
      ? sx.height - btnH - margin - Math.random() * 170
      : 130 + Math.random() * 170;

    button.style.left = Math.max(margin, Math.min(sx.width - btnW - margin, x)) + 'px';
    button.style.top = Math.max(120, Math.min(sx.height - btnH - margin, y)) + 'px';
    button.style.transform = 'translate(0,0)';
  }

  function evade(e) {
    if (!active || cooldown) return;

    cooldown = true;

    const text = taunts[Math.min(count, taunts.length - 1)];

    fakePopup(text);

    count++;
    countEl.textContent = Math.min(count, 10);

    failSound();

    if (count < 10) {
      moveButtonFar(e);
      setTimeout(() => {
        cooldown = false;
      }, 1000);
    } else {
      active = false;
      fakePopup('REAL BUTTON UNLOCKED. Maybe.');
      button.textContent = 'Actually Click Me';
      cooldown = false;
    }
  }

  stage.addEventListener('mousemove', (e) => {
    if (!active || cooldown) return;

    const rect = button.getBoundingClientRect();
    const dx = Math.abs(e.clientX - (rect.left + rect.width / 2));
    const dy = Math.abs(e.clientY - (rect.top + rect.height / 2));

    if (dx < 130 && dy < 90) evade(e);
  });

  button.addEventListener('mouseenter', evade);

  button.addEventListener('touchstart', (e) => {
    if (active) {
      e.preventDefault();
      const touch = e.touches[0];
      evade({ clientX: touch.clientX, clientY: touch.clientY });
    }
  });

  button.addEventListener('click', () => {
    if (active) return;

    clickSound();
    completeGame('easybtn', 'You finally clicked it!', 1400);
  });
}

function renderMemory() {
  const icons = [
    'assets/cherries.webp',
    'assets/cupcake.png',
    'assets/pig.webp',
    'assets/cat.png',
    'assets/white_bear.png',
    'assets/bear_head.png'
  ];

  const cards = [...icons, ...icons].sort(() => Math.random() - 0.5);

  let open = [];
  let matched = 0;

  gameContent.innerHTML = `
    <div class="game-stage">
      <div class="game-topline">
        <div>
          <h3>Sticker Match</h3>
          <p>Match all pairs.</p>
        </div>
        <div class="note-box">Matched: <strong id="matchCount">0</strong>/6</div>
      </div>
      <div class="memory-grid" id="memoryGrid"></div>
    </div>
  `;

  const grid = document.getElementById('memoryGrid');
  const countEl = document.getElementById('matchCount');

  cards.forEach(src => {
    const btn = document.createElement('button');

    btn.className = 'mem-card';
    btn.dataset.src = src;
    btn.innerHTML = `<img src="${src}" alt="card">`;

    btn.addEventListener('click', () => {
      if (
        btn.classList.contains('open') ||
        btn.classList.contains('matched') ||
        open.length === 2
      ) return;

      clickSound();

      btn.classList.add('open');
      open.push(btn);

      if (open.length === 2) {
        const [a, b] = open;

        if (a.dataset.src === b.dataset.src) {
          a.classList.remove('open');
          b.classList.remove('open');
          a.classList.add('matched');
          b.classList.add('matched');

          open = [];
          matched++;
          countEl.textContent = matched;

          if (matched === 6) completeGame('memory', 'Sticker Match cleared!');
        } else {
          setTimeout(() => {
            a.classList.remove('open');
            b.classList.remove('open');
            open = [];
            failSound();
          }, 650);
        }
      }
    });

    grid.appendChild(btn);
  });
}

function renderCatch() {
  let score = 0;
  const needed = 15;
  let basketX = 0;
  let velocity = 0;
  let giantMode = false;
  let giantCaught = false;

  gameContent.innerHTML = `
    <div class="game-stage">
      <div class="game-topline">
        <div>
          <h3>Falling Cake Chaos</h3>
          <p>Catch 15 cakes, then catch the giant final cake with the tiny slippery basket.</p>
        </div>
        <div class="note-box">Caught: <strong id="catchScore">0</strong>/${needed}</div>
      </div>

      <div class="catch-stage" id="catchStage">
        <div class="basket" id="basket"></div>
      </div>

      <div class="mobile-controls">
        <button id="catchLeft">←</button>
        <button id="catchRight">→</button>
      </div>
    </div>
  `;

  const stage = document.getElementById('catchStage');
  const basket = document.getElementById('basket');
  const scoreEl = document.getElementById('catchScore');

  basketX = stage.clientWidth / 2 - 10;

  function setBasket(x) {
    basketX = Math.max(0, Math.min(stage.clientWidth - basket.offsetWidth, x));
    basket.style.left = basketX + 'px';
    basket.style.transform = 'translateX(0)';
  }

  setBasket(basketX);

  function spawnNormal() {
    if (giantMode) return;

    const good = Math.random() > 0.72;
    const item = document.createElement('div');

    item.className = 'faller';
    item.textContent = good ? '🍰' : '💥';
    item.dataset.good = good ? '1' : '0';
    item.style.left = `${Math.random() * (stage.clientWidth - 64)}px`;
    item.style.top = '-70px';

    stage.appendChild(item);

    let y = -70;
    let speed = 4 + Math.random() * 5.8;

    const timer = setInterval(() => {
      speed += Math.random() * 0.06;
      y += speed;

      item.style.top = y + 'px';

      const ix = item.offsetLeft;
      const iy = y;
      const iw = 64;
      const ih = 64;

      const bx = basketX;
      const by = stage.clientHeight - 38;
      const bw = basket.offsetWidth;
      const bh = basket.offsetHeight;

      if (iy + ih > by && ix + iw > bx && ix < bx + bw) {
        clearInterval(timer);

        if (item.dataset.good === '1') {
          score++;
          scoreEl.textContent = score;
          clickSound();
        } else {
          failSound();
          velocity += Math.random() > 0.5 ? 120 : -120;
          showToast('Fake cake exploded 💥');
        }

        item.remove();

        if (score >= needed && !giantMode) {
          giantMode = true;
          clearInterval(spawnTimer);
          spawnGiantCake();
        }
      } else if (y > stage.clientHeight + 20) {
        clearInterval(timer);
        item.remove();
      }
    }, 20);

    addCleanup(() => clearInterval(timer));
  }

  function spawnGiantCake() {
    const giant = document.createElement('div');

    giant.className = 'faller';
    giant.innerHTML = '<span style="font-size:8rem; line-height:1;">🎂</span>';
    giant.style.width = '180px';
    giant.style.height = '180px';
    giant.style.left = `${Math.random() * (stage.clientWidth - 180)}px`;
    giant.style.top = '-190px';

    stage.appendChild(giant);

    let y = -190;
    const speed = 4.6;

    const timer = setInterval(() => {
      y += speed;
      giant.style.top = y + 'px';

      const ix = giant.offsetLeft;
      const iy = y;
      const iw = 180;
      const ih = 180;

      const bx = basketX;
      const by = stage.clientHeight - 38;
      const bw = basket.offsetWidth;
      const bh = basket.offsetHeight;

      if (iy + ih > by && ix + iw > bx && ix < bx + bw) {
        clearInterval(timer);
        giantCaught = true;
        giant.remove();
        finalCakeSequence();
      } else if (y > stage.clientHeight + 20) {
        clearInterval(timer);
        giant.remove();
        showToast('Catch the giant cake!');
        setTimeout(spawnGiantCake, 900);
      }
    }, 20);

    addCleanup(() => clearInterval(timer));
  }

  function finalCakeSequence() {
    if (!giantCaught) return;

    document.body.classList.add('browser-shake');
    stage.classList.add('shake');

    const overlay = document.createElement('div');
    overlay.className = 'catch-overlay';
    overlay.innerHTML = '<div>YOU WON!</div>';

    stage.appendChild(overlay);

    winSound();
    confettiBurst(150);

    setTimeout(() => {
      overlay.remove();

      showFullScreenReveal({
        title: 'Actually no...',
        image: 'assets/cake_monster.png',
        message: 'YOU ARE THE REAL BIG FAT CAKE.',
        duration: 8000,
        extraClass: 'cake-reveal',
        shake: true
      });
    }, 2000);

    setTimeout(() => {
      document.body.classList.remove('browser-shake');
      markGameDone('catch');
      showToast('Cake chaos complete!');
      closeModal();
    }, 10200);
  }

  function handleMove(delta) {
    velocity += delta * 2.8;
  }

  const physTimer = setInterval(() => {
    basketX += velocity;
    velocity *= 0.94;

    if (Math.abs(velocity) < 0.08) velocity = 0;

    setBasket(basketX);
  }, 16);

  addCleanup(() => clearInterval(physTimer));

  document.onkeydown = (e) => {
    if (state.currentGame !== 'catch') return;

    if (e.key === 'ArrowLeft') handleMove(-18);
    if (e.key === 'ArrowRight') handleMove(18);
  };

  const moveHandler = e => {
    const rect = stage.getBoundingClientRect();
    const target = e.clientX - rect.left - basket.offsetWidth / 2;
    velocity += (target - basketX) * 0.18;
  };

  const touchHandler = e => {
    const rect = stage.getBoundingClientRect();
    const target = e.touches[0].clientX - rect.left - basket.offsetWidth / 2;
    velocity += (target - basketX) * 0.18;
    e.preventDefault();
  };

  stage.addEventListener('mousemove', moveHandler);
  stage.addEventListener('touchmove', touchHandler, { passive: false });

  addCleanup(() => {
    stage.removeEventListener('mousemove', moveHandler);
    stage.removeEventListener('touchmove', touchHandler);
  });

  document.getElementById('catchLeft').addEventListener('click', () => handleMove(-30));
  document.getElementById('catchRight').addEventListener('click', () => handleMove(30));

  spawnNormal();

  const spawnTimer = setInterval(spawnNormal, 760);

  addCleanup(() => clearInterval(spawnTimer));
}

function renderSnake() {
  gameContent.innerHTML = `
    <div class="game-stage">
      <div class="game-topline">
        <div>
          <h3>Chonky Snake</h3>
          <p>Move with arrow keys / WASD. Eat 12 snacks. The snake gets fatter and fatter like you.</p>
        </div>
        <div class="note-box">Snacks: <strong id="snakeScore">0</strong>/12</div>
      </div>

      <div class="snake-wrap">
        <div class="snake-board" id="snakeBoard">
          <img id="snakePlayer" src="assets/fat_snake.png" alt="snake">
          <img id="snakeFood" src="assets/cherries.webp" alt="food">
        </div>

        <div class="snake-side">
          <img src="assets/fat_snake.png" alt="Daylin snake">
          <div class="note-box">Low key looks like you! phwa phwa nose</div>
        </div>
      </div>

      <div class="mobile-controls">
        <button id="snakeLeft">←</button>
        <button id="snakeUp">↑</button>
        <button id="snakeDown">↓</button>
        <button id="snakeRight">→</button>
      </div>
    </div>
  `;

  const board = document.getElementById('snakeBoard');
  const player = document.getElementById('snakePlayer');
  const food = document.getElementById('snakeFood');
  const scoreEl = document.getElementById('snakeScore');

  let x = 40;
  let y = 40;
  let dx = 4;
  let dy = 0;
  let size = 96;
  let score = 0;

  const needed = 12;
  const foodSprites = [
    'assets/cherries.webp',
    'assets/cupcake.png',
    'assets/star_pink.png'
  ];

  function placeFood() {
    const maxX = board.clientWidth - 70;
    const maxY = board.clientHeight - 70;

    food.style.left = `${Math.floor(Math.random() * maxX)}px`;
    food.style.top = `${Math.floor(Math.random() * maxY)}px`;
    food.src = foodSprites[Math.floor(Math.random() * foodSprites.length)];
  }

  function setPlayer() {
    player.style.width = size + 'px';
    player.style.left = x + 'px';
    player.style.top = y + 'px';
  }

  document.onkeydown = (e) => {
    if (state.currentGame !== 'snake') return;

    const k = e.key.toLowerCase();

    if (k === 'arrowup' || k === 'w') {
      dx = 0;
      dy = -4;
      player.style.transform = 'rotate(-90deg)';
    }

    if (k === 'arrowdown' || k === 's') {
      dx = 0;
      dy = 4;
      player.style.transform = 'rotate(90deg)';
    }

    if (k === 'arrowleft' || k === 'a') {
      dx = -4;
      dy = 0;
      player.style.transform = 'scaleX(-1)';
    }

    if (k === 'arrowright' || k === 'd') {
      dx = 4;
      dy = 0;
      player.style.transform = 'scaleX(1)';
    }
  };

  document.getElementById('snakeLeft').addEventListener('click', () => {
    dx = -4;
    dy = 0;
    player.style.transform = 'scaleX(-1)';
  });

  document.getElementById('snakeRight').addEventListener('click', () => {
    dx = 4;
    dy = 0;
    player.style.transform = 'scaleX(1)';
  });

  document.getElementById('snakeUp').addEventListener('click', () => {
    dx = 0;
    dy = -4;
    player.style.transform = 'rotate(-90deg)';
  });

  document.getElementById('snakeDown').addEventListener('click', () => {
    dx = 0;
    dy = 4;
    player.style.transform = 'rotate(90deg)';
  });

  const snakeTimer = setInterval(() => {
    x += dx;
    y += dy;

    if (x < 0) x = board.clientWidth - size;
    if (y < 0) y = board.clientHeight - size;
    if (x > board.clientWidth - size) x = 0;
    if (y > board.clientHeight - size) y = 0;

    const fx = food.offsetLeft;
    const fy = food.offsetTop;

    if (x < fx + 50 && x + size > fx && y < fy + 50 && y + size > fy) {
      score++;
      size += 18;
      scoreEl.textContent = score;

      clickSound();
      placeFood();

      if (score >= needed) {
        clearInterval(snakeTimer);
        markGameDone('snake');
        winSound();

        showFullScreenReveal({
          title: 'This is you as fat snake',
          image: 'assets/fat_snake.png',
          message: 'Maximum snake chonk achieved.',
          duration: 9000,
          extraClass: 'snake-reveal',
          shake: true
        });

        setTimeout(closeModal, 9200);
        return;
      }
    }

    setPlayer();
  }, 16);

  addCleanup(() => clearInterval(snakeTimer));

  setPlayer();
  placeFood();
}