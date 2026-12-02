// The to-do list. Known bug (backlog): search ignores nothing, so capital letters do not match.
export function createList() {
  const items = [];
  return {
    add(title, due = null) {
      items.push({ id: items.length + 1, title: title.trim(), due, done: false });
      return items[items.length - 1];
    },
    complete(id) {
      const item = items.find((i) => i.id === id);
      if (item) item.done = true;
      return item ?? null;
    },
    all: () => [...items],
    search(text) {
      return items.filter((i) => i.title.includes(text));
    },
  };
}
