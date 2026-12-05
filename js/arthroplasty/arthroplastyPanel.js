/**
 * TraumaPlan Pro — Panel Inyectable de Artroplastia (arthroplastyPanel.js)
 * Inserta dinámicamente la sección plegable Prótesis / Artroplastia Pro (Cadera,
 * Rodilla, Hombro) dentro del panel Cirugía y traduce cada prótesis a solicitud
 * de Set Completo para la casa comercial.
 */

import { HIP_SYSTEM_LIST } from './hipProsthesisCatalog.js';
import { KNEE_SHOULDER_LIST } from './kneeShoulderRenderer.js';
import { isArthroplastyProUnlocked } from './arthroplastyToolbar.js';

const JOINT_META = {
  hip: {
    label: 'Cadera',
    icon: '🦴',
    items: HIP_SYSTEM_LIST
  },
  knee: {
    label: 'Rodilla',
    icon: '🦵',
    items: KNEE_SHOULDER_LIST.filter((s) => s.joint === 'knee')
  },
  shoulder: {
    label: 'Hombro',
    icon: '💪',
    items: KNEE_SHOULDER_LIST.filter((s) => s.joint === 'shoulder')
  }
};

function mapRegionToJoint(regionId) {
  if (regionId === 'knee') return 'knee';
  if (regionId === 'shoulder') return 'shoulder';
  return 'hip';
}

/**
 * Monta el acordeón plegable de Prótesis (Artroplastia Pro) dentro de #surgical-tools-list
 * justo antes del botón de Solicitud a Casa Comercial, alineado con el resto de categorías.
 */
export function mountArthroplastyPanel(containerEl, callbacks = {}) {
  if (!containerEl) {
    return { refreshBadge() {}, setJointForRegion() {} };
  }

  const existing = containerEl.querySelector('#arthroplasty-pro-section');
  if (existing) existing.remove();

  const onAddProsthesis = callbacks.onAddProsthesis || (() => {});
  let activeJoint = 'hip';
  const totalCount =
    (JOINT_META.hip.items?.length || 0) +
    (JOINT_META.knee.items?.length || 0) +
    (JOINT_META.shoulder.items?.length || 0);

  const wrapper = document.createElement('details');
  wrapper.id = 'arthroplasty-pro-section';
  wrapper.className = 'tp-surg-cat';
  wrapper.style.borderColor = 'rgba(245, 158, 11, 0.36)';

  wrapper.innerHTML = `
    <summary>
      <span class="tp-surg-cat-left">
        <span>🦴</span>
        <span style="color:#fde68a;">Prótesis (Artroplastia)</span>
      </span>
      <span class="tp-surg-cat-right">
        <span id="tp-art-pro-badge" data-no-i18n="1" style="padding:1px 6px;border-radius:999px;font-size:9.5px;font-weight:800;letter-spacing:0.35px;background:rgba(245,158,11,0.18);border:1px solid rgba(245,158,11,0.55);color:#fcd34d;">
          PRO
        </span>
        <span class="tp-surg-cat-count" style="color:#fcd34d;background:rgba(245,158,11,0.14);border-color:rgba(245,158,11,0.35);">${totalCount}</span>
        <span class="tp-surg-cat-chev">▸</span>
      </span>
    </summary>
    <div class="tp-surg-cat-body">
      <div id="tp-art-joint-tabs" style="display:flex;gap:4px;background:#080d16;border:1px solid #24334a;border-radius:8px;padding:3px;">
        <button type="button" data-art-joint="hip" style="flex:1;padding:5px 4px;border:none;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">Cadera</button>
        <button type="button" data-art-joint="knee" style="flex:1;padding:5px 4px;border:none;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">Rodilla</button>
        <button type="button" data-art-joint="shoulder" style="flex:1;padding:5px 4px;border:none;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">Hombro</button>
      </div>
      <div id="tp-art-buttons" style="display:flex;flex-direction:column;gap:5px;"></div>
    </div>
  `;

  const anchor = containerEl.querySelector('#btn-surgery-order-list');
  if (anchor) {
    containerEl.insertBefore(wrapper, anchor);
  } else {
    containerEl.appendChild(wrapper);
  }

  const badgeEl = wrapper.querySelector('#tp-art-pro-badge');
  const tabsEl = wrapper.querySelector('#tp-art-joint-tabs');
  const listEl = wrapper.querySelector('#tp-art-buttons');

  const refreshBadge = () => {
    const unlocked = isArthroplastyProUnlocked();
    badgeEl.textContent = unlocked ? 'PRO ✓' : 'PRO 🔒';
    badgeEl.style.background = unlocked ? 'rgba(16,185,129,0.16)' : 'rgba(245,158,11,0.18)';
    badgeEl.style.borderColor = unlocked ? 'rgba(16,185,129,0.55)' : 'rgba(245,158,11,0.55)';
    badgeEl.style.color = unlocked ? '#6ee7b7' : '#fcd34d';
  };

  const renderJointButtons = () => {
    tabsEl.querySelectorAll('button[data-art-joint]').forEach((btn) => {
      const isAct = btn.dataset.artJoint === activeJoint;
      btn.style.background = isAct ? 'rgba(245,158,11,0.2)' : 'transparent';
      btn.style.color = isAct ? '#fde68a' : '#94a3b8';
    });

    const group = JOINT_META[activeJoint] || JOINT_META.hip;
    listEl.innerHTML = '';

    group.items.forEach((spec) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tool-btn';
      btn.dataset.addProsthesis = spec.id;
      btn.style.borderColor = 'rgba(245,158,11,0.32)';
      btn.innerHTML = `
        <span class="tool-icon">${group.icon}</span>
        <span class="tool-label" style="display:flex;flex-direction:column;min-width:0;line-height:1.25;">
          <span style="font-weight:700;font-size:12.5px;color:#f1f5f9;">${spec.name}</span>
          <span style="font-size:10.5px;color:#94a3b8;font-weight:400;">${spec.category}</span>
        </span>
        <span class="soon-tag" style="color:#fcd34d;border-color:rgba(245,158,11,0.45);">mm</span>
      `;
      btn.addEventListener('click', () => onAddProsthesis(spec.id));
      listEl.appendChild(btn);
    });
  };

  tabsEl.querySelectorAll('button[data-art-joint]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeJoint = btn.dataset.artJoint;
      renderJointButtons();
    });
  });

  refreshBadge();
  renderJointButtons();

  return {
    refreshBadge,
    setJointForRegion(regionId) {
      activeJoint = mapRegionToJoint(regionId);
      renderJointButtons();
    }
  };
}

/**
 * Traduce una prótesis colocada a una solicitud realista de Set Completo para Casa Comercial.
 */
export function mapProsthesisToCommercialSet(item) {
  if (!item || !item.type) return null;
  const side = item.flipped === -1 ? 'Izquierda' : 'Derecha';

  switch (item.type) {
    case 'hip_thompson':
      return {
        key: 'art_hip_thompson',
        setName: 'Set completo Hemiartroplastia Monopolar de Thompson — todas las cabezas y vástagos',
        system: 'Cementada (+ cemento óseo PMMA, restrictor e instrumental de raspado)',
        detail: `Referencia orientativa: cabeza ~Ø${item.headMm || 46} mm`
      };
    case 'hip_austin_moore':
      return {
        key: 'art_hip_austin',
        setName: 'Set completo Hemiartroplastia Monopolar Austin-Moore — todas las cabezas y tallas',
        system: 'No cementada fenestrada (con raspas e impactores)',
        detail: `Referencia orientativa: cabeza ~Ø${item.headMm || 48} mm`
      };
    case 'hip_bipolar':
      return {
        key: `art_hip_bipolar_${item.cementedVariant ? 'cem' : 'uncem'}`,
        setName: 'Set completo Hemiartroplastia Bipolar de Cadera — vástagos, cabezas internas y copas bipolares de todos los Ø',
        system: item.cementedVariant ? 'Vástago Cementado (+ PMMA)' : 'Vástago No Cementado (press-fit)',
        detail: `Referencia orientativa: copa ~Ø${item.headMm || 48} mm · vástago T${item.stemSize || 3}`
      };
    case 'hip_tha_uncemented':
      return {
        key: 'art_hip_tha_uncem',
        setName: 'Set completo Artroplastia Total de Cadera (ATC) No Cementada — cotilos press-fit, insertos, cabezas y vástagos todas las tallas',
        system: 'No cementada (fresas acetabulares, raspas femorales y tornillos ilíacos)',
        detail: `Ref. orientativa: cotilo ~Ø${item.cupMm || 52} mm · cabeza Ø${item.headMm || 32} mm · vástago T${item.stemSize || 4}`
      };
    case 'hip_tha_cemented':
      return {
        key: 'art_hip_tha_cem',
        setName: 'Set completo Artroplastia Total de Cadera (ATC) Cementada — cotilos PE, vástagos pulidos y cabezas todas las tallas',
        system: 'Cementada (incluir cemento óseo PMMA con antibiótico, restrictor y pistola)',
        detail: `Ref. orientativa: cotilo ~Ø${item.cupMm || 50} mm · cabeza Ø${item.headMm || 28} mm · vástago T${item.stemSize || 3}`
      };
    case 'hip_revision':
      return {
        key: 'art_hip_revision',
        setName: 'Set completo Revisión de Cadera — vástagos largos estriados (todos los Ø y longitudes) + cotilos multiorificio de revisión',
        system: 'Revisión femoral/acetabular (fresas cónicas, tornillos ilíacos y cables/cerclajes)',
        detail: `Ref. orientativa: cotilo ~Ø${item.cupMm || 58} mm · vástago ~Ø${item.stemSize || 16} × ${item.stemLengthMm || 220} mm`
      };
    case 'knee_tka':
      return {
        key: `art_knee_tka_${item.hasRevisionStem ? 'rev' : 'prim'}`,
        setName: item.hasRevisionStem
          ? 'Set completo Prótesis Total de Rodilla (PTR) de Revisión — componentes femorales, bandejas, vástagos y aumentos todas las tallas'
          : 'Set completo Prótesis Total de Rodilla (PTR) Primaria — fémur, tibia e insertos PE de todas las tallas y espesores',
        system: 'Instrumental completo de guías de corte (valgo 5°–7° / pendiente tibial) + cemento PMMA',
        detail: `Ref. orientativa (${side}): Talla ~${item.size || 4} · PE ~${item.polyMm || 10} mm`
      };
    case 'shoulder_hemi':
      return {
        key: 'art_shoulder_hemi',
        setName: 'Set completo Hemiartroplastia de Hombro — cabezas humerales y vástagos de todos los tamaños',
        system: 'Artroplastia humeral anatómica (con pruebas, raspas y suturas de tuberosidades)',
        detail: `Ref. orientativa (${side}): cabeza ~Ø${item.headMm || 46} mm · vástago ~Ø${item.stemSize || 10} mm`
      };
    case 'shoulder_tsa':
      return {
        key: 'art_shoulder_tsa',
        setName: 'Set completo Prótesis Total Anatómica de Hombro — vástagos, cabezas y componentes glenoideos de todos los tamaños',
        system: 'Total anatómica de hombro (+ cemento PMMA para glenoide e instrumental)',
        detail: `Ref. orientativa (${side}): cabeza ~Ø${item.headMm || 46} mm · vástago ~Ø${item.stemSize || 10} mm`
      };
    case 'shoulder_rsa':
      return {
        key: 'art_shoulder_rsa',
        setName: 'Set completo Prótesis Inversa de Hombro (RSA) — metaglenas, glenosferas, insertos y vástagos de todos los tamaños',
        system: 'Artroplastia reversa (con tornillos bloqueados/no bloqueados de metaglena)',
        detail: `Ref. orientativa (${side}): glenosfera ~Ø${item.headMm || 38} mm · ángulo ${item.neckShaftDeg || 145}°`
      };
    default:
      return null;
  }
}
