// Wires the page together: holds the app state, listens to the controls and
// re-renders. Every change goes through render(), which replays the log.

const REPLAY_DELAY_MS = 650;

const state = {
  rules: copyRules(SAMPLE_RULES),
  requests: SAMPLE_REQUESTS.map((request) => ({ ...request })),
  decisions: {},                       // request ID -> 'approved' | 'rejected'
  shownCount: SAMPLE_REQUESTS.length,  // how many requests the agent has sent so far
  replayTimer: null,
  previousStatuses: null,              // last render's statuses, to flash changed rows
};

const els = {
  rulesForm: document.getElementById('rules-form'),
  categoryList: document.getElementById('category-list'),
  resetRules: document.getElementById('reset-rules'),
  meter: document.getElementById('meter'),
  counts: document.getElementById('counts'),
  log: document.getElementById('log'),
  progress: document.getElementById('progress'),
  stepButton: document.getElementById('step'),
  playButton: document.getElementById('play'),
  resetDemo: document.getElementById('reset-demo'),
  agentForm: document.getElementById('agent-form'),
};

function copyRules(rules) {
  return { ...rules, allowedCategories: [...rules.allowedCategories] };
}

// ---------- Rendering ----------

function render() {
  const visibleRequests = state.requests.slice(0, state.shownCount);
  const result = replayLog(visibleRequests, state.rules, state.decisions);

  renderMeter(els.meter, result.totals);
  renderCounts(els.counts, result.counts);
  renderLog(els.log, result.entries, findChangedRows(result.entries));

  els.progress.textContent = `Agent has sent ${state.shownCount} of ${state.requests.length} requests`;
  els.stepButton.disabled = state.shownCount >= state.requests.length;
  els.playButton.textContent = state.replayTimer ? 'Pause' : 'Play from start';
  state.previousStatuses = result.entries.map((entry) => entry.status);
}

// Rows whose status differs from the last render (including newly added rows).
function findChangedRows(entries) {
  const changed = new Set();
  if (!state.previousStatuses) return changed; // first paint: nothing flashes
  entries.forEach((entry, index) => {
    if (state.previousStatuses[index] !== entry.status) changed.add(index);
  });
  return changed;
}

// ---------- Rule editor ----------

function fillRulesForm() {
  const fields = els.rulesForm.elements;
  fields.perPurchaseCap.value = state.rules.perPurchaseCap;
  fields.dailyBudget.value = state.rules.dailyBudget;
  fields.approvalThreshold.value = state.rules.approvalThreshold;
  renderCategoryList(els.categoryList, ALL_CATEGORIES, state.rules.allowedCategories);
}

function readRulesForm() {
  const fields = els.rulesForm.elements;
  state.rules.perPurchaseCap = readDollarField(fields.perPurchaseCap);
  state.rules.dailyBudget = readDollarField(fields.dailyBudget);
  state.rules.approvalThreshold = readDollarField(fields.approvalThreshold);
  state.rules.allowedCategories = [...els.categoryList.querySelectorAll('input:checked')]
    .map((box) => box.value);
}

// Empty or invalid inputs count as $0 so a half-typed number never breaks the page.
function readDollarField(input) {
  const value = Number(input.value);
  return input.value !== '' && value > 0 ? value : 0;
}

els.rulesForm.addEventListener('input', () => {
  readRulesForm();
  render(); // re-check the whole log against the new rules right away
});

els.resetRules.addEventListener('click', () => {
  state.rules = copyRules(SAMPLE_RULES);
  fillRulesForm();
  render();
});

// ---------- Cardholder decisions ----------

els.log.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = button.dataset.id;
  if (button.dataset.action === 'undo') {
    delete state.decisions[id];
  } else {
    state.decisions[id] = button.dataset.action; // 'approved' or 'rejected'
  }
  render();
});

// ---------- Replay controls ----------

function stopReplay() {
  clearInterval(state.replayTimer);
  state.replayTimer = null;
}

function sendNextRequest() {
  if (state.shownCount < state.requests.length) state.shownCount += 1;
  if (state.shownCount >= state.requests.length) stopReplay();
  render();
}

els.stepButton.addEventListener('click', () => {
  stopReplay();
  sendNextRequest();
});

els.playButton.addEventListener('click', () => {
  if (state.replayTimer) {
    stopReplay();
    render();
    return;
  }
  state.shownCount = 0;
  state.replayTimer = setInterval(sendNextRequest, REPLAY_DELAY_MS);
  render();
});

els.resetDemo.addEventListener('click', () => {
  stopReplay();
  state.rules = copyRules(SAMPLE_RULES);
  state.requests = SAMPLE_REQUESTS.map((request) => ({ ...request }));
  state.decisions = {};
  state.shownCount = state.requests.length;
  state.previousStatuses = null;
  fillRulesForm();
  suggestNextId();
  render();
});

// ---------- Send your own request as the agent ----------

function fillCategorySelect() {
  els.agentForm.elements.category.innerHTML = ALL_CATEGORIES
    .map((category) => `<option value="${category}">${category}</option>`).join('');
}

// Suggest the next unused "req-NNN" ID so a fresh request is the default.
function suggestNextId() {
  let highest = 0;
  for (const request of state.requests) {
    const match = /^req-(\d+)$/.exec(request.id || '');
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  els.agentForm.elements.requestId.value = `req-${String(highest + 1).padStart(3, '0')}`;
}

els.agentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = els.agentForm.elements;
  stopReplay();
  state.requests.push({
    id: fields.requestId.value.trim(),
    merchant: fields.merchant.value.trim(),
    category: fields.category.value,
    amount: fields.amount.value,
    note: 'Sent by you from the playground',
  });
  state.shownCount = state.requests.length;
  suggestNextId();
  render();
});

// ---------- Start ----------

fillRulesForm();
fillCategorySelect();
suggestNextId();
render();
