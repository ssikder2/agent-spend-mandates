// Made-up sample data: one fictional cardholder and a script of purchase
// requests sent by their AI shopping agent. All merchants are invented.

// Every category the playground knows about (the rule editor shows all of them).
const ALL_CATEGORIES = ['groceries', 'travel', 'electronics', 'dining', 'subscriptions', 'gambling'];

// The cardholder's mandate: the limits the agent must stay within.
const SAMPLE_RULES = {
  cardholder: 'Alex',
  perPurchaseCap: 200,     // no single purchase above this
  dailyBudget: 500,        // total of approved + held purchases for the day
  approvalThreshold: 150,  // purchases above this wait for Alex to say yes
  allowedCategories: ['groceries', 'travel', 'electronics'],
};

// The agent's requests, in the order it sends them. `id` is the idempotency
// key: the agent reuses it when it retries the same purchase.
const SAMPLE_REQUESTS = [
  { id: 'req-001', merchant: 'FreshCart Market', category: 'groceries', amount: 42.5, note: 'Weekly produce order' },
  { id: 'req-002', merchant: 'Skyline Air', category: 'travel', amount: 180, note: 'Flight to the conference' },
  { id: 'req-003', merchant: 'Volt Electronics', category: 'electronics', amount: 64.99, note: 'Replacement headphones' },
  { id: 'req-003', merchant: 'Volt Electronics', category: 'electronics', amount: 64.99, note: 'Agent retried after a network timeout' },
  { id: 'req-004', merchant: 'Lucky Spin Casino', category: 'gambling', amount: 50, note: 'Agent misread a promo email' },
  { id: 'req-005', merchant: 'Harbor View Hotel', category: 'travel', amount: 240, note: 'Two nights near the venue' },
  { id: 'req-006', merchant: 'Green Basket', category: 'groceries', amount: 28.75, note: 'Coffee and snacks' },
  { id: 'req-007', merchant: 'PixelPoint', category: 'electronics', amount: 165, note: 'Portable monitor' },
  { id: 'req-008', merchant: 'Corner Bakery', category: 'groceries', amount: 12.4, note: 'Bread for the week' },
  { id: 'req-009', merchant: 'Metro Rail', category: 'travel', amount: 35, note: 'Airport train tickets' },
  { id: 'req-010', merchant: 'StreamBox', category: 'subscriptions', amount: 9.99, note: 'Monthly streaming plan' },
  { id: 'req-011', merchant: 'FreshCart Market', category: 'groceries', amount: 6.2, note: 'Forgot the milk' },
  { id: 'req-002', merchant: 'Skyline Air', category: 'travel', amount: 180, note: 'Agent retried the flight booking' },
  { id: 'req-012', merchant: 'QuickBuy Outlet', category: 'electronics', amount: -20, note: 'Malformed request (negative amount)' },
  { id: 'req-013', merchant: 'SunnyDay Grocers', category: 'groceries', amount: 15, note: 'Fruit for the trip' },
  { id: 'req-006', merchant: 'Green Basket', category: 'groceries', amount: 82.75, note: 'Same ID reused with a different amount' },
];
