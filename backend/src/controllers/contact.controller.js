const { prisma } = require("../config/database");
const { validateContactSubmission } = require("../services/contactValidation");

async function submitContactMessage(req, res, next) {
  const result = validateContactSubmission(req.body);
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  try {
    await prisma.contactMessage.create({ data: result.data });
    return res.status(201).json({ message: "Your message was received." });
  } catch (error) {
    return next(error);
  }
}

module.exports = { submitContactMessage };
