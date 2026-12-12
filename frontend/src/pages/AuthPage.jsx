import { useState } from "react";
import { request } from "../api.js";
import Notice from "../components/Notice.jsx";
import { useSubmit } from "../components/useSubmit.js";

export default function AuthPage({ onSignIn }) {
  const [registering, setRegistering] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }), required: true, className: "field mt-1" });

  const { submit, error, busy } = useSubmit(async () => {
    if (registering) await request("/auth/register", { method: "POST", body: form });
    const { email, password } = form;
    onSignIn(await request("/auth/login", { method: "POST", body: { email, password } }));
  });

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col justify-center bg-ink px-8 py-12 text-paper md:px-16">
        <p className="font-display text-4xl font-bold md:text-6xl">
          Stub<span className="text-flame">house</span>
        </p>
        <p className="mt-4 max-w-sm text-paper/70">Concerts, conferences, matches and plays. Find your seat before it is gone.</p>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <h1 className="font-display text-2xl font-bold">{registering ? "Create your account" : "Welcome back"}</h1>
          {registering && <label className="block text-sm font-medium">Name<input autoComplete="name" {...bind("name")} /></label>}
          <label className="block text-sm font-medium">Email<input type="email" autoComplete="email" {...bind("email")} /></label>
          <label className="block text-sm font-medium">
            Password
            <input type="password" minLength={8} autoComplete={registering ? "new-password" : "current-password"} {...bind("password")} />
          </label>
          <Notice error>{error}</Notice>
          <button className="btn-primary w-full" disabled={busy}>{registering ? "Register" : "Log in"}</button>
          <button type="button" className="w-full cursor-pointer text-sm underline underline-offset-4" onClick={() => setRegistering(!registering)}>
            {registering ? "I already have an account" : "New here? Create an account"}
          </button>
        </form>
      </section>
    </div>
  );
}
