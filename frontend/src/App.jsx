import { useCallback, useEffect, useState } from "react";
import { request } from "./api.js";
import Navbar from "./components/Navbar.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import BookingsPage from "./pages/BookingsPage.jsx";
import EventsPage from "./pages/EventsPage.jsx";
import { loadSession, saveSession } from "./lib/session.js";

export default function App() {
  const [session, setSession] = useState(loadSession);
  const [page, setPage] = useState(window.location.hash);

  useEffect(() => {
    const onChange = () => setPage(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const signIn = useCallback((next) => {
    saveSession(next);
    setSession(next);
  }, []);

  // Authenticated calls: an expired token sends the user back to the login form.
  const api = useCallback(
    async (path, options) => {
      try {
        return await request(path, { ...options, token: session?.token });
      } catch (error) {
        if (error.status === 401) signIn(null);
        throw error;
      }
    },
    [session, signIn],
  );

  if (!session) return <AuthPage onSignIn={signIn} />;

  const showBookings = page === "#/bookings";
  return (
    <>
      <Navbar user={session.user} showBookings={showBookings} onSignOut={() => signIn(null)} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        {showBookings ? <BookingsPage api={api} /> : <EventsPage api={api} user={session.user} />}
      </main>
    </>
  );
}
