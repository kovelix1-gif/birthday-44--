// 1. Гірлянда зверху
const garlandSvg = document.getElementById("garland-svg");
const bulbColors = ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#ff70a6", "#ffd166", "#4cc9f0"];
const bulbCount = 22;

if (garlandSvg) {
  const ns = "http://www.w3.org/2000/svg";
  const frag = document.createDocumentFragment();

  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    const x = -20 + t * 1240;
    const wave = Math.sin(t * Math.PI * 4) * 30 + 40;
    const color = bulbColors[i % bulbColors.length];

    const g = document.createElementNS(ns, "g");
    g.setAttribute("class", "bulb-group");
    g.style.transformOrigin = `${x}px ${wave - 12}px`;
    g.style.animationDelay = `${(i * 0.16) % 2.4}s`;

    const cap = document.createElementNS(ns, "rect");
    cap.setAttribute("x", x - 4.5);
    cap.setAttribute("y", wave - 12);
    cap.setAttribute("width", 9);
    cap.setAttribute("height", 8);
    cap.setAttribute("rx", 2);
    cap.setAttribute("fill", "#261c36");

    const bulb = document.createElementNS(ns, "ellipse");
    bulb.setAttribute("cx", x);
    bulb.setAttribute("cy", wave + 8);
    bulb.setAttribute("rx", 9.5);
    bulb.setAttribute("ry", 15.5);
    bulb.setAttribute("fill", color);
    bulb.setAttribute("class", "bulb");
    bulb.style.color = color;
    bulb.style.animationDelay = `${(i * 0.22) % 2.3}s`;

    g.append(cap, bulb);
    frag.appendChild(g);
  }
  garlandSvg.appendChild(frag);
}

// Профілі пристрою та доступності
const mobileQuery = window.matchMedia("(max-width: 600px)");
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let isMobile = mobileQuery.matches;
const prefersReducedMotion = reducedMotionQuery.matches;

// 2. Плаваючі ліхтарики на тлі
const lanternsLayer = document.getElementById("lanterns-layer");
if (lanternsLayer && !prefersReducedMotion) {
  const count = isMobile ? 8 : 14;
  const frag = document.createDocumentFragment();

  for (let i = 0; i < count; i++) {
    const lantern = document.createElement("span");
    lantern.className = "lantern";
    const size = 9 + Math.random() * (isMobile ? 11 : 15);
    lantern.style.width = `${size}px`;
    lantern.style.height = `${size * 1.25}px`;
    lantern.style.left = `${Math.random() * 100}%`;
    lantern.style.animationDuration = `${11 + Math.random() * 12}s`;
    lantern.style.animationDelay = `${-(Math.random() * 18)}s`;
    frag.appendChild(lantern);
  }
  lanternsLayer.appendChild(frag);
}

// 3. М'який паралакс фону (лише для пристроїв з точним вказівником)
if (window.matchMedia("(pointer: fine)").matches && !prefersReducedMotion) {
  let parallaxRaf = 0;
  document.addEventListener("pointermove", (e) => {
    if (parallaxRaf) return;
    parallaxRaf = requestAnimationFrame(() => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 28;
      const ny = (e.clientY / window.innerHeight - 0.5) * 20;
      document.documentElement.style.setProperty("--px", `${nx.toFixed(1)}px`);
      document.documentElement.style.setProperty("--py", `${ny.toFixed(1)}px`);
      parallaxRaf = 0;
    });
  }, { passive: true });
}

// 4. Canvas: зоряний пилок, комети, хвилі світла, іскри, феєрверки й конфеті
const canvas = document.getElementById("scene-canvas");
const ctx = canvas ? canvas.getContext("2d") : null;
const sparkCounterEl = document.getElementById("spark-counter");

const LIMITS = {
  mobile: { sparks: 42, fireworks: 54, confetti: 85, stars: 26, maxDpr: 1.5, sparkStep: 7 },
  desktop: { sparks: 90, fireworks: 120, confetti: 170, stars: 52, maxDpr: 2, sparkStep: 4 }
};

let confetti = [];
let sparks = [];
let fireworks = [];
let shootingStars = [];
let stars = [];
let waves = [];
let currentPower = 0.04;
let totalSparksSpawned = 0;
let viewW = window.innerWidth;
let viewH = window.innerHeight;
let isPaused = false;
let sceneRafId = 0;

function getProfile() {
  return isMobile ? LIMITS.mobile : LIMITS.desktop;
}

function pushCapped(arr, item, max) {
  if (arr.length >= max) arr.shift();
  arr.push(item);
}

function updateSparkCounter(amount) {
  totalSparksSpawned += amount;
  if (sparkCounterEl) {
    sparkCounterEl.textContent = String(totalSparksSpawned);
  }
}

function resizeCanvas() {
  if (!canvas || !ctx) return;
  isMobile = mobileQuery.matches;
  const profile = getProfile();
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, profile.maxDpr);

  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  stars = Array.from({ length: profile.stars }, () => ({
    x: Math.random() * viewW,
    y: Math.random() * viewH,
    r: 0.7 + Math.random() * 1.8,
    phase: Math.random() * Math.PI * 2,
    speed: 0.02 + Math.random() * 0.03
  }));
}

window.addEventListener("resize", resizeCanvas, { passive: true });
resizeCanvas();

function spawnShootingStar() {
  pushCapped(shootingStars, {
    x: Math.random() * viewW * 0.75,
    y: Math.random() * viewH * 0.35,
    vx: 6.5 + Math.random() * 4.5,
    vy: 2.6 + Math.random() * 2.5,
    len: 75 + Math.random() * 55,
    alpha: 0.95
  }, 3);
}

function spawnLightWave(x, y, maxRadius = 110) {
  pushCapped(waves, {
    x,
    y,
    r: 10,
    maxRadius,
    alpha: 0.55,
    color: Math.random() > 0.5 ? "#ffe082" : "#ff6b9d"
  }, 12);
}

function spawnFlameSparks() {
  const stage = document.getElementById("flame-stage");
  if (!stage) return;
  const rect = stage.getBoundingClientRect();
  const originX = rect.left + rect.width * 0.5;
  const originY = rect.top + rect.height * 0.65;
  const { sparks: maxSparks } = getProfile();

  const count = Math.min(isMobile ? 2 : 3, 1 + Math.floor(currentPower * 2));
  for (let i = 0; i < count; i++) {
    pushCapped(sparks, {
      x: originX + (Math.random() - 0.5) * (34 + currentPower * 48),
      y: originY + (Math.random() - 0.5) * 22,
      vx: (Math.random() - 0.5) * (1.8 + currentPower * 2.4),
      vy: -(2.2 + Math.random() * (3.2 + currentPower * 3.6)),
      radius: 1.5 + Math.random() * (2 + currentPower * 2),
      alpha: 0.92,
      decay: 0.015 + Math.random() * 0.014,
      color: Math.random() > 0.45 ? "#ffe57f" : "#ff6d2e"
    }, maxSparks);
  }
  updateSparkCounter(count);
}

function spawnMiniSparkBurst(x, y) {
  const burstCount = isMobile ? 10 : 16;
  const { sparks: maxSparks } = getProfile();
  for (let i = 0; i < burstCount; i++) {
    const angle = (Math.PI * 2 * i) / burstCount + Math.random() * 0.3;
    const speed = 2.2 + Math.random() * 4.5;
    pushCapped(sparks, {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      radius: 1.8 + Math.random() * 2.1,
      alpha: 1,
      decay: 0.025 + Math.random() * 0.015,
      color: i % 2 === 0 ? "#ffe082" : "#ff70a6"
    }, maxSparks);
  }
  spawnLightWave(x, y, 80);
  updateSparkCounter(burstCount);
}

function launchFinaleFireworks() {
  const spots = [
    [viewW * 0.18, viewH * 0.25],
    [viewW * 0.5, viewH * 0.18],
    [viewW * 0.82, viewH * 0.26]
  ];
  const palette = ["#ffe082", "#ff5e7e", "#6cf0ff", "#ff9e44", "#ffffff"];
  const perSpot = isMobile ? 16 : 28;
  const { fireworks: maxFireworks } = getProfile();

  spots.forEach(([fx, fy], idx) => {
    setTimeout(() => {
      if (isPaused) return;
      spawnLightWave(fx, fy, 135);
      for (let i = 0; i < perSpot; i++) {
        const angle = (Math.PI * 2 * i) / perSpot;
        const speed = 2.4 + Math.random() * 4.8;
        pushCapped(fireworks, {
          x: fx,
          y: fy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.02 + Math.random() * 0.012,
          color: palette[(i + idx) % palette.length]
        }, maxFireworks);
      }
      updateSparkCounter(perSpot);
    }, idx * 260);
  });
}

function launchConfettiBurst() {
  const palette = ["#ffe082", "#ff5e7e", "#6cf0ff", "#b8ff66", "#ff9e44", "#ffffff", "#d980fa"];
  const sources = [viewW * 0.12, viewW * 0.34, viewW * 0.66, viewW * 0.88];
  const count = isMobile ? 18 : 34;
  const { confetti: maxConfetti } = getProfile();

  sources.forEach((sx, idx) => {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.85;
      const speed = 10.5 + Math.random() * 12;
      pushCapped(confetti, {
        x: sx + (Math.random() - 0.5) * 50,
        y: viewH + 14,
        vx: Math.cos(angle) * speed + (idx < 2 ? 1.1 : -1.1),
        vy: Math.sin(angle) * speed,
        size: 5.5 + Math.random() * 7.5,
        color: palette[Math.floor(Math.random() * palette.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.28,
        gravity: 0.23 + Math.random() * 0.08,
        drag: 0.985,
        alpha: 0.9,
        shape: Math.random() > 0.35 ? "rect" : "circle"
      }, maxConfetti);
    }
  });
}

let tick = 0;
function renderScene() {
  if (isPaused || !ctx) return;

  ctx.clearRect(0, 0, viewW, viewH);
  tick += 1;

  const { sparkStep } = getProfile();
  if (tick % sparkStep === 0) spawnFlameSparks();
  if (tick % 260 === 0 && shootingStars.length < 2) spawnShootingStar();

  ctx.fillStyle = "#fff6cc";
  for (let i = 0; i < stars.length; i++) {
    const st = stars[i];
    st.phase += st.speed;
    ctx.globalAlpha = 0.18 + (Math.sin(st.phase) * 0.5 + 0.5) * 0.42;
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const ss = shootingStars[i];
    ss.x += ss.vx;
    ss.y += ss.vy;
    ss.alpha -= 0.015;
    if (ss.alpha <= 0.02 || ss.x > viewW + 120 || ss.y > viewH + 120) {
      shootingStars.splice(i, 1);
      continue;
    }
    const grad = ctx.createLinearGradient(ss.x, ss.y, ss.x - ss.len, ss.y - ss.len * 0.42);
    grad.addColorStop(0, `rgba(255, 246, 204, ${ss.alpha})`);
    grad.addColorStop(1, "rgba(255, 246, 204, 0)");
    ctx.globalAlpha = 1;
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ss.x, ss.y);
    ctx.lineTo(ss.x - ss.len, ss.y - ss.len * 0.42);
    ctx.stroke();
  }

  ctx.lineWidth = 2;
  for (let i = waves.length - 1; i >= 0; i--) {
    const wv = waves[i];
    wv.r += (wv.maxRadius - wv.r) * 0.08;
    wv.alpha *= 0.93;
    if (wv.alpha <= 0.02) {
      waves.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = wv.alpha;
    ctx.strokeStyle = wv.color;
    ctx.beginPath();
    ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx + Math.sin(s.y * 0.04) * 0.45;
    s.y += s.vy;
    s.alpha -= s.decay;
    if (s.alpha <= 0.03 || s.y < -30) {
      sparks.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = Math.max(0, s.alpha);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = fireworks.length - 1; i >= 0; i--) {
    const f = fireworks[i];
    f.x += f.vx;
    f.y += f.vy;
    f.vx *= 0.96;
    f.vy = f.vy * 0.96 + 0.09;
    f.alpha -= f.decay;
    if (f.alpha <= 0.02) {
      fireworks.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = Math.max(0, f.alpha);
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = confetti.length - 1; i >= 0; i--) {
    const p = confetti[i];
    p.vx *= p.drag;
    p.vy = p.vy * p.drag + p.gravity;
    p.x += p.vx + Math.sin(p.y * 0.022) * 0.65;
    p.y += p.vy;
    p.rotation += p.vRot;
    if (p.y > viewH * 0.62 && p.vy > 0) p.alpha -= 0.015;
    if (p.y >= viewH + 45 || p.alpha <= 0.02) {
      confetti.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;
    if (p.shape === "rect") {
      ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.globalAlpha = 1;
  sceneRafId = requestAnimationFrame(renderScene);
}

document.addEventListener("visibilitychange", () => {
  isPaused = document.hidden;
  if (!isPaused && ctx) {
    cancelAnimationFrame(sceneRafId);
    sceneRafId = requestAnimationFrame(renderScene);
  }
});

if (ctx) sceneRafId = requestAnimationFrame(renderScene);

// 5. Плавний підйом вогника від 1 до 44
const flameStage = document.getElementById("flame-stage");
const ageNumber = document.getElementById("age-number");
const streakLabel = document.getElementById("streak-label");
const meterFill = document.getElementById("streak-meter-fill");

const targetAge = 44;
const duration = prefersReducedMotion ? 450 : 3600;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function startAgeFlame() {
  if (!flameStage || !ageNumber || !meterFill) return;
  const start = performance.now();
  let lastShown = 0;

  function step(now) {
    const raw = Math.min((now - start) / duration, 1);
    const eased = easeOutCubic(raw);
    const age = Math.max(1, Math.round(1 + eased * (targetAge - 1)));
    const power = (age - 1) / (targetAge - 1);

    currentPower = power;
    flameStage.style.setProperty("--power", power.toFixed(3));
    meterFill.style.width = `${Math.max(3, power * 100)}%`;

    if (age !== lastShown) {
      lastShown = age;
      ageNumber.textContent = String(age);
      ageNumber.classList.remove("pop");
      void ageNumber.offsetWidth;
      ageNumber.classList.add("pop");
    }

    if (raw < 1) {
      requestAnimationFrame(step);
    } else {
      ageNumber.textContent = String(targetAge);
      currentPower = 1;
      flameStage.style.setProperty("--power", "1");
      meterFill.style.width = "100%";
      if (streakLabel) streakLabel.textContent = "44 роки на максимумі";
      launchConfettiBurst();
      launchFinaleFireworks();
      if (!isMobile) setTimeout(launchConfettiBurst, 550);
    }
  }

  requestAnimationFrame(step);
}

window.addEventListener("load", () => setTimeout(startAgeFlame, 350), { once: true });

// 6. Смайлики по тапу/кліку
const emojiLayer = document.getElementById("emoji-layer");
const emojis = ["🔥", "🎉", "🥂", "✨", "💛", "🥳", "🎂", "🌟", "👏", "💥", "🫶", "🍾"];

document.addEventListener("click", (e) => {
  if (!emojiLayer || e.target.closest("button, a, .mood-bar")) return;
  const maxEmojis = isMobile ? 10 : 15;

  while (emojiLayer.children.length >= maxEmojis) {
    emojiLayer.removeChild(emojiLayer.firstElementChild);
  }

  const el = document.createElement("span");
  el.className = "tap-emoji";
  el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
  el.style.left = `${e.clientX}px`;
  el.style.top = `${e.clientY}px`;
  emojiLayer.appendChild(el);

  spawnLightWave(e.clientX, e.clientY, 52);
  el.addEventListener("animationend", () => el.remove(), { once: true });
});

// 7. Перемикачі атмосфери вечора
const moodButtons = document.querySelectorAll(".mood-btn");
const toastNote = document.getElementById("toast-note");
const moodMessages = {
  sunset: "Теплий вечірній градієнт увімкнено",
  ember: "Гарячий акцент полум'я увімкнено",
  velvet: "Оксамитове нічне світло увімкнено"
};

moodButtons.forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const theme = btn.dataset.theme;
    document.body.dataset.theme = theme;
    moodButtons.forEach((b) => {
      const isActive = b === btn;
      b.classList.toggle("active", isActive);
      b.setAttribute("aria-pressed", String(isActive));
    });
    if (toastNote && moodMessages[theme]) {
      toastNote.textContent = moodMessages[theme];
    }
  });
});

// 8. Капсула з 50 передбаченнями (жіноча форма для мами)
const predictions = [
  "Цього року ти знайдеш спокійніший ритм і перестанеш витрачати сили на дрібниці.",
  "З’явиться проєкт або справа, яка дасть і гроші, і справжнє задоволення.",
  "Сон стане глибшим, а ранкові підйоми легшими без зайвої кави.",
  "Поїздка, яку довго відкладала, нарешті відбудеться і перезавантажить голову.",
  "Порядок у фінансах принесе відчуття свободи та впевненості.",
  "Старий знайомий нагадає про себе з хорошою новиною чи вигідною пропозицією.",
  "Навчишся впевнено казати «ні» там, де раніше погоджувалася зі втомою.",
  "Вдома буде більше теплих вечорів без поспіху і зайвого шуму.",
  "Один сміливий крок у першому півріччі окупиться вже восени.",
  "Здоров’я віддячить за увагу до себе стабільною енергією.",
  "З’явиться нова звичка, яка непомітно зробить життя зручнішим.",
  "Суперечка, яка тягнулася давно, закриється на твою користь.",
  "Випадкова розмова підкаже ідею для покращення побуту чи роботи.",
  "Більше моментів, коли хочеться просто посміхнутися без причини.",
  "Техніка та плани нарешті працюватимуть без збоїв у найважливіший день.",
  "Отримаєш щиру подяку за допомогу, яку колись зробила мовчки.",
  "Час на хобі повернеться в розклад без почуття провини.",
  "Фінансова подушка стане помітно товщою.",
  "Навколо залишаться рівно ті люди, з якими легко мовчати.",
  "Один несподіваний вихідний подарує більше радості, ніж ціла відпустка.",
  "Рішення, прийняте з холодною головою, вбереже від зайвих витрат.",
  "З’явиться смачне місце або рецепт, який стане сімейним фаворитом.",
  "Впевненість у власному досвіді звучатиме голосніше за сумніви.",
  "Справи, які висіли у списку місяцями, закриються за один тиждень.",
  "Отримаєш гарну новину здалеку, якої зовсім не чекала.",
  "Більше руху на свіжому повітрі і менше прокручування стрічки.",
  "Вдалий вибір або вигідна покупка піднімуть настрій надовго.",
  "Зможеш делегувати частину рутини й звільнити вечори.",
  "Твоя іронія й тверезий погляд не раз розрядять напружену ситуацію.",
  "Новий інструмент чи навичка зекономлять десятки годин.",
  "Сімейна зустріч пройде тепло, щиро й без зайвих запитань.",
  "З’явиться чітке бачення, чого хочеш на наступний яскравий ювілей.",
  "Гроші приходитимуть рівніше й прогнозованіше.",
  "Один вечір під зорями або біля води запам’ятається на роки.",
  "Менше зайвих обіцянок і більше виконаних планів.",
  "Натхнення повернеться саме тоді, коли воно буде потрібно.",
  "Вдалий збіг обставин відкриє двері без зайвого тиску.",
  "Зможеш відпустити те, що вже давно вичерпало себе.",
  "Подарунок, який зробиш собі сама, виявиться влучанням у десятку.",
  "Більше терпіння до себе і менше самокритики.",
  "У важливій розмові саме ти матимеш найвагоміший аргумент.",
  "Осінь принесе стабільність і відчуття міцного ґрунту під ногами.",
  "З’явиться привід пишатися тим, як ти тримала удар.",
  "Короткий маршрут на вихідних стане найкращою пригодою року.",
  "Дім стане місцем повної тиші й відновлення.",
  "Отримаєш шанс виправити стару помилку вже з іншим досвідом.",
  "Сміх у компанії близьких звучатиме частіше.",
  "Усі важливі документи та домовленості оформляться з першого разу.",
  "Рік принесе рівно стільки викликів, скільки потрібно для росту.",
  "Наприкінці року ти скажеш: це був чесний і хороший рік."
];

const randomBtn = document.getElementById("random-btn");
const capsule = document.getElementById("capsule");
const predictionText = document.getElementById("prediction-text");
const capsuleCounter = document.getElementById("capsule-counter");

let currentIndex = -1;

if (randomBtn && capsule && predictionText && capsuleCounter) {
  randomBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    let next = Math.floor(Math.random() * predictions.length);
    if (next === currentIndex) {
      next = (currentIndex + 1) % predictions.length;
    }
    currentIndex = next;

    capsule.classList.remove("pulse");
    void capsule.offsetWidth;
    capsule.classList.add("pulse");

    predictionText.classList.add("swap");
    setTimeout(() => {
      predictionText.textContent = predictions[currentIndex];
      capsuleCounter.textContent = `#${currentIndex + 1} / ${predictions.length}`;
      predictionText.classList.remove("swap");
    }, 160);

    const r = randomBtn.getBoundingClientRect();
    spawnMiniSparkBurst(r.left + r.width * 0.5, r.top + r.height * 0.5);
  });
}