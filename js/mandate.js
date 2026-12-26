// The mandate check: given one purchase request, the cardholder's rules and
// how much of today's budget is already used, decide what should happen.
//
// Rules are checked in a fixed order and the FIRST one that fails decides
// the outcome, so the log can always name a single rule as the reason.
//
//   1. Request validation   (has an ID, a merchant and a positive amount)
//   2. Allowed categories
//   3. Per-purchase cap
//   4. Daily budget          (counts approved spend AND held amounts)
//   5. Approval threshold    (passes, but waits for the cardholder)

// Possible outcomes of a check.
const OUTCOME = {
  APPROVE: 'approve',
  DECLINE: 'decline',
  NEEDS_APPROVAL: 'needs-approval',
};

function checkRequest(request, rules, usedCents) {
  const amountCents = toCents(request.amount);

  if (!request.id || !request.merchant || !(amountCents > 0)) {
    return checkResult(OUTCOME.DECLINE, 'Request validation',
      'The request needs an ID, a merchant and an amount above zero.');
  }

  if (!rules.allowedCategories.includes(request.category)) {
    return checkResult(OUTCOME.DECLINE, 'Allowed categories',
      `"${request.category}" is not one of the cardholder's allowed categories.`);
  }

  const capCents = toCents(rules.perPurchaseCap);
  if (amountCents > capCents) {
    return checkResult(OUTCOME.DECLINE, 'Per-purchase cap',
      `${formatMoney(amountCents)} is over the ${formatMoney(capCents)} limit for a single purchase.`);
  }

  const budgetCents = toCents(rules.dailyBudget);
  if (usedCents + amountCents > budgetCents) {
    const leftCents = Math.max(0, budgetCents - usedCents);
    return checkResult(OUTCOME.DECLINE, 'Daily budget',
      `Only ${formatMoney(leftCents)} of the ${formatMoney(budgetCents)} daily budget is left.`);
  }

  const thresholdCents = toCents(rules.approvalThreshold);
  if (amountCents > thresholdCents) {
    return checkResult(OUTCOME.NEEDS_APPROVAL, 'Approval threshold',
      `Purchases over ${formatMoney(thresholdCents)} need the cardholder's OK. The amount is held until then.`);
  }

  return checkResult(OUTCOME.APPROVE, 'All rules passed',
    'Allowed category, under the cap, within budget and below the approval threshold.');
}

function checkResult(outcome, rule, reason) {
  return { outcome, rule, reason };
}
