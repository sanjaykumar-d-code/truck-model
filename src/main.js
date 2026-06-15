import './style.css';
import { SceneManager } from './scene.js';

/* ============================================================
   APEXAXLE — Cinematic Parallax Scrolling Engine
   ============================================================ */

// --- CURSOR ---
const cursor = document.getElementById('cursor');
const cursorTrail = document.getElementById('cursor-trail');
let mouseX = 0, mouseY = 0;
let trailX = 0, trailY = 0;

document.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
  if (cursor) {
    cursor.style.left = mouseX + 'px';
    cursor.style.top = mouseY + 'px';
  }
});

function animateCursorTrail() {
  trailX += (mouseX - trailX) * 0.12;
  trailY += (mouseY - trailY) * 0.12;
  if (cursorTrail) {
    cursorTrail.style.left = trailX + 'px';
    cursorTrail.style.top = trailY + 'px';
  }
  requestAnimationFrame(animateCursorTrail);
}
animateCursorTrail();

// Cursor hover effects
document.querySelectorAll('button, a, .part-card').forEach(el => {
  el.addEventListener('mouseenter', () => {
    if (cursor) cursor.style.transform = 'translate(-50%, -50%) scale(2)';
    if (cursorTrail) {
      cursorTrail.style.transform = 'translate(-50%, -50%) scale(1.5)';
      cursorTrail.style.borderColor = 'rgba(255,85,0,0.7)';
    }
  });
  el.addEventListener('mouseleave', () => {
    if (cursor) cursor.style.transform = 'translate(-50%, -50%) scale(1)';
    if (cursorTrail) {
      cursorTrail.style.transform = 'translate(-50%, -50%) scale(1)';
      cursorTrail.style.borderColor = 'rgba(255,85,0,0.4)';
    }
  });
});

// --- SCROLL STATE ---
let scrollY = 0;
let ticking = false;

const nav = document.getElementById('main-nav');
const progressFill = document.getElementById('progress-fill');
const navChapterLabel = document.getElementById('nav-chapter-label');
const scrollProgressText = document.getElementById('scroll-progress-text');

// Chapter configuration
const chapters = [
  { id: 'scene-hero', label: 'CH 01', text: 'THE FOUNDATION' },
  { id: 'scene-parts', label: 'CH 02', text: 'COMPONENT DISCOVERY' },
  { id: 'scene-assembly', label: 'CH 03', text: 'FACTORY CONVERGENCE' },
  { id: 'scene-reveal', label: 'CH 04', text: 'THE MACHINE' },
  { id: 'scene-desert', label: 'CH 05', text: 'DESERT ENDURANCE' },
  { id: 'scene-stats', label: 'CH 06', text: 'BY THE NUMBERS' },
  { id: 'scene-cta', label: 'CH 07', text: 'YOUR FLEET AWAITS' },
];

// --- PARALLAX LAYERS ---
const parallaxLayers = document.querySelectorAll('[data-speed]');

function updateParallax(sy) {
  parallaxLayers.forEach(layer => {
    const speed = parseFloat(layer.getAttribute('data-speed'));
    const parent = layer.closest('.parallax-scene');
    if (!parent) return;

    const rect = parent.getBoundingClientRect();
    const viewH = window.innerHeight;

    // Only animate layers in or near the viewport
    if (rect.bottom < -viewH || rect.top > viewH * 2) return;

    const relativeScroll = sy - (parent.offsetTop - viewH);
    const offset = relativeScroll * speed;
    layer.style.transform = `translate3d(0, ${offset}px, 0)`;
  });

  // Dune parallax layers
  const dune1 = document.querySelector('.dune-1');
  const dune2 = document.querySelector('.dune-2');
  if (dune1 && dune2) {
    const desertScene = document.getElementById('scene-desert');
    if (desertScene) {
      const rel = sy - (desertScene.offsetTop - window.innerHeight);
      dune1.style.transform = `translate3d(0, ${rel * 0.5}px, 0)`;
      dune2.style.transform = `translate3d(0, ${rel * 0.35}px, 0)`;
    }
  }
}

// --- SCROLL PROGRESS & CHAPTER TRACKING ---
function updateProgress(sy) {
  const docH = document.body.scrollHeight - window.innerHeight;
  const pct = docH > 0 ? Math.min(sy / docH, 1) * 100 : 0;
  if (progressFill) progressFill.style.width = pct + '%';

  // Update active chapter
  let activeChapter = chapters[0];
  chapters.forEach(ch => {
    const el = document.getElementById(ch.id);
    if (!el) return;
    if (el.getBoundingClientRect().top <= window.innerHeight * 0.5) {
      activeChapter = ch;
    }
  });
  if (navChapterLabel) navChapterLabel.textContent = activeChapter.label;
  if (scrollProgressText) scrollProgressText.textContent = activeChapter.text;
}

// --- NAV SCROLL STATE ---
function updateNav(sy) {
  if (!nav) return;
  if (sy > 80) {
    nav.classList.add('scrolled');
  } else {
    nav.classList.remove('scrolled');
  }
}

// --- REVEAL ON SCROLL ---
const revealEls = document.querySelectorAll('.reveal-up, .reveal-side');
const partCards = document.querySelectorAll('.part-card');
const assemblyStages = document.querySelectorAll('.assembly-stage');
const megaStats = document.querySelectorAll('.mega-stat');
const truckImg = document.getElementById('truck-reveal-img');
const truckCallouts = document.querySelectorAll('.truck-spec-callout');

function checkReveals() {
  const vH = window.innerHeight;

  // Generic reveal elements
  revealEls.forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < vH * 0.88) {
      el.classList.add('visible');
    }
  });

  // Part cards staggered
  partCards.forEach((card, idx) => {
    const rect = card.getBoundingClientRect();
    if (rect.top < vH * 0.9) {
      setTimeout(() => card.classList.add('visible'), idx * 80);
    }
  });

  // Assembly stages staggered
  assemblyStages.forEach((stage, idx) => {
    const rect = stage.getBoundingClientRect();
    if (rect.top < vH * 0.85) {
      setTimeout(() => stage.classList.add('visible'), idx * 150);
    }
  });

  // Mega stats
  megaStats.forEach((stat, idx) => {
    const rect = stat.getBoundingClientRect();
    if (rect.top < vH * 0.9 && !stat.classList.contains('visible')) {
      const delay = parseInt(stat.getAttribute('data-delay') || 0);
      setTimeout(() => {
        stat.classList.add('visible');
        animateCounter(stat.querySelector('.mega-num'));
      }, delay);
    }
  });

  // Truck reveal
  if (truckImg) {
    const rect = truckImg.getBoundingClientRect();
    if (rect.top < vH * 0.9) {
      truckImg.classList.add('visible');
      setTimeout(() => {
        truckCallouts.forEach((c, i) => {
          setTimeout(() => c.classList.add('visible'), i * 200);
        });
      }, 400);
    }
  }
}

// --- COUNTER ANIMATION ---
function animateCounter(el) {
  if (!el) return;
  const target = parseInt(el.getAttribute('data-count'));
  const duration = 1800;
  const start = Date.now();

  function update() {
    const elapsed = Date.now() - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(eased * target);
    el.textContent = current.toLocaleString();
    if (progress < 1) requestAnimationFrame(update);
  }
  update();
}

// --- ASSEMBLY PROGRESS TRACKER ---
const asmSteps = document.querySelectorAll('.asm-prog-step');

function updateAssemblyProgress() {
  const assemblyScene = document.getElementById('scene-assembly');
  if (!assemblyScene) return;

  const rect = assemblyScene.getBoundingClientRect();
  const vH = window.innerHeight;

  // How far through the assembly scene we are
  const sceneH = assemblyScene.offsetHeight;
  const scrolled = -rect.top;
  const progress = Math.max(0, Math.min(scrolled / (sceneH - vH), 1));

  const activeStep = Math.min(Math.floor(progress * 5) + 1, 5);
  asmSteps.forEach((step, idx) => {
    const stepNum = parseInt(step.getAttribute('data-step'));
    if (stepNum <= activeStep) {
      step.classList.add('active');
    } else {
      step.classList.remove('active');
    }
  });
}

// --- DESERT HUD ANIMATION ---
const hudSpeed = document.getElementById('hud-speed');
const hudTemp = document.getElementById('hud-temp');
let desertAnimStarted = false;

function updateDesertHUD() {
  const desertScene = document.getElementById('scene-desert');
  if (!desertScene) return;

  const rect = desertScene.getBoundingClientRect();
  const vH = window.innerHeight;

  if (rect.top < vH * 0.6 && !desertAnimStarted) {
    desertAnimStarted = true;
    animateHUDValue(hudSpeed, 0, 112, 'KM/H', 2000);
    animateHUDValue(hudTemp, 22, 85, '°C', 3000);
  }
}

function animateHUDValue(el, from, to, unit, duration) {
  if (!el) return;
  const start = Date.now();
  function update() {
    const elapsed = Date.now() - start;
    const p = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - p, 2);
    el.textContent = Math.round(from + eased * (to - from)) + ' ' + unit;
    if (p < 1) requestAnimationFrame(update);
  }
  update();
}

// --- DESERT TRUCK PARALLAX ---
const desertTruck = document.getElementById('desert-truck');

function updateDesertTruck(sy) {
  const desertScene = document.getElementById('scene-desert');
  if (!desertScene || !desertTruck) return;

  const rect = desertScene.getBoundingClientRect();
  const vH = window.innerHeight;

  if (rect.top < vH && rect.bottom > 0) {
    // Move the truck slightly as we scroll through the desert scene
    const relScroll = -rect.top / (desertScene.offsetHeight - vH);
    const clampedRel = Math.max(0, Math.min(relScroll, 1));
    const moveX = clampedRel * 60; // truck moves right as you scroll
    desertTruck.style.transform = `translateX(${moveX}px) scale(${0.95 + clampedRel * 0.08})`;
  }
}

// --- MAIN SCROLL HANDLER ---
function onScroll() {
  scrollY = window.scrollY;

  if (!ticking) {
    requestAnimationFrame(() => {
      updateParallax(scrollY);
      updateProgress(scrollY);
      updateNav(scrollY);
      checkReveals();
      updateAssemblyProgress();
      updateDesertHUD();
      updateDesertTruck(scrollY);
      ticking = false;
    });
    ticking = true;
  }
}

window.addEventListener('scroll', onScroll, { passive: true });

// --- INITIAL CALL on load ---
window.addEventListener('load', () => {
  onScroll();
  checkReveals();
});

// Trigger on first paint
checkReveals();

// --- HERO ENTRANCE ANIMATION ---
const heroTitle = document.querySelector('.hero-title');
const heroSub = document.querySelector('.hero-sub');
const scrollInd = document.querySelector('.scroll-indicator');
const heroLabel = document.querySelector('.hero-content .pre-label');

// Stagger in hero elements
const heroEls = [heroLabel, heroTitle, heroSub, scrollInd];
heroEls.forEach((el, i) => {
  if (!el) return;
  el.style.opacity = '0';
  el.style.transform = 'translateY(50px)';
  setTimeout(() => {
    el.style.transition = 'all 1.2s cubic-bezier(0.16, 1, 0.3, 1)';
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
  }, 200 + i * 180);
});

// Floating stats entrance
const floatStats = document.querySelectorAll('.floating-stat');
floatStats.forEach((el, i) => {
  el.style.opacity = '0';
  setTimeout(() => {
    el.style.transition = 'all 1.5s cubic-bezier(0.16, 1, 0.3, 1)';
    el.style.opacity = '1';
  }, 1200 + i * 200);
});

/* ============================================================
   THREE.JS SCENE INTEGRATION
   ============================================================ */
const sceneManager = new SceneManager('three-canvas');

// Model loading progress listener
window.addEventListener('model-loading', (e) => {
  const progress = Math.round(e.detail.progress * 100);
  const loadingBar = document.getElementById('loading-bar-fill');
  if (loadingBar) loadingBar.style.width = progress + '%';
  const loadingText = document.getElementById('loading-percentage');
  if (loadingText) loadingText.textContent = progress + '%';
});

sceneManager.loadTruck('/truck.glb').then(() => {
  const loader = document.getElementById('loading-screen');
  if (loader) {
    loader.classList.add('fade-out');
    setTimeout(() => loader.remove(), 800);
  }
  // Start render loop
  requestAnimationFrame(tick);
}).catch(err => {
  console.error("Error loading truck:", err);
  const loadingText = document.getElementById('loading-text');
  if (loadingText) {
    loadingText.textContent = "ERROR CHARGING 3D ENVIRONMENT.";
    loadingText.style.color = "#ff3300";
  }
});

function getSectionProgress(sectionId) {
  const el = document.getElementById(sectionId);
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const h = el.offsetHeight;
  const vH = window.innerHeight;
  const p = (-rect.top) / (h - vH);
  return Math.max(0, Math.min(1, p));
}

function getScenePhase() {
  const sy = window.scrollY;
  const s1 = document.getElementById('scene-hero');
  const s2 = document.getElementById('scene-parts');
  const s3 = document.getElementById('scene-assembly');
  const s4 = document.getElementById('scene-reveal');
  const s5 = document.getElementById('scene-desert');
  const s6 = document.getElementById('scene-stats');
  const s7 = document.getElementById('scene-cta');
  if (!s1 || !s2 || !s3 || !s4 || !s5 || !s6 || !s7) return 0;

  const b1 = s1.offsetTop + s1.offsetHeight;
  const b2 = s2.offsetTop + s2.offsetHeight;
  const b3 = s3.offsetTop + s3.offsetHeight;
  const b4 = s4.offsetTop + s4.offsetHeight;
  const b5 = s5.offsetTop + s5.offsetHeight;
  const b6 = s6.offsetTop + s6.offsetHeight;

  if (sy < b1) return 0;
  if (sy < b2) return 1;
  if (sy < b3) return 2;
  if (sy < b4) return 3;
  if (sy < b5) return 4;
  if (sy < b6) return 5;
  return 6;
}

let lastTime = 0;
function tick(time) {
  requestAnimationFrame(tick);
  const dt = (time - lastTime) / 1000 || 0;
  lastTime = time;

  const phase = getScenePhase();
  const activeId = chapters[phase] ? chapters[phase].id : 'scene-hero';
  const progress = getSectionProgress(activeId);

  sceneManager.update(phase, progress, time / 1000, dt);
  sceneManager.render(time / 1000, phase === 4 ? 3.0 : 1.0);
}
