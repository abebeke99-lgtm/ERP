import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isStrongRegistrationPassword,
  isValidPassword,
  PASSWORD_POLICY_MESSAGE,
  REGISTRATION_PASSWORD_POLICY_MESSAGE
} from "./passwordPolicy.js";

test("frontend password policy exposes the shared validation message", () => {
  assert.equal(PASSWORD_POLICY_MESSAGE, "Password must be between 6 and 12 characters and must not contain spaces.");
});

test("frontend password policy accepts all allowed character combinations", () => {
  for (const password of ["abc123", "123456", "abcdef", "ABCDEF", "Ab12!x", "test@12", "abcdefghijkl"]) {
    assert.equal(isValidPassword(password), true, password);
  }
});

test("frontend password policy rejects short, long, whitespace, and empty values", () => {
  for (const password of ["abc12", "abcdefghijklm", "abc 123", "", "     "]) {
    assert.equal(isValidPassword(password), false, JSON.stringify(password));
  }
});

test("registration password policy requires mixed case, a number, and a symbol", () => {
  assert.equal(REGISTRATION_PASSWORD_POLICY_MESSAGE.includes("uppercase"), true);
  for (const password of ["SmartErp1!", "Finance#2026", "Worker99$"]) {
    assert.equal(isStrongRegistrationPassword(password), true, password);
  }
  for (const password of ["abc123", "abcdefgh1!", "ABCDEFGH1!", "Abcdefg1", "Smart erp1!", "éSmartErp1!"]) {
    assert.equal(isStrongRegistrationPassword(password), false, password);
  }
});
