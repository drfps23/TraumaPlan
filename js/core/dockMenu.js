/**
 * TraumaPlan — Controlador del Carrusel Izquierdo y Menú Flotante (DockMenuManager)
 * Mantiene la radiografía a pantalla completa desplegando las opciones
 * justo al lado de la barra izquierda sin desplazar ni achicar el lienzo.
 */

const TAB_TITLES = {
  calibration: 'Calibración (mm)',
  measurements: 'Mediciones Anatómicas',
  surgery: 'Planificación Quirúrgica',
  image: 'Imagen Radiográfica',
  results: 'Análisis y Resultados'
};

export class DockMenuManager {
  constructor(options = {}) {
    this.rail = document.getElementById(options.railId || 'dock-rail');
    this.drawer = document.getElementById(options.drawerId || 'dock-drawer');
    this.drawerTitle = document.getElementById(options.titleId || 'dock-drawer-title');
    this.closeBtn = document.getElementById(options.closeBtnId || 'dock-drawer-close');
    this.resultsBadge = document.getElementById(options.resultsBadgeId || 'dock-results-badge');
    this.calibDot = document.getElementById(options.calibDotId || 'dock-calib-dot');

    this.activeTab = null;
    this.onTabChange = options.onTabChange || (() => {});

    this.tabButtons = this.rail ? Array.from(this.rail.querySelectorAll('[data-dock-tab]')) : [];
    this.panes = this.drawer ? Array.from(this.drawer.querySelectorAll('[data-dock-pane]')) : [];

    this._bindEvents();
  }

  _bindEvents() {
    this.tabButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tabId = btn.dataset.dockTab;
        this.toggle(tabId);
      });
    });

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.close();
      });
    }

    // Cerrar el menú flotante si el usuario toca directamente el lienzo
    document.addEventListener('pointerdown', (e) => {
      if (!this.isOpen()) return;
      const clickedRail = this.rail && this.rail.contains(e.target);
      const clickedDrawer = this.drawer && this.drawer.contains(e.target);
      const clickedCtxMenu = e.target.closest && e.target.closest('.tp-ctx-menu');
      const clickedModal = e.target.closest && e.target.closest('.modal-overlay');

      if (!clickedRail && !clickedDrawer && !clickedCtxMenu && !clickedModal) {
        this.close();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });
  }

  isOpen() {
    return Boolean(this.activeTab && this.drawer && !this.drawer.classList.contains('hidden'));
  }

  open(tabId) {
    if (!tabId || !this.drawer) return;
    this.activeTab = tabId;

    this.tabButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.dockTab === tabId);
    });

    this.panes.forEach((pane) => {
      pane.classList.toggle('hidden', pane.dataset.dockPane !== tabId);
    });

    if (this.drawerTitle) {
      this.drawerTitle.textContent = TAB_TITLES[tabId] || 'Opciones';
    }

    this.drawer.classList.remove('hidden');
    this.onTabChange(tabId);
  }

  close() {
    if (!this.drawer) return;
    this.activeTab = null;

    this.tabButtons.forEach((btn) => btn.classList.remove('active'));
    this.drawer.classList.add('hidden');
    this.onTabChange(null);
  }

  toggle(tabId) {
    if (this.activeTab === tabId && this.isOpen()) {
      this.close();
    } else {
      this.open(tabId);
    }
  }

  /**
   * Actualiza el contador numérico sobre el botón de Resultados en el carrusel.
   */
  setResultsCount(count) {
    if (!this.resultsBadge) return;
    if (count > 0) {
      this.resultsBadge.textContent = count > 99 ? '99+' : String(count);
      this.resultsBadge.classList.remove('hidden');
    } else {
      this.resultsBadge.textContent = '0';
      this.resultsBadge.classList.add('hidden');
    }
  }

  /**
   * Marca visualmente en el carrusel si la radiografía ya está calibrada en mm.
   */
  setCalibrationState(isCalibrated) {
    if (!this.calibDot) return;
    this.calibDot.classList.toggle('calibrated', Boolean(isCalibrated));
  }
}
