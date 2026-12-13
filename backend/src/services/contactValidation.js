const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateContactSubmission(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "A JSON request body is required." };
  }

  const fields = ["name", "email", "phone", "subject", "message"];
  const values = {};
  for (const field of fields) {
    if (typeof body[field] !== "string") {
      return { error: `${field} is required.` };
    }
    values[field] = body[field].trim();
    if (!values[field]) {
      return { error: `${field} is required.` };
    }
  }

  if (values.name.length > 120) return { error: "Name must be at most 120 characters." };
  if (values.email.length > 254 || !EMAIL_PATTERN.test(values.email)) {
    return { error: "Enter a valid email address." };
  }
  if (values.phone.length < 5 || values.phone.length > 30 || !/^[0-9+().\-\s]+$/.test(values.phone)) {
    return { error: "Enter a valid phone number." };
  }
  if (values.subject.length > 160) return { error: "Subject must be at most 160 characters." };
  if (values.message.length < 10 || values.message.length > 5000) {
    return { error: "Message must be between 10 and 5000 characters." };
  }

  return { data: values };
}

module.exports = { validateContactSubmission };
