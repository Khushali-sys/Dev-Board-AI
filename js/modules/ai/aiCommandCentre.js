/* ============================================================
   DEVBOARD - AI COMMAND CENTRE
   ============================================================ */

'use strict';

const AICommandCenter = (() => {
  const SYSTEM_PROMPT = `You are DevBoard's AI command parser. Convert natural language developer commands into structured JSON.`;

  class AICommandCenterClass {
    constructor(services) {
      this.services = services;
      this.isOpen = false;
      this.render();
      this.bindEvents();
    }

    render() {
      document.getElementById('ai-command-center')?.remove();

      this.panel = document.createElement('div');
      this.panel.id = 'ai-command-center';
      this.panel.className = 'ai-panel';
      this.panel.innerHTML = `
        <div class="ai-panel__header">
          <div class="ai-panel__title">
            <span class="ai-panel__icon">AI</span>
            AI Command Center
            <span class="ai-panel__badge">${AICore.isConfigured() ? 'LIVE' : 'DEMO'}</span>
          </div>
          <kbd class="ai-panel__shortcut">Ctrl+Space</kbd>
          <button class="ai-panel__close" id="aiPanelClose" aria-label="Close">X</button>
        </div>
        <div class="ai-panel__history" id="aiPanelHistory" role="log" aria-live="polite"></div>
        <div class="ai-panel__chips">
          <button class="ai-chip" data-cmd="Add urgent task: Finish API integration due tomorrow">Task</button>
          <button class="ai-chip" data-cmd="Start a 25 minute pomodoro">Pomodoro</button>
          <button class="ai-chip" data-cmd="Summarize my productivity">Coach</button>
          <button class="ai-chip" data-cmd="Enable focus mode">Focus</button>
          <button class="ai-chip" data-cmd="Generate my standup report">Standup</button>
        </div>
        <div class="ai-panel__input-row">
          <input id="aiPanelInput" class="ai-panel__input" type="text" placeholder='Try: "Add urgent OAuth task due tomorrow"' />
          <button class="ai-panel__send" id="aiPanelSend" aria-label="Send">Go</button>
        </div>
      `;

      document.body.appendChild(this.panel);
      this.historyEl = this.panel.querySelector('#aiPanelHistory');
      this.inputEl = this.panel.querySelector('#aiPanelInput');
    }

    bindEvents() {
      this.panel.querySelector('#aiPanelClose').addEventListener('click', () => this.close());
      this.panel.querySelector('#aiPanelSend').addEventListener('click', () => this.processInput());
      this.inputEl.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
          event.preventDefault();
          this.processInput();
        }
        if (event.key === 'Escape') this.close();
      });

      this.panel.querySelectorAll('.ai-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          this.inputEl.value = chip.dataset.cmd;
          this.processInput();
        });
      });

      document.addEventListener('keydown', event => {
        if (event.ctrlKey && event.code === 'Space') {
          event.preventDefault();
          this.toggle();
        }
      });
    }

    open() {
      this.panel.classList.add('ai-panel--open');
      this.isOpen = true;
      setTimeout(() => this.inputEl.focus(), 100);
    }

    close() {
      this.panel.classList.remove('ai-panel--open');
      this.isOpen = false;
    }

    toggle() {
      this.isOpen ? this.close() : this.open();
    }

    async processInput() {
      const text = this.inputEl.value.trim();
      if (!text) return;

      this.inputEl.value = '';
      this.addMessage('user', text);
      const thinkingId = this.addThinking();

      try {
        const raw = await AICore.callAI(SYSTEM_PROMPT, text);
        const cmd = AICore.extractJSON(raw);
        this.removeMessage(thinkingId);
        await this.execute(cmd);
      } catch (error) {
        this.removeMessage(thinkingId);
        this.addMessage('ai', `Error: ${error.message}`);
      }
    }

    async execute(cmd) {
      switch (cmd.action) {
        case 'add_task': {
          const task = this.services.tasks.addTask(cmd);
          this.addMessage('ai', task ? `Task created: **${task.text}**` : 'I could not create that task.');
          if (task) Toast.success(`Task added: ${task.text}`);
          break;
        }
        case 'start_pomodoro':
          this.services.pomodoro.startSession(cmd.duration_minutes || 25);
          this.addMessage('ai', `Started a ${cmd.duration_minutes || 25}-minute Pomodoro.`);
          break;
        case 'toggle_widget':
          this.services.widgetToggle.setWidget(cmd.widget, cmd.visible);
          this.addMessage('ai', `${cmd.widget} is now ${cmd.visible ? 'visible' : 'hidden'}.`);
          break;
        case 'enable_focus_mode':
          this.services.focusMode.enable();
          this.addMessage('ai', 'Focus mode is on.');
          break;
        case 'disable_focus_mode':
          this.services.focusMode.disable();
          this.addMessage('ai', 'Focus mode is off.');
          break;
        case 'summarize_productivity':
          this.addMessage('ai', await this.services.productivityCoach.getSummary());
          break;
        case 'plan_tomorrow':
          this.addMessage('ai', await this.services.productivityCoach.planTomorrow());
          break;
        case 'generate_standup':
          this.addMessage('ai', await this.services.standupGenerator.generate());
          break;
        default:
          this.addMessage('ai', cmd.message || 'I did not understand that command.');
      }
    }

    addMessage(role, text) {
      const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const div = document.createElement('div');
      div.id = id;
      div.className = `ai-msg ai-msg--${role}`;
      div.innerHTML = `
        <span class="ai-msg__avatar">${role === 'user' ? 'You' : 'AI'}</span>
        <div class="ai-msg__body">${sanitize(String(text)).replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</div>
      `;
      this.historyEl.appendChild(div);
      this.historyEl.scrollTop = this.historyEl.scrollHeight;
      return id;
    }

    addThinking() {
      const id = `thinking-${Date.now()}`;
      const div = document.createElement('div');
      div.id = id;
      div.className = 'ai-msg ai-msg--ai ai-msg--thinking';
      div.innerHTML = `
        <span class="ai-msg__avatar">AI</span>
        <div class="ai-msg__body"><span class="ai-dot"></span><span class="ai-dot"></span><span class="ai-dot"></span></div>
      `;
      this.historyEl.appendChild(div);
      return id;
    }

    removeMessage(id) {
      document.getElementById(id)?.remove();
    }
  }

  return AICommandCenterClass;
})();
