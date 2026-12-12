// Pure UI rules, kept apart from React so they can be tested with node.

/** Whether the Book button is usable, and what it should say. */
export function bookingState(event, now = new Date()) {
  if (new Date(event.starts_at) <= now) return { disabled: true, label: "Started" };
  if (event.seats_available < 1) return { disabled: true, label: "Sold out" };
  return { disabled: false, label: "Book" };
}

/** Returns an error message, or "" when the typed ticket count is valid. */
export function ticketError(input, seatsAvailable) {
  const tickets = Number(input);
  if (!Number.isInteger(tickets) || tickets < 1) return "Enter a whole number of at least 1.";
  if (tickets > seatsAvailable) return `Only ${seatsAvailable} seat(s) available.`;
  return "";
}

export function searchQuery(filters) {
  return new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
}
