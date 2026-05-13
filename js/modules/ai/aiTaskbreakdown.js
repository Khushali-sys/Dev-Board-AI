/* ============================================================
   DEVBOARD - AI TASK BREAKDOWN
   ============================================================ */

'use strict';

const AITaskBreakdown = (() => {
  const SYSTEM_PROMPT = `You are a senior software engineering lead. Break a development task into actionable subtasks.`;

  class AITaskBreakdownClass {
    constructor(tasksModule) {
      this.tasks = tasksModule;
      this.current = null;
      this.render();
      this.bindEvents();
    }

    render() {
      document.getElementById('ai-breakdown-modal')?.remove();
      this.modal = document.createElement('div');
      this.modal.id = 'ai-breakdown-modal';
      this.modal.className = 'ai-modal-overlay ai-modal--hidden';
      this.modal.innerHTML = `
        <div class="ai-modal" role="dialog" aria-modal="true">
          <div class="ai-modal__header">
            <div class="ai-modal__title">AI Task Breakdown</div>
            <button class="ai-modal__close" id="bdClose">X</button>
          </div>
          <div class="ai-modal__body">
            <p class="bd-label">Enter a task and AI will break it into subtasks.</p>
            <div class="bd-input-row">
              <input id="bdInput" class="bd-input" type="text" placeholder="Build JWT authentication system" />
              <button class="bd-generate-btn" id="bdGenerate">Generate</button>
            </div>
            <div class="bd-result ai-modal--hidden" id="bdResult">
              <div class="bd-result-header">
                <div>
                  <div class="bd-main-title" id="bdMainTitle"></div>
                  <div class="bd-meta">
                    <span class="bd-tag" id="bdCategory"></span>
                    <span class="bd-hours" id="bdHours"></span>
                  </div>
                </div>
                <button class="bd-add-all-btn" id="bdAddAll">Add All</button>
              </div>
              <div class="bd-subtasks" id="bdSubtasks"></div>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(this.modal);
      this.inputEl = this.modal.querySelector('#bdInput');
    }

    bindEvents() {
      this.modal.querySelector('#bdClose').addEventListener('click', () => this.close());
      this.modal.querySelector('#bdGenerate').addEventListener('click', () => this.generate());
      this.modal.querySelector('#bdAddAll').addEventListener('click', () => this.addAll());
      this.modal.addEventListener('click', event => {
        if (event.target === this.modal) this.close();
      });
      this.modal.querySelector('#bdSubtasks').addEventListener('click', event => {
        const button = event.target.closest('.bd-subtask-add');
        if (button) this.addSubtask(Number(button.dataset.id));
      });
    }

    open() {
      this.modal.classList.remove('ai-modal--hidden');
      setTimeout(() => this.inputEl.focus(), 100);
    }

    close() {
      this.modal.classList.add('ai-modal--hidden');
    }

    async generate() {
      const title = this.inputEl.value.trim();
      if (!title) return;

      try {
        const raw = await AICore.callAI(SYSTEM_PROMPT, `Task: "${title}"`);
        this.current = AICore.extractJSON(raw);
        this.renderResult();
      } catch (error) {
        Toast.error(`AI breakdown failed: ${error.message}`);
      }
    }

    renderResult() {
      if (!this.current) return;
      this.modal.querySelector('#bdMainTitle').textContent = this.current.mainTask;
      this.modal.querySelector('#bdCategory').textContent = this.current.category;
      this.modal.querySelector('#bdHours').textContent = `~${this.current.estimatedTotalHours}h total`;
      const container = this.modal.querySelector('#bdSubtasks');
      container.innerHTML = '';

      this.current.subtasks.forEach(subtask => {
        const item = document.createElement('div');
        item.className = 'bd-subtask';
        item.innerHTML = `
          <div class="bd-subtask__num">${subtask.id}</div>
          <div class="bd-subtask__body">
            <div class="bd-subtask__title">${sanitize(subtask.title)}</div>
            <div class="bd-subtask__desc">${sanitize(subtask.description)}</div>
            <div class="bd-subtask__meta">
              <span class="bd-priority">${sanitize(subtask.priority)}</span>
              <span class="bd-time">${subtask.estimatedMinutes}m</span>
            </div>
          </div>
          <button class="bd-subtask-add" data-id="${subtask.id}">+</button>
        `;
        container.appendChild(item);
      });

      this.modal.querySelector('#bdResult').classList.remove('ai-modal--hidden');
    }

    addSubtask(id) {
      const subtask = this.current?.subtasks.find(item => item.id === id);
      if (!subtask) return;
      const task = this.tasks.addTask({
        title: subtask.title,
        notes: subtask.description,
        priority: subtask.priority,
        category: this.current.category,
      });
      if (task) Toast.success(`Added: ${task.text}`);
    }

    addAll() {
      if (!this.current) return;
      this.current.subtasks.forEach(subtask => {
        this.tasks.addTask({
          title: subtask.title,
          notes: subtask.description,
          priority: subtask.priority,
          category: this.current.category,
        });
      });
      Toast.success(`${this.current.subtasks.length} AI tasks added`);
      this.close();
    }
  }

  return AITaskBreakdownClass;
})();
