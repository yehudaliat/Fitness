"use client";

import { useState } from "react";
import { getRef } from "@/lib/ref";
import { track } from "@/lib/analytics";
import { isPhoneValid } from "@/lib/phone";

/** בראש הטופס: מי שאין לו סרטון עכשיו משאיר שם וטלפון. נפרד מהטופס הראשי. */
export default function LeadBox() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("כתבו את השם שלכם.");
    if (!isPhoneValid(phone)) return setError("השאירו מספר טלפון תקין.");
    setSending(true);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, r: getRef() }),
      });
      if (!res.ok) throw new Error(await res.text());
      // בלי שם וטלפון. r מתווסף אוטומטית
      track("Lead Submitted");
      setSent(true);
    } catch (err) {
      console.error(err);
      setError("משהו השתבש בשליחה. נסו שוב בעוד רגע.");
    }
    setSending(false);
  };

  if (sent) {
    return (
      <div className="lead-box" role="status">
        <p className="lead-done">קיבלנו. נחזור אליך.</p>
      </div>
    );
  }

  return (
    <div className="lead-box">
      <button
        type="button"
        className="lead-toggle"
        aria-expanded={open}
        aria-controls="lead-form"
        onClick={() => setOpen((o) => !o)}
      >
        אין לך סרטון עכשיו? השאר שם וטלפון, ונחזור אליך
      </button>
      {open && (
        <form id="lead-form" className="lead-form" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="lead-name">שם</label>
            <input id="lead-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          </div>
          <div className="field">
            <label htmlFor="lead-phone">טלפון</label>
            <input id="lead-phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" style={{ textAlign: "right" }} value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} />
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn" disabled={sending} style={{ marginTop: 0 }}>
            {sending ? "שולח…" : "שליחה"}
          </button>
        </form>
      )}
    </div>
  );
}
