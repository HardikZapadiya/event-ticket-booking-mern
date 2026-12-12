import { useState } from "react";
import Modal from "./Modal.jsx";
import Notice from "./Notice.jsx";
import { useSubmit } from "./useSubmit.js";

export function AddSeatsDialog({ event, api, onDone, onClose }) {
  const [seats, setSeats] = useState("10");
  const { submit, error, busy } = useSubmit(async () => {
    await api(`/events/${event.id}/add-seats`, { method: "POST", body: { seats: Number(seats) } });
    onDone(`Added ${seats} seats to ${event.name}.`);
  });

  return (
    <Modal title={`Add seats: ${event.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium">
          Seats to add
          <input type="number" min="1" step="1" required className="field mt-1" value={seats} onChange={(e) => setSeats(e.target.value)} />
        </label>
        <Notice error>{error}</Notice>
        <button className="btn-primary w-full" disabled={busy}>Add seats</button>
      </form>
    </Modal>
  );
}

export function DeleteDialog({ event, api, onDone, onClose }) {
  const { submit, error, busy } = useSubmit(async () => {
    await api(`/events/${event.id}`, { method: "DELETE" });
    onDone(`Deleted ${event.name}.`);
  });

  return (
    <Modal title="Delete event?" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm">“{event.name}” will be removed permanently. Events that have bookings cannot be deleted.</p>
        <Notice error>{error}</Notice>
        <button className="btn-primary w-full" disabled={busy}>Delete event</button>
      </form>
    </Modal>
  );
}
