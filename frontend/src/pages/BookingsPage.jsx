import { useCallback, useEffect, useState } from "react";
import Notice from "../components/Notice.jsx";
import { dateTime, money } from "../lib/format.js";

export default function BookingsPage({ api }) {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);

  const load = useCallback(async () => {
    try {
      setBookings(await api("/bookings/me"));
    } catch (failure) {
      setError(failure.message);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  async function cancel(booking) {
    if (!window.confirm(`Cancel your booking for ${booking.event.name}?`)) return;
    setPending(booking.id);
    setError("");
    try {
      await api(`/bookings/${booking.id}/cancel`, { method: "POST" });
    } catch (failure) {
      setError(failure.message);
    }
    await load();
    setPending(null);
  }

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold">My bookings</h1>
      <Notice error>{error}</Notice>
      {!bookings && !error && <p>Loading bookings…</p>}
      {bookings?.length === 0 && <p className="text-ink/60">Nothing booked yet. <a href="#/" className="underline">Browse events</a>.</p>}
      <ul className="space-y-3">
        {bookings?.map((booking) => (
          <li key={booking.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 ring-1 ring-ink/10">
            <div className="mr-auto">
              <p className="font-display text-lg font-bold">{booking.event.name}</p>
              <p className="text-sm text-ink/70">{booking.event.venue} · {dateTime(booking.event.starts_at)}</p>
              <p className="text-xs text-ink/50">Booked on {dateTime(booking.booked_at)}</p>
            </div>
            <p className="text-sm">{booking.tickets} ticket(s) · <strong>{money(booking.total_price)}</strong></p>
            <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${booking.status === "confirmed" ? "bg-emerald-100 text-emerald-800" : "bg-ink/10 text-ink/60"}`}>
              {booking.status}
            </span>
            {booking.can_cancel && (
              <button className="btn-ghost" disabled={pending === booking.id} onClick={() => cancel(booking)}>Cancel</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
