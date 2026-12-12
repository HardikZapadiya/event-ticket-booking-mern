import { useState } from "react";

const EMPTY = { name: "", venue: "", category: "", date_from: "", date_to: "", min_price: "", max_price: "" };
export const CATEGORIES = ["concert", "conference", "sports", "theatre", "other"];

export default function SearchBar({ onSearch }) {
  const [filters, setFilters] = useState(EMPTY);
  const [open, setOpen] = useState(false); // only matters on small screens
  const bind = (key) => ({ value: filters[key], onChange: (e) => setFilters({ ...filters, [key]: e.target.value }), className: "field mt-1" });

  const submit = (e) => {
    e.preventDefault();
    onSearch(filters);
  };
  const reset = () => {
    setFilters(EMPTY);
    onSearch(EMPTY);
  };

  return (
    <div>
      <button type="button" className="btn-ghost w-full sm:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? "Hide filters" : "Search & filter"}
      </button>
      <form onSubmit={submit} className={`${open ? "mt-3 grid" : "hidden"} gap-3 rounded-2xl bg-white p-4 text-xs font-semibold ring-1 ring-ink/10 sm:mt-0 sm:grid sm:grid-cols-2 lg:grid-cols-4`}>
        <label>Name<input placeholder="Any name" {...bind("name")} /></label>
        <label>Venue<input placeholder="Any venue" {...bind("venue")} /></label>
        <label>
          Category
          <select {...bind("category")}>
            <option value="">All categories</option>
            {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label>From date<input type="date" {...bind("date_from")} /></label>
        <label>To date<input type="date" {...bind("date_to")} /></label>
        <label>Min price (₹)<input type="number" min="0" step="0.01" {...bind("min_price")} /></label>
        <label>Max price (₹)<input type="number" min="0" step="0.01" {...bind("max_price")} /></label>
        <div className="flex items-end gap-2">
          <button className="btn-primary flex-1">Search</button>
          <button type="button" className="btn-ghost" onClick={reset}>Clear</button>
        </div>
      </form>
    </div>
  );
}
