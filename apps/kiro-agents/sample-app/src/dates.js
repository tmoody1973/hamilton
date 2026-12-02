// Date picker helpers. Known bug (backlog): the month shown is one too low.
const NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function monthName(date) {
  return NAMES[date.getMonth() - 1] ?? "Unknown";
}
