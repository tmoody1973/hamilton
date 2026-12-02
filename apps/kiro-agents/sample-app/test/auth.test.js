import { test } from "node:test";
import assert from "node:assert/strict";
import { login } from "../src/auth.js";

test("a correct password logs in", () => assert.equal(login("ada", "correct horse"), true));
test("a wrong password is refused", () => assert.equal(login("ada", "nope"), false));
test("an unknown user is refused", () => assert.equal(login("bob", "x"), false));
test("an empty password is refused", () => assert.equal(login("ada", ""), false));
