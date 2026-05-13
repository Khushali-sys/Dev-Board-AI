/* ============================================================
   DEVBOARD - AI FOCUS MODE
   ============================================================ */

'use strict';

const AIFocusMode = (() => {
  const DISTRACTION_WIDGETS = ['news', 'weather'];

  class AIFocusModeClass {
    constructor({ widgetToggle, pomodoroModule }) {
      this.widgetToggle = widgetToggle;
      this.pomodoro = pomodoroModule;
      this.isActive = false;
      this.render();
      this.bindEvents();
      this.restore();
    }

    render() {
      document.getElementById('ai-focus-indicator')?.remove();
      this.indicator = document.createElement('div');
      this.indicator.id = 'ai-focus-indicator';
      this.indicator.className = 'focus-indicator';
      this.indicator.innerHTML = `
        <span class="focus-indicator__dot"></span>
        <span class="focus-indicator__label">Focus Mode</span>
        <button class="focus-indicator__off" id="focusIndicatorOff">X</button>
      `;
      document.body.appendChild(this.indicator);
      this.updateIndicator();
    }

    bindEvents() {
      this.indicator.querySelector('#focusIndicatorOff').addEventListener('click', () => this.disable());
    }

    restore() {
      if (Store.get('focusModeEnabled', false)) this.enable(true);
    }

    enable(silent = false) {
      if (this.isActive) return;
      this.isActive = true;
      Store.set('focusModeEnabled', true);
      DISTRACTION_WIDGETS.forEach(id => this.widgetToggle.setWidget(id, false));
      document.documentElement.classList.add('focus-mode');
      this.updateIndicator();
      if (!this.pomodoro.getState().isRunning) this.pomodoro.startSession(25);
      if (!silent) Toast.info('Focus Mode enabled');
    }

    disable(silent = false) {
      if (!this.isActive) return;
      this.isActive = false;
      Store.set('focusModeEnabled', false);
      DISTRACTION_WIDGETS.forEach(id => this.widgetToggle.setWidget(id, true));
      document.documentElement.classList.remove('focus-mode');
      this.updateIndicator();
      if (!silent) Toast.info('Focus Mode disabled');
    }

    toggle() {
      this.isActive ? this.disable() : this.enable();
    }

    updateIndicator() {
      this.indicator.classList.toggle('focus-indicator--active', this.isActive);
    }
  }

  return AIFocusModeClass;
})();
