/**
 * TraumaPlan — Pantalla de Entrada Animada (Splash Intro)
 * Muestra siluetas vectoriales de huesos e instrumental traumatológico
 * convergiendo hacia el emblema quirúrgico de TraumaPlan antes de abrir la app.
 */

import { TRAUMA_LOGO_SVG, TRAUMA_LOGO_HD_URL } from './measurementStyle.js';

const SPLASH_STYLES = `
  #tp-splash-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: radial-gradient(circle at 50% 48%, #102036 0%, #070b12 68%, #030508 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    transition: opacity 0.65s ease, visibility 0.65s ease;
    user-select: none;
  }

  #tp-splash-overlay.tp-fade-out {
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
  }

  .tp-splash-grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(56, 189, 248, 0.05) 1px, transparent 1px),
      linear-gradient(90deg, rgba(56, 189, 248, 0.05) 1px, transparent 1px);
    background-size: 42px 42px;
    mask-image: radial-gradient(circle at center, black 35%, transparent 85%);
    animation: tpGridPulse 3.6s ease-in-out infinite;
  }

  .tp-splash-stage {
    position: relative;
    width: min(760px, 94vw);
    height: min(460px, 82vh);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* Elementos flotantes (huesos e instrumental) */
  .tp-float-item {
    position: absolute;
    color: #38bdf8;
    opacity: 0;
    filter: drop-shadow(0 0 12px rgba(14, 165, 233, 0.35));
    will-change: transform, opacity;
  }

  .tp-float-item.bone {
    color: #cbd5e1;
    filter: drop-shadow(0 0 10px rgba(226, 232, 240, 0.22));
  }

  .tp-float-item.instrument {
    color: #38bdf8;
  }

  .tp-float-item.accent {
    color: #f59e0b;
    filter: drop-shadow(0 0 12px rgba(245, 158, 11, 0.35));
  }

  /* Posiciones y trayectorias individuales */
  .tp-item-femur {
    width: 110px;
    top: 8%;
    left: 6%;
    animation: tpDriftFemur 2.8s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  .tp-item-plate {
    width: 120px;
    top: 10%;
    right: 7%;
    animation: tpDriftPlate 2.8s cubic-bezier(0.22, 1, 0.36, 1) 0.12s forwards;
  }

  .tp-item-screw {
    width: 96px;
    bottom: 14%;
    left: 9%;
    animation: tpDriftScrew 2.8s cubic-bezier(0.22, 1, 0.36, 1) 0.22s forwards;
  }

  .tp-item-pelvis {
    width: 125px;
    bottom: 10%;
    right: 8%;
    animation: tpDriftPelvis 2.8s cubic-bezier(0.22, 1, 0.36, 1) 0.16s forwards;
  }

  .tp-item-nail {
    width: 96px;
    top: 42%;
    left: 2%;
    animation: tpDriftNail 2.8s cubic-bezier(0.22, 1, 0.36, 1) 0.28s forwards;
  }

  .tp-item-clamp {
    width: 104px;
    top: 40%;
    right: 2%;
    animation: tpDriftClamp 2.8s cubic-bezier(0.22, 1, 0.36, 1) 0.24s forwards;
  }

  .tp-item-humerus {
    width: 90px;
    top: 2%;
    left: 44%;
    animation: tpDriftHumerus 2.8s cubic-bezier(0.22, 1, 0.36, 1) 0.08s forwards;
  }

  /* Anillo quirúrgico de medición */
  .tp-reticle {
    position: absolute;
    width: 248px;
    height: 248px;
    border-radius: 50%;
    border: 1px dashed rgba(56, 189, 248, 0.35);
    opacity: 0;
    animation: tpReticleIn 2.4s ease 0.45s forwards;
  }

  .tp-reticle::after {
    content: "";
    position: absolute;
    inset: 18px;
    border-radius: 50%;
    border: 1px solid rgba(14, 165, 233, 0.22);
  }

  /* Bloque central del logotipo TraumaPlan */
  .tp-brand-reveal {
    position: relative;
    z-index: 5;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    opacity: 0;
    transform: scale(0.86) translateY(10px);
    animation: tpBrandIn 0.85s cubic-bezier(0.16, 1, 0.3, 1) 1.35s forwards;
  }

  .tp-logo-mark {
    width: 104px;
    height: 104px;
    border-radius: 24px;
    background: #06152a;
    border: 1.5px solid rgba(245, 158, 11, 0.55);
    padding: 0;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 44px rgba(14, 165, 233, 0.36), 0 0 22px rgba(245, 158, 11, 0.24);
  }

  .tp-logo-mark svg,
  .tp-logo-mark img {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: cover;
  }

  .tp-logo-title {
    font-size: clamp(32px, 6vw, 48px);
    font-weight: 800;
    letter-spacing: -0.8px;
    color: #f8fafc;
    margin: 0;
  }

  .tp-logo-title span {
    color: #38bdf8;
  }

  .tp-logo-sub {
    font-size: 12.5px;
    letter-spacing: 2.2px;
    text-transform: uppercase;
    color: #94a3b8;
    margin: 0;
  }

  .tp-loader-bar {
    margin-top: 12px;
    width: 190px;
    height: 3px;
    border-radius: 999px;
    background: rgba(148, 163, 184, 0.18);
    overflow: hidden;
  }

  .tp-loader-fill {
    height: 100%;
    width: 0%;
    background: linear-gradient(90deg, #0ea5e9, #38bdf8, #f59e0b);
    animation: tpLoadProgress 1.7s ease 1.45s forwards;
  }

  .tp-skip-btn {
    position: absolute;
    bottom: 22px;
    right: 24px;
    background: rgba(17, 24, 36, 0.72);
    border: 1px solid rgba(148, 163, 184, 0.3);
    color: #cbd5e1;
    padding: 7px 14px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    z-index: 10;
    transition: background 0.15s ease, border-color 0.15s ease;
  }

  .tp-skip-btn:hover {
    background: rgba(33, 48, 71, 0.9);
    border-color: #38bdf8;
    color: #f8fafc;
  }

  /* Keyframes */
  @keyframes tpGridPulse {
    0%, 100% { opacity: 0.6; }
    50% { opacity: 1; }
  }

  @keyframes tpReticleIn {
    0% { opacity: 0; transform: scale(0.6) rotate(0deg); }
    40% { opacity: 0.9; transform: scale(1) rotate(45deg); }
    100% { opacity: 0.45; transform: scale(1.06) rotate(95deg); }
  }

  @keyframes tpBrandIn {
    0% { opacity: 0; transform: scale(0.86) translateY(10px); }
    100% { opacity: 1; transform: scale(1) translateY(0); }
  }

  @keyframes tpLoadProgress {
    0% { width: 0%; }
    100% { width: 100%; }
  }

  @keyframes tpDriftFemur {
    0% { opacity: 0; transform: translate(-45px, -30px) rotate(-24deg) scale(0.8); }
    35% { opacity: 0.9; transform: translate(18px, 12px) rotate(-8deg) scale(1); }
    100% { opacity: 0.25; transform: translate(60px, 32px) rotate(4deg) scale(0.92); }
  }

  @keyframes tpDriftPlate {
    0% { opacity: 0; transform: translate(50px, -25px) rotate(22deg) scale(0.8); }
    35% { opacity: 0.95; transform: translate(-18px, 14px) rotate(6deg) scale(1); }
    100% { opacity: 0.28; transform: translate(-55px, 34px) rotate(-4deg) scale(0.92); }
  }

  @keyframes tpDriftScrew {
    0% { opacity: 0; transform: translate(-45px, 35px) rotate(-32deg) scale(0.8); }
    35% { opacity: 0.95; transform: translate(22px, -12px) rotate(-10deg) scale(1); }
    100% { opacity: 0.26; transform: translate(58px, -28px) rotate(0deg) scale(0.92); }
  }

  @keyframes tpDriftPelvis {
    0% { opacity: 0; transform: translate(45px, 35px) rotate(18deg) scale(0.8); }
    35% { opacity: 0.9; transform: translate(-20px, -12px) rotate(4deg) scale(1); }
    100% { opacity: 0.24; transform: translate(-52px, -30px) rotate(-5deg) scale(0.92); }
  }

  @keyframes tpDriftNail {
    0% { opacity: 0; transform: translate(-55px, 0) rotate(-18deg) scale(0.82); }
    38% { opacity: 0.9; transform: translate(24px, -6px) rotate(0deg) scale(1); }
    100% { opacity: 0.22; transform: translate(65px, -10px) rotate(8deg) scale(0.9); }
  }

  @keyframes tpDriftClamp {
    0% { opacity: 0; transform: translate(55px, 0) rotate(20deg) scale(0.82); }
    38% { opacity: 0.95; transform: translate(-22px, 6px) rotate(-4deg) scale(1); }
    100% { opacity: 0.25; transform: translate(-60px, 10px) rotate(-12deg) scale(0.9); }
  }

  @keyframes tpDriftHumerus {
    0% { opacity: 0; transform: translateY(-45px) rotate(-10deg) scale(0.82); }
    38% { opacity: 0.85; transform: translateY(8px) rotate(4deg) scale(1); }
    100% { opacity: 0.2; transform: translateY(28px) rotate(10deg) scale(0.9); }
  }

  @media (max-width: 600px) {
    .tp-float-item {
      transform: scale(0.75);
    }
    .tp-item-nail,
    .tp-item-clamp {
      display: none;
    }
  }
`;

// Logo oficial de alta resolución con respaldo automático
const SPLASH_LOGO_HTML = TRAUMA_LOGO_HD_URL
  ? `<img src="${TRAUMA_LOGO_HD_URL}" alt="TraumaPlan" />`
  : TRAUMA_LOGO_SVG;

const SPLASH_HTML = `
  <div class="tp-splash-grid"></div>

  <div class="tp-splash-stage">
    <!-- 1. Fémur anatómico -->
    <div class="tp-float-item bone tp-item-femur" aria-hidden="true">
      <svg viewBox="0 0 110 110" fill="none">
        <circle cx="34" cy="24" r="11" stroke="currentColor" stroke-width="2.6"/>
        <path d="M43 30 L56 38 C64 34, 70 40, 66 50 L62 84 C68 88, 68 98, 59 99 C54 100, 51 95, 48 99 C39 98, 39 88, 45 84 L48 52 L34 35" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>
      </svg>
    </div>

    <!-- 2. Placa bloqueada (LCP) -->
    <div class="tp-float-item instrument tp-item-plate" aria-hidden="true">
      <svg viewBox="0 0 120 56" fill="none">
        <rect x="8" y="14" width="104" height="28" rx="14" stroke="currentColor" stroke-width="2.6" fill="rgba(56,189,248,0.08)"/>
        <circle cx="24" cy="28" r="4.5" stroke="currentColor" stroke-width="2"/>
        <circle cx="42" cy="28" r="4.5" stroke="currentColor" stroke-width="2"/>
        <circle cx="60" cy="28" r="4.5" stroke="currentColor" stroke-width="2"/>
        <circle cx="78" cy="28" r="4.5" stroke="currentColor" stroke-width="2"/>
        <circle cx="96" cy="28" r="4.5" stroke="currentColor" stroke-width="2"/>
      </svg>
    </div>

    <!-- 3. Tornillo cortical -->
    <div class="tp-float-item accent tp-item-screw" aria-hidden="true">
      <svg viewBox="0 0 110 48" fill="none">
        <path d="M12 12 L24 12 L28 18 L92 18 L100 24 L92 30 L28 30 L24 36 L12 36 Z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" fill="rgba(245,158,11,0.1)"/>
        <line x1="38" y1="15" x2="34" y2="33" stroke="currentColor" stroke-width="2"/>
        <line x1="48" y1="15" x2="44" y2="33" stroke="currentColor" stroke-width="2"/>
        <line x1="58" y1="15" x2="54" y2="33" stroke="currentColor" stroke-width="2"/>
        <line x1="68" y1="15" x2="64" y2="33" stroke="currentColor" stroke-width="2"/>
        <line x1="78" y1="15" x2="74" y2="33" stroke="currentColor" stroke-width="2"/>
        <line x1="88" y1="15" x2="84" y2="33" stroke="currentColor" stroke-width="2"/>
      </svg>
    </div>

    <!-- 4. Pelvis esquemática -->
    <div class="tp-float-item bone tp-item-pelvis" aria-hidden="true">
      <svg viewBox="0 0 120 90" fill="none">
        <path d="M16 32 C10 16, 32 10, 46 22 L60 28 L74 22 C88 10, 110 16, 104 32 C100 46, 92 54, 88 68 C82 78, 70 76, 66 64 L60 56 L54 64 C50 76, 38 78, 32 68 C28 54, 20 46, 16 32 Z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="44" cy="54" r="6" stroke="currentColor" stroke-width="1.8" opacity="0.7"/>
        <circle cx="76" cy="54" r="6" stroke="currentColor" stroke-width="1.8" opacity="0.7"/>
      </svg>
    </div>

    <!-- 5. Clavo endomedular bloqueado -->
    <div class="tp-float-item instrument tp-item-nail" aria-hidden="true">
      <svg viewBox="0 0 60 120" fill="none">
        <path d="M24 10 L36 10 L34 106 L30 114 L26 106 Z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" fill="rgba(56,189,248,0.08)"/>
        <line x1="12" y1="26" x2="48" y2="32" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="30" cy="88" r="2.6" fill="currentColor"/>
        <circle cx="30" cy="98" r="2.6" fill="currentColor"/>
      </svg>
    </div>

    <!-- 6. Pinza reductora de puntas (Clamp óseo) -->
    <div class="tp-float-item instrument tp-item-clamp" aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none">
        <path d="M36 14 C24 22, 24 38, 46 50 L74 82" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M64 14 C76 22, 76 38, 54 50 L26 82" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="50" cy="48" r="4" fill="#090d14" stroke="#f59e0b" stroke-width="2.2"/>
        <circle cx="22" cy="86" r="7" stroke="currentColor" stroke-width="2.2"/>
        <circle cx="78" cy="86" r="7" stroke="currentColor" stroke-width="2.2"/>
      </svg>
    </div>

    <!-- 7. Húmero / hueso largo superior -->
    <div class="tp-float-item bone tp-item-humerus" aria-hidden="true">
      <svg viewBox="0 0 100 60" fill="none">
        <path d="M16 22 C10 22, 10 38, 18 38 C22 38, 25 34, 30 34 L70 34 C75 34, 78 38, 82 38 C90 38, 90 22, 84 22 C79 22, 76 26, 70 26 L30 26 C24 26, 21 22, 16 22 Z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
      </svg>
    </div>

    <!-- Anillo de calibración -->
    <div class="tp-reticle" aria-hidden="true"></div>

    <!-- Logotipo central -->
    <div class="tp-brand-reveal">
      <div class="tp-logo-mark">${SPLASH_LOGO_HTML}</div>
      <h1 class="tp-logo-title">Trauma<span>Plan</span></h1>
      <p class="tp-logo-sub">Planificación Quirúrgica Traumatológica</p>
      <div class="tp-loader-bar">
        <div class="tp-loader-fill"></div>
      </div>
    </div>
  </div>

  <button type="button" id="tp-skip-splash" class="tp-skip-btn">Saltar intro →</button>
`;

export function playSplashIntro(onComplete = () => {}) {
  if (document.getElementById('tp-splash-overlay')) {
    onComplete();
    return;
  }

  if (!document.getElementById('tp-splash-styles')) {
    const styleEl = document.createElement('style');
    styleEl.id = 'tp-splash-styles';
    styleEl.textContent = SPLASH_STYLES;
    document.head.appendChild(styleEl);
  }

  const overlay = document.createElement('div');
  overlay.id = 'tp-splash-overlay';
  overlay.innerHTML = SPLASH_HTML;
  document.body.appendChild(overlay);

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(autoTimer);
    overlay.classList.add('tp-fade-out');
    setTimeout(() => {
      overlay.remove();
      onComplete();
    }, 650);
  };

  const skipBtn = overlay.querySelector('#tp-skip-splash');
  if (skipBtn) {
    skipBtn.addEventListener('click', finish);
  }

  const autoTimer = setTimeout(finish, 3400);
}
