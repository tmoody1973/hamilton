import { test } from "node:test";
import assert from "node:assert/strict";
import { monthName } from "../src/dates.js";

test("the date picker shows the right month", () => {
  assert.equal(monthName(new Date(2026, 2, 14)), "March");
});
