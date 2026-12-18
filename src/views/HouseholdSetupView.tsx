"use client";

import { useState } from "react";
import { useApp } from "@/components/AppProvider";

export function HouseholdSetupView() {
  const { createHousehold, joinHousehold, signOut } = useApp();
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [kitchen, setKitchen] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (mode === "create") await createHousehold(kitchen, name);
      else await joinHousehold(code, name);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Something went wrong. Try again.");
    }
    setBusy(false);
  }

  return (
    <div className="screen" style={{ paddingTop: "calc(var(--safe-top) + 40px)", paddingBottom: 40 }}>
      <form className="content inset" onSubmit={submit}>
        <h1 className="t-large-title">Set up your kitchen</h1>
        <p className="t-body secondary" style={{ marginTop: 8 }}>
          One of you starts a household. The other joins with its code, so you share the plan, list and ratings.
        </p>
        <div className="segmented" style={{ margin: "24px 0 20px" }} role="group" aria-label="Start or join">
          <button type="button" aria-pressed={mode === "create"} onClick={() => setMode("create")}>Start a household</button>
          <button type="button" aria-pressed={mode === "join"} onClick={() => setMode("join")}>Join with a code</button>
        </div>
        <div className="card">
          <label className="field">
            <span style={{ width: 110, color: "var(--label-2)" }}>Your name</span>
            <input required autoComplete="given-name" placeholder="First name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          {mode === "create" ? (
            <label className="field">
              <span style={{ width: 110, color: "var(--label-2)" }}>Household</span>
              <input placeholder="Our kitchen" value={kitchen} onChange={(e) => setKitchen(e.target.value)} />
            </label>
          ) : (
            <label className="field">
              <span style={{ width: 110, color: "var(--label-2)" }}>Invite code</span>
              <input required autoCapitalize="characters" placeholder="6 letters and numbers" value={code} onChange={(e) => setCode(e.target.value)} />
            </label>
          )}
        </div>
        {mode === "join" && <p className="section-foot">Find the code in Kitchen on the other person’s phone.</p>}
        <button type="submit" className="capsule block glass tinted" style={{ marginTop: 22 }} disabled={busy || !name.trim() || (mode === "join" && !code.trim())}>
          {busy ? "One moment…" : mode === "create" ? "Start household" : "Join household"}
        </button>
        {message && <p className="t-subhead warning" role="alert" style={{ marginTop: 14, padding: "0 6px" }}>{message}</p>}
        <button type="button" className="capsule block" style={{ color: "var(--label-2)", fontWeight: 500, marginTop: 8 }} onClick={signOut}>
          Sign out
        </button>
      </form>
    </div>
  );
}
