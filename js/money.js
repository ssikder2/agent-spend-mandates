// Money helpers. All math is done in whole cents so that adding up
// amounts like 0.10 + 0.20 never produces rounding surprises.

// Turn a dollar amount (number or text) into whole cents. Returns NaN if it isn't a number.
function toCents(dollars) {
  const value = Number(dollars);
  if (dollars === '' || dollars === null || !Number.isFinite(value)) return NaN;
  return Math.round(value * 100);
}

// Show cents as a dollar string, e.g. 4250 -> "$42.50".
function formatMoney(cents) {
  if (!Number.isFinite(cents)) return '—';
  return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}
