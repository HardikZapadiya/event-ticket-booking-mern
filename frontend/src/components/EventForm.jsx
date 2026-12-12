import { useState } from "react";
import { toLocalInput } from "../lib/format.js";
import Modal from "./Modal.jsx";
import Notice from "./Notice.jsx";
import { CATEGORIES } from "./SearchBar.jsx";
import { useSubmit } from "./useSubmit.js";

/** Adds a new event, or edits one when `event` is given. */
export default function EventForm({ event, api, onDone, onClose }) {
  const [form, setForm] = useState(() => ({
    code: event?.code ?? "",
    name: event?.name ?? "",
    venue: event?.venue ?? "",
    category: event?.category ?? CATEGORIES[0],
    starts_at: event ? toLocalInput(event.starts_at) : "",
    ticket_price: event?.ticket_price ?? "",
    seats_available: "",
  }));
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }), required: true, className: "field mt-1" });

  const { submit, error, busy } = useSubmit(async () => {
    const { seats_available, ...details } = form;
    const body = {
      ...details,
      starts_at: new Date(form.starts_at).toISOString(),
      ticket_price: Number(form.ticket_price),
      // Seats are only set on creation; later changes go through "Add seats".
      ...(!event && { seats_available: Number(seats_available) }),
    };
    await api(event ? `/events/${event.id}` : "/events", { method: event ? "PUT" : "POST", body });
    onDone(event ? "Event updated." : "Event added.");
  });

  return (
    <Modal title={event ? "Edit event" : "Add event"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-3 text-sm font-medium sm:grid-cols-2">
        <label>Event code<input {...bind("code")} /></label>
        <label>Name<input {...bind("name")} /></label>
        <label className="sm:col-span-2">Venue<input {...bind("venue")} /></label>
        <label>
          Category
          <select {...bind("category")}>
            {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label>Date and time<input type="datetime-local" {...bind("starts_at")} /></label>
        <label>Ticket price (₹)<input type="number" min="0" step="0.01" {...bind("ticket_price")} /></label>
        {!event && <label>Seats available<input type="number" min="0" step="1" {...bind("seats_available")} /></label>}
        <div className="space-y-3 sm:col-span-2">
          <Notice error>{error}</Notice>
          <button className="btn-primary w-full" disabled={busy}>Save event</button>
        </div>
      </form>
    </Modal>
  );
}
