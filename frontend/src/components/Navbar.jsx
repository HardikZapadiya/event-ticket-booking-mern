function Tab({ href, active, children }) {
  return (
    <a href={href} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${active ? "bg-paper text-ink" : "text-paper/70 hover:text-paper"}`}>
      {children}
    </a>
  );
}

export default function Navbar({ user, showBookings, onSignOut }) {
  return (
    <header className="bg-ink text-paper">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <span className="font-display mr-auto text-xl font-bold">
          Stub<span className="text-flame">house</span>
        </span>
        <Tab href="#/" active={!showBookings}>Events</Tab>
        <Tab href="#/bookings" active={showBookings}>My Bookings</Tab>
        <span className="hidden text-sm text-paper/70 sm:inline">
          {user.name}
          {user.role === "admin" && " · admin"}
        </span>
        <button onClick={onSignOut} className="cursor-pointer text-sm underline underline-offset-4">Log out</button>
      </nav>
    </header>
  );
}
