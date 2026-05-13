/* ============================================================
   DEVBOARD - AI CORE
   Shared helpers for demo AI features and optional live API use.
   ============================================================ */

'use strict';

const AICore = (() => {
  function isConfigured() {
    return Boolean(CONFIG.AI_API_KEY && CONFIG.AI_API_KEY !== 'YOUR_AI_API_KEY');
  }

  async function callAI(systemPrompt, userMessage) {
    if (!isConfigured()) {
      return getDemoResponse(systemPrompt, userMessage);
    }

    return callDemoCompatibleAPI(systemPrompt, userMessage);
  }

  async function callDemoCompatibleAPI(systemPrompt, userMessage) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${CONFIG.AI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.4,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err?.error?.message || `AI request failed (${response.status})`);
    }

    const data = await response.json();
    return data?.choices?.[0]?.message?.content || '';
  }

  function extractJSON(raw) {
    const cleaned = String(raw || '').replace(/```json|```/g, '').trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (match) return JSON.parse(match[0]);
      throw new Error('Could not parse AI response as JSON.');
    }
  }

  function getDemoResponse(systemPrompt, userMessage) {
    const sys = String(systemPrompt || '').toLowerCase();
    const msg = String(userMessage || '');
    const lower = msg.toLowerCase();

    if (sys.includes('command parser')) return JSON.stringify(buildCommand(lower));
    if (sys.includes('break a development task')) return JSON.stringify(buildBreakdown(msg));
    if (sys.includes('daily standup')) return buildStandup(msg);
    if (sys.includes('productivity coach') && sys.includes('plan their next workday')) return buildTomorrowPlan(msg);
    if (sys.includes('productivity coach')) return buildCoachInsight(msg);
    if (sys.includes('mindful productivity assistant')) return buildFocusNudge(msg);

    return 'Demo mode is active. Add an AI API key in js/config.js for live responses.';
  }

  function buildCommand(lower) {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    if (lower.includes('standup')) return { action: 'generate_standup' };
    if (lower.includes('focus mode') && (lower.includes('disable') || lower.includes('off'))) return { action: 'disable_focus_mode' };
    if (lower.includes('focus mode') || lower.includes('enable focus')) return { action: 'enable_focus_mode' };
    if (lower.includes('pomodoro') || lower.includes('focus session')) {
      const match = lower.match(/(\d+)\s*(minute|min)/);
      return { action: 'start_pomodoro', duration_minutes: match ? Number(match[1]) : 25 };
    }
    if (lower.includes('productivity') || lower.includes('summary')) return { action: 'summarize_productivity' };
    if (lower.includes('plan') && lower.includes('tomorrow')) return { action: 'plan_tomorrow' };
    if (lower.includes('hide news')) return { action: 'toggle_widget', widget: 'news', visible: false };
    if (lower.includes('show news')) return { action: 'toggle_widget', widget: 'news', visible: true };
    if (lower.includes('hide weather')) return { action: 'toggle_widget', widget: 'weather', visible: false };
    if (lower.includes('show weather')) return { action: 'toggle_widget', widget: 'weather', visible: true };

    if (lower.includes('task') || lower.includes('add ')) {
      const titleMatch = lower.match(/(?:add|create)\s+(?:a\s+)?(?:high priority|medium priority|low priority|urgent|critical)?\s*task[:\s-]*(.+)/);
      const title = titleMatch?.[1]?.trim() || 'Demo AI task';
      let priority = 'medium';
      if (lower.includes('urgent') || lower.includes('critical') || lower.includes('high priority')) priority = 'high';
      if (lower.includes('low priority')) priority = 'low';

      return {
        action: 'add_task',
        title: title.replace(/\bdue tomorrow\b/, '').replace(/\bdue today\b/, '').trim(),
        priority,
        deadline: lower.includes('tomorrow') ? tomorrow : (lower.includes('today') ? today : null),
        category: 'AI',
        notes: 'Created from the AI command center.',
      };
    }

    return {
      action: 'unknown',
      message: 'Try a task, pomodoro, focus mode, standup, or productivity command.',
    };
  }

  function buildBreakdown(message) {
    const task = message.match(/task:\s*"([^"]+)"/i)?.[1] || message.trim() || 'Build feature';
    const base = [
      ['Clarify requirements', 'Write down scope, acceptance criteria, and edge cases.', 'high', 30, []],
      ['Review current codebase', 'Identify the files, flows, and dependencies affected by the task.', 'high', 40, [1]],
      ['Implement core changes', 'Build the main functionality in the smallest workable slice.', 'high', 120, [2]],
      ['Handle errors and states', 'Cover loading, empty, invalid, and failure states.', 'medium', 45, [3]],
      ['Test the feature', 'Exercise the happy path and the riskiest regressions.', 'high', 60, [3, 4]],
      ['Polish and document', 'Clean up naming, UX details, and note any follow-up work.', 'medium', 30, [5]],
    ];

    return {
      mainTask: task,
      category: 'Development',
      estimatedTotalHours: 5.5,
      subtasks: base.map((item, index) => ({
        id: index + 1,
        title: `${item[0]} for ${task}`,
        description: item[1],
        priority: item[2],
        estimatedMinutes: item[3],
        dependsOn: item[4],
      })),
    };
  }

  function buildCoachInsight(message) {
    const data = safeJSON(message);
    const completed = data?.tasks?.completed || 0;
    const pending = data?.tasks?.pending || 0;
    const sessions = data?.pomodoro?.todaySessions || 0;

    return `**Key pattern:** You completed ${completed} tasks and logged ${sessions} focus sessions today.\n\n**Risk:** ${pending > completed ? 'Your carry-over is growing faster than your completions.' : 'You may be switching context too often if you keep adding new work.'}\n\n1. Protect one 45-minute block for your highest-priority task before checking news or notes.\n2. Finish one in-progress task before creating another new one.\n\nYou have enough signal now to make tomorrow feel lighter.`;
  }

  function buildTomorrowPlan(message) {
    const data = safeJSON(message);
    const pending = data?.tasks?.pendingTitles || [];
    const top = pending.slice(0, 3).map(item => `- ${item.title || item}`).join('\n') || '- Clear one important task already on your board';

    return `- Morning: Deep work block on the hardest open task\n- Afternoon: Execution and review block\n- Evening: Light cleanup and planning\n\nTop priorities:\n${top}\n\nAvoid: starting too many parallel tasks before closing one.`;
  }

  function buildStandup(message) {
    const data = safeJSON(message);
    const completed = data?.completedToday || [];
    const pending = data?.pending || [];
    const sessions = data?.pomodoroSessions || 0;
    const focusMinutes = data?.focusMinutes || 0;
    const rate = data?.completionRate || 0;

    const completedLines = completed.length
      ? completed.map(item => `- ${item.title}`).join('\n')
      : '- No completed tasks logged yet';
    const pendingLines = pending.length
      ? pending.slice(0, 4).map(item => `- ${item.title}`).join('\n')
      : '- No active tasks currently on the board';

    return `## Completed
${completedLines}

## In Progress / Pending
${pendingLines}

## Blockers
- None identified

## Productivity Metrics
- Pomodoro sessions: ${sessions} | Focus time: ${Math.floor(focusMinutes / 60)}h ${focusMinutes % 60}m | Task completion rate: ${rate}%

## Tomorrow's Focus
- Close the highest-priority open item
- Protect one uninterrupted focus block
- Reduce carry-over before adding new work`;
  }

  function buildFocusNudge(message) {
    return `You look a little scattered right now based on recent activity. Try Focus Mode for one short work block and see if it helps you close the next task.`;
  }

  function safeJSON(text) {
    try {
      return JSON.parse(text);
    } catch {
      return {};
    }
  }

  return { callAI, extractJSON, isConfigured };
})();

window.AICore = AICore;
