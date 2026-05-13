/* ============================================================
   DEVBOARD - AI PRODUCTIVITY COACH
   ============================================================ */

'use strict';

const AIProductivityCoach = (() => {
  const SUMMARY_PROMPT = `You are an expert productivity coach for software developers.`;
  const PLAN_PROMPT = `You are a productivity coach helping a developer plan their next workday.`;

  class AIProductivityCoachClass {
    constructor({ tasksModule, pomodoroModule }) {
      this.tasks = tasksModule;
      this.pomodoro = pomodoroModule;
      this.render();
      this.bindEvents();
    }

    render() {
      document.getElementById('ai-coach-modal')?.remove();
      this.modal = document.createElement('div');
      this.modal.id = 'ai-coach-modal';
      this.modal.className = 'ai-modal-overlay ai-modal--hidden';
      this.modal.innerHTML = `
        <div class="ai-modal ai-modal--wide" role="dialog" aria-modal="true">
          <div class="ai-modal__header">
            <div class="ai-modal__title">AI Productivity Coach</div>
            <button class="ai-modal__close" id="coachClose">X</button>
          </div>
          <div class="coach-tabs">
            <button class="coach-tab coach-tab--active" data-tab="insights">Insights</button>
            <button class="coach-tab" data-tab="plan">Tomorrow's Plan</button>
            <button class="coach-tab" data-tab="stats">Your Stats</button>
          </div>
          <div class="ai-modal__body">
            <div class="coach-panel" id="coachInsights">
              <div class="coach-refresh-row">
                <p class="coach-subtitle">Personalised coaching based on your board activity</p>
                <button class="coach-refresh-btn" id="coachRefresh">Refresh</button>
              </div>
              <div class="coach-content" id="coachInsightContent"></div>
            </div>
            <div class="coach-panel ai-modal--hidden" id="coachPlan">
              <div class="coach-refresh-row">
                <p class="coach-subtitle">Focused plan for your next workday</p>
                <button class="coach-refresh-btn" id="coachPlanRefresh">Generate Plan</button>
              </div>
              <div class="coach-content" id="coachPlanContent"></div>
            </div>
            <div class="coach-panel ai-modal--hidden" id="coachStats">
              <div class="coach-stats-grid" id="coachStatsGrid"></div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(this.modal);
    }

    bindEvents() {
      this.modal.querySelector('#coachClose').addEventListener('click', () => this.close());
      this.modal.addEventListener('click', event => {
        if (event.target === this.modal) this.close();
      });
      this.modal.querySelectorAll('.coach-tab').forEach(tab => {
        tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
      });
      this.modal.querySelector('#coachRefresh').addEventListener('click', () => this.loadInsights());
      this.modal.querySelector('#coachPlanRefresh').addEventListener('click', () => this.loadPlan());
    }

    open(tab = 'insights') {
      this.modal.classList.remove('ai-modal--hidden');
      this.switchTab(tab);
      this.loadInsights();
    }

    close() {
      this.modal.classList.add('ai-modal--hidden');
    }

    async getSummary() {
      return AICore.callAI(SUMMARY_PROMPT, JSON.stringify(this.buildContext()));
    }

    async planTomorrow() {
      return AICore.callAI(PLAN_PROMPT, JSON.stringify(this.buildContext()));
    }

    switchTab(name) {
      this.modal.querySelectorAll('.coach-tab').forEach(tab => {
        tab.classList.toggle('coach-tab--active', tab.dataset.tab === name);
      });
      this.modal.querySelectorAll('.coach-panel').forEach(panel => panel.classList.add('ai-modal--hidden'));
      const panel = this.modal.querySelector(`#coach${name.charAt(0).toUpperCase() + name.slice(1)}`);
      panel?.classList.remove('ai-modal--hidden');
      if (name === 'stats') this.renderStats();
    }

    async loadInsights() {
      const result = await this.getSummary();
      this.renderMarkdown('coachInsightContent', result);
    }

    async loadPlan() {
      const result = await this.planTomorrow();
      this.renderMarkdown('coachPlanContent', result);
    }

    buildContext() {
      const allTasks = this.tasks.getAll();
      const pomodoro = this.pomodoro.getState();
      return {
        tasks: {
          total: allTasks.length,
          completed: allTasks.filter(task => task.done).length,
          pending: allTasks.filter(task => !task.done).length,
          completedTitles: allTasks.filter(task => task.done).map(task => task.text).slice(0, 5),
          pendingTitles: allTasks.filter(task => !task.done).map(task => ({ title: task.text, priority: task.priority })).slice(0, 5),
        },
        pomodoro: {
          todaySessions: pomodoro.history.filter(item => new Date(item.endedAt).toDateString() === new Date().toDateString()).length,
          todayMinutes: pomodoro.history
            .filter(item => new Date(item.endedAt).toDateString() === new Date().toDateString())
            .reduce((sum, item) => sum + (item.duration || 0), 0),
        },
      };
    }

    renderStats() {
      const data = this.buildContext();
      const completionRate = data.tasks.total ? Math.round((data.tasks.completed / data.tasks.total) * 100) : 0;
      const cards = [
        { icon: 'Done', value: data.tasks.completed, label: 'Tasks Completed' },
        { icon: 'Open', value: data.tasks.pending, label: 'Tasks Pending' },
        { icon: 'Rate', value: `${completionRate}%`, label: 'Completion Rate' },
        { icon: 'Pomo', value: data.pomodoro.todaySessions, label: 'Pomodoros Today' },
        { icon: 'Min', value: data.pomodoro.todayMinutes, label: 'Focus Minutes' },
      ];
      this.modal.querySelector('#coachStatsGrid').innerHTML = cards.map(card => `
        <div class="coach-stat-card">
          <div class="coach-stat-icon">${card.icon}</div>
          <div class="coach-stat-value">${card.value}</div>
          <div class="coach-stat-label">${card.label}</div>
        </div>
      `).join('');
    }

    renderMarkdown(targetId, text) {
      const html = sanitize(String(text))
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
      this.modal.querySelector(`#${targetId}`).innerHTML = `<div class="coach-markdown">${html}</div>`;
    }
  }

  return AIProductivityCoachClass;
})();
