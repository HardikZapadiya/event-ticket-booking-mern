import { useCallback, useEffect, useState } from "react";
import { AddSeatsDialog, DeleteDialog } from "../components/AdminDialogs.jsx";
import BookDialog from "../components/BookDialog.jsx";
import EventCard from "../components/EventCard.jsx";
import EventForm from "../components/EventForm.jsx";
import Notice from "../components/Notice.jsx";
import SearchBar from "../components/SearchBar.jsx";
import { searchQuery } from "../lib/events.js";

const DIALOGS = { book: BookDialog, form: EventForm, seats: AddSeatsDialog, delete: DeleteDialog };

export default function EventsPage({ api, user }) {
  const [events, setEvents] = useState(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [dialog, setDialog] = useState(null); // { type, event }
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async () => {
    try {
      setEvents(await api(query ? `/events/search?${query}` : "/events"));
      setError("");
    } catch (failure) {
      setError(failure.message);
    }
  }, [api, query]);

  useEffect(() => {
    load();
  }, [load]);

  // Keeps Book buttons correct if an event starts while the page is open.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const open = (type) => (event) => {
    setMessage("");
    setDialog({ type, event });
  };
  const close = () => {
    setDialog(null);
    load(); // seat counts may have changed even if the action failed
  };
  const done = (text) => {
    setMessage(text);
    close();
  };
  const ActiveDialog = dialog && DIALOGS[dialog.type];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Upcoming events</h1>
        {user.role === "admin" && <button className="btn-primary" onClick={() => open("form")()}>+ Add event</button>}
      </div>
      <SearchBar onSearch={(filters) => setQuery(searchQuery(filters))} />
      <Notice>{message}</Notice>
      <Notice error>{error}</Notice>

      {!events && !error && <p>Loading events…</p>}
      {events?.length === 0 && <p className="py-12 text-center text-ink/60">No upcoming events match. Try clearing the filters.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events?.map((event) => (
          <EventCard key={event.id} event={event} now={now} isAdmin={user.role === "admin"}
            onBook={open("book")} onEdit={open("form")} onAddSeats={open("seats")} onDelete={open("delete")} />
        ))}
      </div>

      {ActiveDialog && <ActiveDialog event={dialog.event} api={api} onDone={done} onClose={close} />}
    </div>
  );
}
