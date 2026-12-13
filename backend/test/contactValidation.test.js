const test = require("node:test");
const assert = require("node:assert/strict");
const { validateContactSubmission } = require("../src/services/contactValidation");

const validSubmission = {
  name: "Example Sender",
  email: "sender@example.com",
  phone: "+251 911 234 567",
  subject: "Smart ERP question",
  message: "Please contact me about the ERP workspace."
};

test("contact submission accepts and trims valid required fields", () => {
  const result = validateContactSubmission({
    ...validSubmission,
    name: "  Example Sender  ",
    message: "  Please contact me about the ERP workspace.  "
  });

  assert.deepEqual(result, { data: { ...validSubmission } });
});

test("contact submission rejects missing fields and malformed email", () => {
  assert.match(validateContactSubmission({ ...validSubmission, phone: "" }).error, /phone is required/i);
  assert.match(validateContactSubmission({ ...validSubmission, email: "not-an-email" }).error, /valid email/i);
});

test("contact submission rejects invalid phone, subject, and message lengths", () => {
  assert.match(validateContactSubmission({ ...validSubmission, phone: "call me" }).error, /valid phone/i);
  assert.match(validateContactSubmission({ ...validSubmission, subject: "x".repeat(161) }).error, /subject/i);
  assert.match(validateContactSubmission({ ...validSubmission, message: "too short" }).error, /message/i);
});

test("contact submission rejects oversized and non-object payloads", () => {
  assert.match(validateContactSubmission(null).error, /JSON request body/i);
  assert.match(validateContactSubmission({ ...validSubmission, name: "x".repeat(121) }).error, /name/i);
  assert.match(validateContactSubmission({ ...validSubmission, message: "x".repeat(5001) }).error, /message/i);
});
