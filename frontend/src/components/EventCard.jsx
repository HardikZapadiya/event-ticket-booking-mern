import { bookingState } from "../lib/events.js";
import { dateTime, money } from "../lib/format.js";

const COLOURS = {
  concert: "bg-fuchsia-700",
  conference: "bg-sky-700",
  sports: "bg-emerald-700",
  theatre: "bg-amber-700",
  other: "bg-slate-600",
};

export default function EventCard({ event, now, isAdmin, onBook, onEdit, onAddSeats, onDelete }) {
  const { disabled, label } = bookingState(event, now);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink/10 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className={`${COLOURS[event.category]} px-5 py-2 text-xs font-bold tracking-widest text-white uppercase`}>
        {event.category} · {event.code}
      </div>
      <div className="flex-1 px-5 py-4">
        <h3 className="font-display text-xl font-bold">{event.name}</h3>
        <p className="mt-2 text-sm text-ink/70">{event.venue}</p>
        <p className="text-sm font-medium">{dateTime(event.starts_at)}</p>
      </div>
      {/* the dashed line gives each card its ticket-stub tear */}
      <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-ink/15 px-5 py-4">
        <div>
          <p className="text-lg font-bold">{money(event.ticket_price)}</p>
          <p className="text-xs text-ink/60">{event.seats_available} seats left</p>
        </div>
        <button className="btn-primary" disabled={disabled} onClick={() => onBook(event)}>{label}</button>
      </div>
      {isAdmin && (
        <div className="flex gap-4 border-t border-ink/10 bg-paper/60 px-5 py-2 text-sm font-medium">
          <button className="cursor-pointer hover:underline" onClick={() => onEdit(event)}>Edit</button>
          <button className="cursor-pointer hover:underline" onClick={() => onAddSeats(event)}>Add seats</button>
          <button className="ml-auto cursor-pointer text-red-700 hover:underline" onClick={() => onDelete(event)}>Delete</button>
        </div>
      )}
    </article>
  );
}
