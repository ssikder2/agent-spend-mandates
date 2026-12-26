// Rendering: turns the ledger's results into HTML. No rules live here.

const STATUS_LABELS = {
  approved: 'Approved',
  declined: 'Declined',
  pending: 'Awaiting cardholder',
  rejected: 'Rejected by cardholder',
  duplicate: 'Duplicate',
};

// Anything the visitor can type goes through this before it reaches innerHTML.
function escapeHtml(text) {
  const replacements = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, (ch) => replacements[ch]);
}

function renderCategoryList(container, allCategories, allowedCategories) {
  container.innerHTML = allCategories.map((category) => `
    <label class="check">
      <input type="checkbox" name="category" value="${category}"
        ${allowedCategories.includes(category) ? 'checked' : ''}>
      ${category}
    </label>`).join('');
}

function renderMeter(container, totals) {
  const spentPercent = percentOf(totals.spentCents, totals.budgetCents);
  const heldPercent = percentOf(totals.heldCents, totals.budgetCents);
  container.innerHTML = `
    <div class="meter-bar" role="img"
      aria-label="${Math.round(spentPercent)}% spent, ${Math.round(heldPercent)}% held">
      <span class="meter-spent" style="width:${spentPercent}%"></span>
      <span class="meter-held" style="width:${heldPercent}%"></span>
    </div>
    <dl class="meter-legend">
      <div><dt><i class="dot dot-spent"></i>Spent</dt><dd>${formatMoney(totals.spentCents)}</dd></div>
      <div><dt><i class="dot dot-held"></i>Held</dt><dd>${formatMoney(totals.heldCents)}</dd></div>
      <div><dt><i class="dot dot-left"></i>Remaining</dt><dd>${formatMoney(totals.remainingCents)}</dd></div>
      <div><dt>Daily budget</dt><dd>${formatMoney(totals.budgetCents)}</dd></div>
    </dl>`;
}

function percentOf(part, whole) {
  if (!(whole > 0)) return 0;
  return Math.min(100, (part / whole) * 100);
}

function renderCounts(container, counts) {
  container.innerHTML = Object.keys(STATUS_LABELS).map((status) => `
    <span class="chip chip-${status}">${STATUS_LABELS[status]} <b>${counts[status]}</b></span>`).join('');
}

// changedPositions: a Set of row indexes whose outcome just changed (they flash).
function renderLog(container, entries, changedPositions) {
  if (entries.length === 0) {
    container.innerHTML = '<li class="empty">No requests yet. Press <b>Step</b> or <b>Play</b> to start the agent.</li>';
    return;
  }
  container.innerHTML = entries
    .map((entry, index) => renderEntry(entry, changedPositions.has(index)))
    .join('');
}

function renderEntry(entry, hasChanged) {
  const request = entry.request;
  const statusLabel = entry.status === 'duplicate'
    ? `Duplicate of #${entry.originalPosition}`
    : STATUS_LABELS[entry.status];

  return `
    <li class="entry status-${entry.status}${hasChanged ? ' changed' : ''}">
      <div class="entry-top">
        <span class="entry-num">#${entry.position}</span>
        <div class="entry-title">
          <strong>${escapeHtml(request.merchant || '(no merchant)')}</strong>
          <span class="muted">${escapeHtml(request.id || '(no ID)')} · ${escapeHtml(request.category)}</span>
        </div>
        <span class="amount">${formatMoney(entry.amountCents)}</span>
      </div>
      ${request.note ? `<p class="note">${escapeHtml(request.note)}</p>` : ''}
      <ol class="path">${entry.path.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
      <p class="reason"><span class="rule">${escapeHtml(entry.rule)}</span> ${escapeHtml(entry.reason)}</p>
      <div class="entry-bottom">
        <span class="badge">${statusLabel}</span>
        ${renderActions(entry)}
      </div>
    </li>`;
}

// Buttons the cardholder can press on a held request (or to undo their answer).
function renderActions(entry) {
  const id = escapeHtml(entry.request.id);
  if (entry.status === 'pending') {
    return `<span class="actions">
      <button type="button" class="btn btn-small btn-approve" data-action="approved" data-id="${id}">Approve</button>
      <button type="button" class="btn btn-small btn-reject" data-action="rejected" data-id="${id}">Reject</button>
    </span>`;
  }
  if (entry.decidedByCardholder) {
    return `<span class="actions">
      <button type="button" class="btn btn-small btn-ghost" data-action="undo" data-id="${id}">Undo decision</button>
    </span>`;
  }
  return '';
}
