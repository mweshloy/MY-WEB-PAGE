const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

window.addEventListener('load', () => {
  window.setTimeout(() => document.querySelector('#loader')?.classList.add('hidden'), 500);
});

document.querySelector('#year').textContent = new Date().getFullYear();

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#main-nav');
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

const themeToggle = document.querySelector('.theme-toggle');
const savedTheme = localStorage.getItem('portfolio-theme');
if (savedTheme === 'light') document.body.classList.add('light');
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('light');
  localStorage.setItem('portfolio-theme', document.body.classList.contains('light') ? 'light' : 'dark');
});

const sections = [...document.querySelectorAll('main section[id]')];
const navLinks = [...nav.querySelectorAll('a')];
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => link.classList.toggle('active', link.hash === `#${entry.target.id}`));
  });
}, { rootMargin: '-35% 0px -55%', threshold: 0 });
sections.forEach((section) => sectionObserver.observe(section));

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));

const roles = ['Firefighter.', 'Forex trader.', 'Web developer.'];
const typingText = document.querySelector('#typing-text');
let roleIndex = 0;
let characterIndex = 0;
let deleting = false;
function typeRole() {
  if (reducedMotion) {
    typingText.textContent = roles[0];
    return;
  }
  const role = roles[roleIndex];
  typingText.textContent = deleting ? role.slice(0, characterIndex--) : role.slice(0, characterIndex++);
  if (!deleting && characterIndex > role.length) {
    deleting = true;
    setTimeout(typeRole, 1400);
  } else if (deleting && characterIndex < 0) {
    deleting = false;
    roleIndex = (roleIndex + 1) % roles.length;
    setTimeout(typeRole, 350);
  } else {
    setTimeout(typeRole, deleting ? 45 : 75);
  }
}
typeRole();

const concepts = {
  smc: {
    label: 'Institutional structure', name: 'Smart Money Concepts',
    description: 'Map liquidity, identify displacement, and wait for price to return to a defined order block.',
    items: ['Liquidity pool', 'Break of structure', 'Order block entry']
  },
  zones: {
    label: 'Imbalance and reaction', name: 'Supply & Demand',
    description: 'Focus on origin zones where aggressive buying or selling previously created an imbalance.',
    items: ['Rally–base–drop', 'Drop–base–rally', 'Fresh zone retest']
  },
  liquidity: {
    label: 'Where orders concentrate', name: 'Liquidity',
    description: 'Equal highs and lows often mark resting orders. Trade the reaction after price sweeps those levels.',
    items: ['Buy-side liquidity', 'Sell-side liquidity', 'Inducement and sweep']
  }
};

document.querySelectorAll('.concept-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.concept-tab').forEach((item) => {
      item.classList.remove('active');
      item.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    const concept = concepts[tab.dataset.concept];
    document.querySelector('#concept-label').textContent = concept.label;
    document.querySelector('#concept-name').textContent = concept.name;
    document.querySelector('#concept-description').textContent = concept.description;
    document.querySelector('#concept-list').innerHTML = concept.items.map((item) => `<li>${item}</li>`).join('');
  });
});

const diagram = document.querySelector('#smc-diagram');
let diagramTimer;
let diagramStep = 0;
const diagramSteps = ['#liquidity-placeholder', '.liquidity-zone', '.bos-line', '.zone', '.entry-dot', '.tp-line'];
function runDiagramStep() {
  diagramStep = (diagramStep + 1) % 7;
  diagram.style.filter = diagramStep ? 'saturate(1.2)' : 'none';
  const path = diagram.querySelector('.price-path');
  path.style.strokeDasharray = '1200';
  path.style.strokeDashoffset = String(Math.max(0, 1200 - diagramStep * 210));
}
document.querySelector('#diagram-play').addEventListener('click', () => {
  clearInterval(diagramTimer);
  diagramTimer = setInterval(runDiagramStep, 900);
});
document.querySelector('#diagram-pause').addEventListener('click', () => clearInterval(diagramTimer));
document.querySelector('#diagram-replay').addEventListener('click', () => {
  clearInterval(diagramTimer); diagramStep = 0;
  diagram.querySelector('.price-path').style.strokeDashoffset = '1200';
  diagramTimer = setInterval(runDiagramStep, 900);
});
document.querySelector('#direction-toggle').addEventListener('click', (event) => {
  const bullish = event.target.textContent === 'Bullish';
  event.target.textContent = bullish ? 'Bearish' : 'Bullish';
  diagram.querySelector('.price-path').style.transform = bullish ? 'scaleY(-1)' : 'scaleY(1)';
  diagram.querySelector('.price-path').style.transformOrigin = 'center';
  diagram.setAttribute('aria-label', `${bullish ? 'Bearish' : 'Bullish'} Smart Money Concepts setup`);
});

const sessionsElement = document.querySelector('#sessions');
const sessions = [
  { name: 'Sydney', open: 22, close: 7 },
  { name: 'Tokyo', open: 0, close: 9 },
  { name: 'London', open: 8, close: 17 },
  { name: 'New York', open: 13, close: 22 }
];
function isSessionOpen(hour, open, close) {
  return open < close ? hour >= open && hour < close : hour >= open || hour < close;
}
function updateSessions() {
  const now = new Date();
  const utcHour = now.getUTCHours() + now.getUTCMinutes() / 60;
  const eastAfrica = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  document.querySelector('#east-africa-time').textContent = eastAfrica.toLocaleTimeString([], { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  sessionsElement.innerHTML = sessions.map((session) => {
    const active = isSessionOpen(utcHour, session.open, session.close);
    return `<div class="session${active ? ' active' : ''}"><b>${session.name}</b><small>${active ? 'OPEN NOW' : 'CLOSED'}</small></div>`;
  }).join('');
}
updateSessions();
setInterval(updateSessions, 1000);

const balanceInput = document.querySelector('#balance');
const riskInput = document.querySelector('#risk');
const pipsInput = document.querySelector('#pips');
const pairInput = document.querySelector('#pair');
function calculatePosition() {
  const balance = Number(balanceInput.value);
  const riskPercent = Number(riskInput.value);
  const pips = Number(pipsInput.value);
  const pipValue = Number(pairInput.value);
  if (!balance || !riskPercent || !pips) {
    document.querySelector('#lot-size').textContent = '—';
    document.querySelector('#risk-amount').textContent = 'Check values';
    return;
  }
  const riskAmount = balance * riskPercent / 100;
  const lotSize = riskAmount / (pips * pipValue);
  document.querySelector('#lot-size').textContent = lotSize.toFixed(2);
  document.querySelector('#risk-amount').textContent = `Risk: $${riskAmount.toFixed(2)}`;
}
[balanceInput, riskInput, pipsInput, pairInput].forEach((input) => input.addEventListener('input', calculatePosition));
calculatePosition();

const trades = [
  { pair: 'XAUUSD', direction: 'Long', entry: '2,344', sl: '2,336', tp: '2,360', rr: '2.00', result: 'win' },
  { pair: 'EURUSD', direction: 'Short', entry: '1.0872', sl: '1.0890', tp: '1.0828', rr: '2.44', result: 'win' },
  { pair: 'GBPJPY', direction: 'Long', entry: '201.40', sl: '200.80', tp: '202.60', rr: '2.00', result: 'loss' },
  { pair: 'USDJPY', direction: 'Short', entry: '156.31', sl: '156.90', tp: '155.13', rr: '2.00', result: 'win' },
  { pair: 'EURGBP', direction: 'Long', entry: '.8590', sl: '.8568', tp: '.8634', rr: '2.00', result: 'loss' },
  { pair: 'XAUUSD', direction: 'Short', entry: '2,382', sl: '2,391', tp: '2,364', rr: '2.00', result: 'win' }
];
const tradeGrid = document.querySelector('#trade-grid');
function renderTrades(filter = 'all') {
  tradeGrid.innerHTML = trades.filter((trade) => filter === 'all' || trade.result === filter).map((trade) => `
    <article class="trade"><div class="trade-head"><b>${trade.pair} · ${trade.direction}</b><span class="trade-result ${trade.result === 'loss' ? 'loss' : ''}">${trade.result === 'win' ? 'WIN' : 'LOSS'}</span></div>
    <dl><div><dt>Entry</dt><dd>${trade.entry}</dd></div><div><dt>RR</dt><dd>1:${trade.rr}</dd></div><div><dt>SL</dt><dd>${trade.sl}</dd></div><div><dt>TP</dt><dd>${trade.tp}</dd></div></dl></article>`).join('');
}
renderTrades();
document.querySelectorAll('.journal-filter button').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('.journal-filter button').forEach((item) => item.classList.remove('active'));
  button.classList.add('active');
  renderTrades(button.dataset.filter);
}));

function updateRiskReward() {
  const entry = Number(document.querySelector('#rr-entry').value);
  const stop = Number(document.querySelector('#rr-stop').value);
  const profit = Number(document.querySelector('#rr-profit').value);
  const risk = Math.abs(entry - stop);
  const reward = Math.abs(profit - entry);
  const ratio = risk ? reward / risk : 0;
  document.querySelector('#rr-risk').style.width = '100%';
  document.querySelector('#rr-reward').style.width = '100%';
  document.querySelector('#rr-entry-marker').style.width = '100%';
  document.querySelector('.rr-bar').style.gridTemplateColumns = `${stop}% ${entry - stop}% ${100 - entry}%`;
  document.querySelector('#rr-output').textContent = `1 : ${ratio.toFixed(2)}`;
}
['rr-entry', 'rr-stop', 'rr-profit'].forEach((id) => document.querySelector(`#${id}`).addEventListener('input', updateRiskReward));
updateRiskReward();

const contactForm = document.querySelector('#contact-form');
contactForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const status = document.querySelector('#form-status');
  const button = contactForm.querySelector('button[type="submit"]');
  if (!contactForm.checkValidity()) {
    status.textContent = 'Please complete all fields with a valid email.';
    status.style.color = 'var(--ember)';
    contactForm.reportValidity();
    return;
  }
  button.disabled = true;
  button.textContent = 'Sending…';
  status.textContent = '';
  try {
    const response = await fetch(contactForm.action, { method: 'POST', body: new FormData(contactForm), headers: { Accept: 'application/json' } });
    if (response.ok) {
      status.textContent = 'Thank you — your message has been sent.';
      status.style.color = 'var(--teal)';
      contactForm.reset();
    } else {
      status.textContent = 'Sorry, the message could not be sent. Please try again.';
      status.style.color = 'var(--ember)';
    }
  } catch (error) {
    status.textContent = 'Unable to connect. Please check your connection and try again.';
    status.style.color = 'var(--ember)';
  } finally {
    button.disabled = false;
    button.innerHTML = 'Send message <span>↗</span>';
  }
});

function setupHeroCanvas() {
  const canvas = document.querySelector('#market-canvas');
  const context = canvas.getContext('2d');
  let active = true;
  let width = 0;
  let height = 0;
  let candles = [];
  let embers = [];
  let mouseX = -100;
  let mouseY = -100;

  function resize() {
    const rect = canvas.getBoundingRect?.() || canvas.getBoundingClientRect();
    width = rect.width || canvas.clientWidth;
    height = rect.height || canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    candles = [];
    for (let x = 0; x < width + 30; x += 24) {
      const trend = height * 0.58 + Math.sin(x / 110) * 50;
      candles.push({ x, y: trend + (Math.random() - .5) * 90, height: 18 + Math.random() * 48, up: Math.random() > .45 });
    }
  }
  resize();
  window.addEventListener('resize', resize);
  canvas.parentElement.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
  });
  canvas.parentElement.addEventListener('mouseleave', () => { mouseX = -100; mouseY = -100; });

  function createEmber() {
    embers.push({ x: Math.random() * width, y: height + 10, size: 1 + Math.random() * 2.5, speed: .35 + Math.random() * 1.1, drift: (Math.random() - .5) * .5 });
  }

  function draw() {
    if (!active) { requestAnimationFrame(draw); return; }
    context.clearRect(0, 0, width, height);
    if (Math.random() < .12) createEmber();
    embers = embers.filter((ember) => ember.y > -20);
    candles.forEach((candle) => {
      candle.x -= reducedMotion ? 0 : .12;
      if (candle.x < -30) {
        candle.x = width + 20;
        candle.y += (Math.random() - .5) * 36;
        candle.y = Math.max(height * .35, Math.min(height * .78, candle.y));
        candle.up = Math.random() > .45;
      }
      const nearMouse = Math.abs(candle.x - mouseX) < 80;
      const candleHeight = candle.height + (nearMouse ? 28 : 0);
      context.globalAlpha = nearMouse ? .9 : .28;
      context.fillStyle = candle.up ? '#00e5c0' : '#ff5a1f';
      context.fillRect(candle.x, candle.y - candleHeight / 2, 8, candleHeight);
      context.fillRect(candle.x + 3.5, candle.y - candleHeight / 2 - 8, 1, candleHeight + 16);
    });
    context.globalAlpha = 1;
    embers.forEach((ember) => {
      ember.y -= ember.speed;
      ember.x += ember.drift;
      context.beginPath();
      context.fillStyle = 'rgba(255,90,31,.8)';
      context.shadowColor = '#ff5a1f';
      context.shadowBlur = 8;
      context.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
    });
    if (!reducedMotion) requestAnimationFrame(draw);
  }
  draw();

  const heroObserver = new IntersectionObserver((entries) => { active = entries[0].isIntersecting; });
  heroObserver.observe(canvas.parentElement);
}
setupHeroCanvas();

function setupChartCanvas() {
  const canvas = document.querySelector('#chart-canvas');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  const dateInput = document.querySelector('#chart-date');
  let timeframe = '1H';
  let selectedDate = new Date();
  let mousePosition = null;

  if (dateInput) {
    dateInput.value = selectedDate.toISOString().slice(0, 10);
  }

  function seededRandom(seed) {
    let value = seed % 2147483647;
    if (value <= 0) value += 2147483646;
    return () => (value = value * 16807 % 2147483647) / 2147483647;
  }

  function createCandles() {
    const seed = Number(selectedDate.toISOString().slice(0, 10).replaceAll('-', '')) + timeframe.length * 97;
    const random = seededRandom(seed);
    const count = timeframe === '1W' ? 28 : timeframe === '1D' ? 34 : 42;
    const candles = [];
    let close = 2340;

    for (let i = 0; i < count; i += 1) {
      const open = close;
      const change = (random() - 0.46) * (timeframe === '1W' ? 26 : timeframe === '1D' ? 18 : 10);
      close = open + change;
      const high = Math.max(open, close) + 3 + random() * 9;
      const low = Math.min(open, close) - 3 - random() * 9;
      candles.push({ open, close, high, low });
    }
    return candles;
  }

  function draw() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, rect.width, rect.height);

    const candles = createCandles();
    const rightPadding = 58;
    const bottomPadding = 26;
    const plotWidth = rect.width - rightPadding;
    const plotHeight = rect.height - bottomPadding;
    const highs = candles.map((candle) => candle.high);
    const lows = candles.map((candle) => candle.low);
    const max = Math.max(...highs);
    const min = Math.min(...lows);
    const range = max - min || 1;
    const step = plotWidth / candles.length;
    const candleWidth = Math.max(3, Math.min(12, step * 0.58));
    const toY = (price) => plotHeight - ((price - min) / range) * (plotHeight - 18) - 9;

    context.strokeStyle = getComputedStyle(document.body).getPropertyValue('--line');
    context.lineWidth = 1;
    context.font = '10px Inter, system-ui, sans-serif';
    context.textAlign = 'left';

    for (let i = 0; i <= 5; i += 1) {
      const y = 10 + i * (plotHeight - 20) / 5;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(plotWidth, y);
      context.stroke();
      const price = max - i * range / 5;
      context.fillStyle = getComputedStyle(document.body).getPropertyValue('--muted');
      context.fillText(price.toFixed(2), plotWidth + 8, y + 3);
    }

    candles.forEach((candle, index) => {
      const x = step * index + step / 2;
      const isUp = candle.close >= candle.open;
      const color = isUp ? '#00b894' : '#df6a3a';
      context.strokeStyle = color;
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(x, toY(candle.high));
      context.lineTo(x, toY(candle.low));
      context.stroke();

      const openY = toY(candle.open);
      const closeY = toY(candle.close);
      const bodyTop = Math.min(openY, closeY);
      const bodyHeight = Math.max(2, Math.abs(closeY - openY));
      context.fillRect(x - candleWidth / 2, bodyTop, candleWidth, bodyHeight);

      if (index % Math.max(2, Math.floor(candles.length / 6)) === 0) {
        const dateOffset = index - candles.length;
        const labelDate = new Date(selectedDate);
        labelDate.setDate(labelDate.getDate() + dateOffset);
        context.fillStyle = getComputedStyle(document.body).getPropertyValue('--muted');
        context.textAlign = 'center';
        context.fillText(labelDate.toLocaleDateString([], { month: 'short', day: 'numeric' }), x, rect.height - 8);
      }
    });

    if (mousePosition) {
      const index = Math.max(0, Math.min(candles.length - 1, Math.floor(mousePosition.x / step)));
      const candle = candles[index];
      const x = step * index + step / 2;
      const price = max - (mousePosition.y - 9) / (plotHeight - 18) * range;
      context.setLineDash([4, 4]);
      context.strokeStyle = getComputedStyle(document.body).getPropertyValue('--muted');
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, plotHeight);
      context.moveTo(0, mousePosition.y);
      context.lineTo(plotWidth, mousePosition.y);
      context.stroke();
      context.setLineDash([]);

      const label = `O ${candle.open.toFixed(2)}  H ${candle.high.toFixed(2)}  L ${candle.low.toFixed(2)}  C ${candle.close.toFixed(2)}`;
      context.fillStyle = getComputedStyle(document.body).getPropertyValue('--surface-2');
      context.fillRect(8, 8, context.measureText(label).width + 16, 24);
      context.fillStyle = getComputedStyle(document.body).getPropertyValue('--text');
      context.textAlign = 'left';
      context.fillText(label, 16, 24);
      void price;
    }

    const last = candles[candles.length - 1];
    const lastY = toY(last.close);
    context.setLineDash([3, 3]);
    context.strokeStyle = last.close >= last.open ? '#00b894' : '#df6a3a';
    context.beginPath();
    context.moveTo(0, lastY);
    context.lineTo(plotWidth, lastY);
    context.stroke();
    context.setLineDash([]);
  }

  document.querySelectorAll('.chart-timeframe').forEach((button) => {
    button.addEventListener('click', () => {
      document.querySelectorAll('.chart-timeframe').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      timeframe = button.dataset.timeframe;
      draw();
    });
  });

  dateInput?.addEventListener('change', () => {
    if (!dateInput.value) return;
    selectedDate = new Date(`${dateInput.value}T12:00:00`);
    draw();
  });

  document.querySelector('#chart-prev')?.addEventListener('click', () => {
    selectedDate.setDate(selectedDate.getDate() - (timeframe === '1W' ? 7 : timeframe === '1D' ? 1 : 1));
    dateInput.value = selectedDate.toISOString().slice(0, 10);
    draw();
  });

  document.querySelector('#chart-next')?.addEventListener('click', () => {
    selectedDate.setDate(selectedDate.getDate() + (timeframe === '1W' ? 7 : 1));
    dateInput.value = selectedDate.toISOString().slice(0, 10);
    draw();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mousePosition = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    draw();
  });
  canvas.addEventListener('mouseleave', () => { mousePosition = null; draw(); });
  window.addEventListener('resize', draw);
  draw();
}
setupChartCanvas();
