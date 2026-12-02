import { test } from "node:test";
import assert from "node:assert/strict";
import { createList } from "../src/todos.js";

test("adds and completes a todo", () => {
  const list = createList();
  const t = list.add("Buy milk");
  list.complete(t.id);
  assert.equal(list.all()[0].done, true);
});
test("search finds a todo regardless of capital letters", () => {
  const list = createList();
  list.add("Buy Milk");
  assert.equal(list.search("milk").length, 1);
});
