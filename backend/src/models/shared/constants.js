const APPROVAL_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "rejected",
  "completed",
  "cancelled"
];

const CURRENCY_PATTERN = /^[A-Z]{3}$/;

module.exports = { APPROVAL_STATUSES, CURRENCY_PATTERN };
