// The ledger replays the agent's request log from the start, one request at
// a time, and keeps running totals for the day.
//
// Replaying the whole log (instead of patching old results) means that when
// the rules or a cardholder decision change, every later request is
// re-checked against the new situation, and the outcome is always the same
// for the same inputs.
//
// Each entry moves through these states:
//
//   requested ─┬─> declined
//              ├─> approved
//              └─> pending approval ─┬─> approved by cardholder
//                                    └─> rejected by cardholder
//
// A request whose ID was already used never reaches the rules: it gets the
// original result back (or is refused if its details don't match).

const STATUS = {
  APPROVED: 'approved',
  DECLINED: 'declined',
  PENDING: 'pending',
  REJECTED: 'rejected',
  DUPLICATE: 'duplicate',
};

// requests:  the agent's requests, in order
// rules:     the cardholder's mandate
// decisions: { [requestId]: 'approved' | 'rejected' } answers to held requests
function replayLog(requests, rules, decisions) {
  const entries = [];
  const firstEntryById = new Map(); // idempotency key -> the entry that first used it
  let spentCents = 0;
  let heldCents = 0;

  requests.forEach((request, index) => {
    const position = index + 1;
    const original = request.id ? firstEntryById.get(request.id) : undefined;

    if (original) {
      entries.push(handleRepeatedId(request, position, original));
      return;
    }

    const check = checkRequest(request, rules, spentCents + heldCents);
    const entry = {
      request,
      position,
      amountCents: toCents(request.amount),
      rule: check.rule,
      reason: check.reason,
      path: ['requested'],
      status: null,
      decidedByCardholder: false,
    };

    if (check.outcome === OUTCOME.DECLINE) {
      entry.status = STATUS.DECLINED;
      entry.path.push('declined');
    } else if (check.outcome === OUTCOME.APPROVE) {
      entry.status = STATUS.APPROVED;
      entry.path.push('approved');
      spentCents += entry.amountCents;
    } else {
      // Needs approval: look for the cardholder's answer.
      entry.path.push('pending approval');
      const decision = decisions[request.id];
      if (decision === 'approved') {
        entry.status = STATUS.APPROVED;
        entry.path.push('approved by cardholder');
        entry.decidedByCardholder = true;
        spentCents += entry.amountCents;
      } else if (decision === 'rejected') {
        entry.status = STATUS.REJECTED;
        entry.path.push('rejected by cardholder');
        entry.decidedByCardholder = true;
      } else {
        entry.status = STATUS.PENDING;
        heldCents += entry.amountCents; // reserve the money while we wait
      }
    }

    if (request.id) firstEntryById.set(request.id, entry);
    entries.push(entry);
  });

  const budgetCents = toCents(rules.dailyBudget);
  return {
    entries,
    counts: countStatuses(entries),
    totals: {
      budgetCents,
      spentCents,
      heldCents,
      remainingCents: Math.max(0, budgetCents - spentCents - heldCents),
    },
  };
}

// A request reused an ID. Same details = a safe retry, so return the original
// result without charging again. Different details = refuse it, because one
// ID must never stand for two different charges.
function handleRepeatedId(request, position, original) {
  const entry = {
    request,
    position,
    amountCents: toCents(request.amount),
    rule: 'Idempotency',
    path: ['requested'],
    originalPosition: original.position,
    decidedByCardholder: false,
  };

  if (sameDetails(request, original.request)) {
    entry.status = STATUS.DUPLICATE;
    entry.originalStatus = original.status;
    entry.path.push('duplicate ID', `original result: ${original.status}`);
    entry.reason = `ID "${request.id}" was already handled as request #${original.position}. ` +
      'Its result is returned again and nothing new is charged.';
  } else {
    entry.status = STATUS.DECLINED;
    entry.path.push('declined');
    entry.reason = `ID "${request.id}" was already used by request #${original.position} ` +
      'with different details, so this request is refused.';
  }
  return entry;
}

function sameDetails(a, b) {
  return a.merchant === b.merchant &&
    a.category === b.category &&
    toCents(a.amount) === toCents(b.amount);
}

function countStatuses(entries) {
  const counts = { approved: 0, declined: 0, pending: 0, rejected: 0, duplicate: 0 };
  for (const entry of entries) counts[entry.status] += 1;
  return counts;
}
