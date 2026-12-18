"use client";

import Image from "next/image";
import { useState } from "react";
import { supabase } from "@/lib/supabase/client";

const COLLAGE = ["sheet-pan-steak-fajitas", "greek-chicken-orzo-salad", "chicken-tikka-masala", "cheddar-smash-burgers", "beef-kofta-couscous", "steak-bulgogi-bowls"];

export function SignInView() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const { error } = await supabase().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) setMessage(error.message.includes("rate") ? "Too many codes requested. Wait a minute and try again." : error.message);
    else setSent(true);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const { error } = await supabase().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) setMessage("That code didn’t work. Check it, or send a new one.");
  }

  return (
    <div className="screen" style={{ paddingTop: "calc(var(--safe-top) + 24px)", paddingBottom: 40 }}>
      <div className="content inset">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, margin: "0 -4px 28px" }} aria-hidden>
          {COLLAGE.map((id, i) => (
            <div key={id} style={{ position: "relative", aspectRatio: "1", borderRadius: 20, overflow: "hidden", boxShadow: "var(--card-shadow)", transform: i % 3 === 1 ? "translateY(16px)" : undefined }}>
              <Image src={`/recipes/${id}.jpg`} alt="" fill sizes="33vw" style={{ objectFit: "cover" }} priority={i < 3} />
            </div>
          ))}
        </div>
        <h1 className="t-large-title" style={{ lineHeight: 1.1 }}>Dinner for two, one grocery order</h1>
        <p className="t-body secondary" style={{ marginTop: 8 }}>
          Pick the week’s dinners and send everything you need to your Walmart cart.
        </p>

        {!sent ? (
          <form onSubmit={sendCode} style={{ marginTop: 28 }}>
            <div className="card">
              <label className="field">
                <span style={{ width: 64, color: "var(--label-2)" }}>Email</span>
                <input type="email" required autoComplete="email" inputMode="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
            </div>
            <p className="section-foot">We’ll email you a 6-digit code. No password needed.</p>
            <button type="submit" className="capsule block glass tinted" style={{ marginTop: 20 }} disabled={busy || !email.includes("@")}>
              {busy ? "Sending…" : "Send code"}
            </button>
          </form>
        ) : (
          <form onSubmit={verify} style={{ marginTop: 28 }}>
            <div className="card">
              <label className="field">
                <span style={{ width: 64, color: "var(--label-2)" }}>Code</span>
                <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={8} placeholder="123456" value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
              </label>
            </div>
            <p className="section-foot">Sent to {email}. It can take a minute to arrive.</p>
            <button type="submit" className="capsule block glass tinted" style={{ marginTop: 20 }} disabled={busy || code.trim().length < 6}>
              {busy ? "Checking…" : "Sign in"}
            </button>
            <button type="button" className="capsule block" style={{ color: "var(--tint)", fontWeight: 500 }} onClick={() => { setSent(false); setCode(""); }}>
              Use a different email
            </button>
          </form>
        )}
        {message && <p className="t-subhead warning" role="alert" style={{ marginTop: 14, padding: "0 6px" }}>{message}</p>}
      </div>
    </div>
  );
}
