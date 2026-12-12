import { useState } from "react";
import { ticketError } from "../lib/events.js";
import { money } from "../lib/format.js";
import Modal from "./Modal.jsx";
import Notice from "./Notice.jsx";
import { useSubmit } from "./useSubmit.js";

export default function BookDialog({ event, api, onDone, onClose }) {
  const [tickets, setTickets] = useState("1");
  const invalid = ticketError(tickets, event.seats_available);

  const { submit, error, busy } = useSubmit(async () => {
    const booking = await api(`/events/${event.id}/book`, { method: "POST", body: { tickets: Number(tickets) } });
    onDone(`Booked ${booking.tickets} ticket(s) for ${event.name}: ${money(booking.total_price)}.`);
  });

  return (
    <Modal title={`Book: ${event.name}`} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <label className="block text-sm font-medium">
          Number of tickets
          <input type="number" min="1" max={event.seats_available} step="1" className="field mt-1" value={tickets} onChange={(e) => setTickets(e.target.value)} />
        </label>
        <p className="text-sm">
          Total: <strong>{invalid ? "—" : money(event.ticket_price * Number(tickets))}</strong>
        </p>
        <Notice error>{invalid || error}</Notice>
        <button className="btn-primary w-full" disabled={busy || Boolean(invalid)}>Confirm booking</button>
      </form>
    </Modal>
  );
}
