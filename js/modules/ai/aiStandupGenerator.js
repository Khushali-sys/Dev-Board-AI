/* ============================================================
   DEVBOARD - AI STANDUP GENERATOR
   ============================================================ */

'use strict';

const AIStandupGenerator = (() => {
  const SYSTEM_PROMPT = `You are a senior software engineer writing a daily standup update.`;

  class AIStandupGeneratorClass {
    constructor({ tasksModule, pomodoroModule }) {
      this.tasks = tasksModule;
      this.pomodoro = pomodoroModule;
      this.lastReport = '';
      this.render();
      this.bindEvents();
    }

    render() {
      document.getElementById('ai-standup-modal')?.remove();
      this.modal = document.createElement('div');
      this.modal.id = 'ai-standup-modal';
      this.modal.className = 'ai-modal-overlay ai-modal--hidden';
      this.modal.innerHTML = `
        <div class="ai-modal ai-modal--wide" role="dialog" aria-modal="true">
          <div class="ai-modal__header">
            <div class="ai-modal__title">Daily Standup Report</div>
            <button class="ai-modal__close" id="standupClose">X</button>
          </div>
          <div class="ai-modal__body">
            <div class="standup-meta-bar">
              <div class="standup-date">${formatDate(new Date())}</div>
              <div class="standup-actions">
                <button class="standup-action-btn" id="standupRegenerate">Regenerate</button>
                <button class="standup-action-btn" id="standupCopy">Copy</button>
                <button class="standup-action-btn standup-action-btn--download" id="standupDownload">.md</button>
              </div>
            </div>
            <div class="standup-output" id="standupOutput"></div>
            <div class="standup-slack-preview" id="standupSlackSection">
              <div class="standup-slack-header">
                <span>Slack-ready version</span>
                <button class="standup-action-btn" id="standupCopySlack">Copy Slack Format</button>
              </div>
              <pre class="standup-slack-body" id="standupSlackBody"></pre>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(this.modal);
    }

    bindEvents() {
      this.modal.querySelector('#standupClose').addEventListener('click', () => this.close());
      this.modal.querySelector('#standupRegenerate').addEventListener('click', () => this.generateAndRender());
      this.modal.querySelector('#standupCopy').addEventListener('click', () => this.copyMarkdown());
      this.modal.querySelector('#standupCopySlack').addEventListener('click', () => this.copySlack());
      this.modal.querySelector('#standupDownload').addEventListener('click', () => this.download());
      this.modal.addEventListener('click', event => {
        if (event.target === this.modal) this.close();
      });
    }

    open() {
      this.modal.classList.remove('ai-modal--hidden');
      this.generateAndRender();
    }

    close() {
      this.modal.classList.add('ai-modal--hidden');
    }

    buildContext() {
      const allTasks = this.tasks.getAll();
      const pomodoro = this.pomodoro.getState();
      const today = new Date().toDateString();
      const focusHistory = pomodoro.history.filter(item => new Date(item.endedAt).toDateString() === today);

      return {
        completedToday: allTasks.filter(task => task.done).map(task => ({ title: task.text, priority: task.priority })),
        pending: allTasks.filter(task => !task.done).map(task => ({ title: task.text, priority: task.priority })),
        pomodoroSessions: focusHistory.length,
        focusMinutes: focusHistory.reduce((sum, item) => sum + (item.duration || 0), 0),
        completionRate: allTasks.length ? Math.round((allTasks.filter(task => task.done).length / allTasks.length) * 100) : 0,
      };
    }

    async generate() {
      return AICore.callAI(SYSTEM_PROMPT, JSON.stringify(this.buildContext()));
    }

    async generateAndRender() {
      this.lastReport = await this.generate();
      const html = sanitize(this.lastReport)
        .replace(/^## (.+)$/gm, '<h3 class="standup-section-head">$1</h3>')
        .replace(/^- (.+)$/gm, '<li>$1</li>')
        .replace(/(<li>[\s\S]*?)(?=<h3|$)/g, '<ul>$1</ul>')
        .replace(/\n/g, '<br>');
      this.modal.querySelector('#standupOutput').innerHTML = `<div class="standup-report">${html}</div>`;
      this.modal.querySelector('#standupSlackBody').textContent = this.lastReport.replace(/^## (.+)$/gm, '*$1*').replace(/^- /gm, '• ');
      this.modal.querySelector('#standupSlackSection').style.display = 'block';
    }

    async copyMarkdown() {
      if (!this.lastReport) return;
      await navigator.clipboard.writeText(this.lastReport);
      Toast.success('Standup copied');
    }

    async copySlack() {
      const text = this.modal.querySelector('#standupSlackBody').textContent;
      await navigator.clipboard.writeText(text);
      Toast.success('Slack format copied');
    }

    download() {
      if (!this.lastReport) return;
      const blob = new Blob([this.lastReport], { type: 'text/markdown' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `standup-${new Date().toISOString().split('T')[0]}.md`;
      link.click();
      URL.revokeObjectURL(url);
    }
  }

  return AIStandupGeneratorClass;
})();
