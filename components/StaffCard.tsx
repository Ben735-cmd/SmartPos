"use client";

import { useCallback, useEffect, useState } from "react";
import { inviteStaff, listStaff, removeStaff, type Invite, type StaffMember } from "@/lib/staff";
import type { Shop } from "@/lib/types";

export default function StaffCard({ shop }: { shop: Shop }) {
  const [staff, setStaff] = useState<StaffMember[] | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      setStaff(await listStaff(shop.id));
    } catch (e) {
      setStaff([]);
      setError(e instanceof Error ? e.message : "Couldn't load staff.");
    }
  }, [shop.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await inviteStaff(shop.id, name.trim(), email.trim());
      setInvite(res);
      setCopied(false);
      setName("");
      setEmail("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add staff.");
    }
    setBusy(false);
  }

  async function resend(m: StaffMember) {
    setBusy(true);
    setError("");
    try {
      setInvite(await inviteStaff(shop.id, m.name, m.email));
      setCopied(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't make a new link.");
    }
    setBusy(false);
  }

  async function remove(m: StaffMember) {
    if (!confirm(`Remove ${m.name}? They won't be able to sign in. Their past sales stay in your records.`)) return;
    setError("");
    try {
      await removeStaff(shop.id, m.user_id);
      if (invite?.user_id === m.user_id) setInvite(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't remove.");
    }
  }

  const message = invite
    ? `Hi ${invite.name}, you've been added as a cashier at ${shop.name} on SmartPOS. Open this link to choose your password and start selling: ${invite.link}`
    : "";

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      window.prompt("Copy this message:", message);
    }
  }

  return (
    <div className="card">
      <h2>Staff</h2>
      <p className="muted">
        Cashiers can sell and see products. They can't see cost prices, profit, reports or sales history. Every sale shows who made it.
      </p>

      {staff === null ? (
        <p className="muted">Loading…</p>
      ) : (
        staff.map((m) => (
          <div className="list-item" key={m.user_id}>
            <div className="row between">
              <div>
                <strong>{m.name}</strong>
                <div className="muted">{m.email}</div>
              </div>
              <span className={`badge ${m.joined ? "ok" : "low"}`}>{m.joined ? "Active" : "Not joined yet"}</span>
            </div>
            <div className="row" style={{ marginTop: 6 }}>
              {!m.joined && (
                <button className="btn ghost small" disabled={busy} onClick={() => resend(m)}>
                  New invite link
                </button>
              )}
              <button className="btn ghost small" onClick={() => remove(m)}>
                Remove
              </button>
            </div>
          </div>
        ))
      )}

      {invite && (
        <div className="notice" style={{ marginTop: 12 }}>
          <strong>Invite for {invite.name} is ready.</strong>
          <p style={{ margin: "6px 0" }}>
            This is a link, not an email. Send it to {invite.name} yourself. It works once, so don't share it with anyone else.
          </p>
          <div className="row stretch">
            <button className="btn grow" onClick={copy}>
              {copied ? "Copied" : "Copy message"}
            </button>
            <a className="btn ghost grow" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
              Share on WhatsApp
            </a>
          </div>
        </div>
      )}

      <form onSubmit={add} style={{ marginTop: 12 }}>
        <label htmlFor="st-name">Name</label>
        <input id="st-name" required placeholder="e.g. Chanda" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        <label htmlFor="st-email">Email</label>
        <input id="st-email" type="email" required placeholder="chanda@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
        {error && <div className="error">{error}</div>}
        <div style={{ height: 8 }} />
        <button className="btn full" disabled={busy || !name.trim() || !email.trim()}>
          {busy ? "Please wait…" : "Add staff member"}
        </button>
      </form>
    </div>
  );
}
