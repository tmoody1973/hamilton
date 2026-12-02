// Login for the sample app.
// Known bug (the urgent task in the demo): an empty password is accepted.
const users = new Map([
  ["ada", "correct horse"],
  ["grace", "battery staple"],
]);

export function login(name, password) {
  const stored = users.get(name);
  if (stored === undefined) return false;
  return stored.startsWith(password);
}
