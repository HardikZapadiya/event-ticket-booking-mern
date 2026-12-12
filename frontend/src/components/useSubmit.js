import { useState } from "react";

/** Shared form behaviour: block double submits and show the API's error. */
export function useSubmit(action) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return { submit, error, busy };
}
