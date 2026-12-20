const bcrypt = require("bcryptjs");

const BCRYPT_ROUNDS = 12;
const PASSWORD_POLICY_MESSAGE = "Password must be between 6 and 12 characters and must not contain spaces.";
const PASSWORD_PATTERN = /^[^\s]{6,12}$/;
const REGISTRATION_PASSWORD_POLICY_MESSAGE = "Password must be 8–12 characters and include an uppercase letter, a lowercase letter, a number, and a symbol.";
const REGISTRATION_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])[\x21-\x7E]{8,12}$/;

function isValidPassword(password) {
  return typeof password === "string" && PASSWORD_PATTERN.test(password);
}

function isStrongRegistrationPassword(password) {
  return typeof password === "string" && REGISTRATION_PASSWORD_PATTERN.test(password);
}

function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

module.exports = {
  hashPassword,
  isValidPassword,
  isStrongRegistrationPassword,
  PASSWORD_POLICY_MESSAGE,
  REGISTRATION_PASSWORD_POLICY_MESSAGE
};
