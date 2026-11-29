"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { cacheShop } from "@/lib/data";
import { isNetworkError } from "@/lib/offline";
import { DEFAULT_VAT_RATE, excludingVat, vatIn } from "@/lib/vat";
import { money } from "@/lib/format";
import type { Shop } from "@/lib/types";

export default function VatCard({ shop }: { shop: Shop }) {
  const [on, setOn] = useState(!!shop.vat_rate);
  const [rate, setRate] = useState(String(shop.vat_rate ?? DEFAULT_VAT_RATE));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const r = Number(rate);
  const valid = !on || (r > 0 && r <= 100);

  async function save() {
    setBusy(true);
    setMsg("");
    setError("");
    const vat_rate = on ? Math.round(r * 100) / 100 : null;
    const { error: err } = await supabase.from("shops").update({ vat_rate }).eq("id", shop.id);
    if (err) {
      setError(isNetworkError(err) ? "No internet connection. Changing VAT needs internet." : err.message);
    } else {
      const next = { ...shop, vat_rate };
      await cacheShop(next);
      window.dispatchEvent(new CustomEvent("smartpos:shop", { detail: next }));
      setMsg(on ? `VAT ${vat_rate}% will show on receipts.` : "VAT is off.");
    }
    setBusy(false);
  }

  return (
    <div className="card">
      <h2>VAT</h2>
      <p className="muted">Turn this on if your business charges VAT. Your prices already include it, so totals don't change. Receipts and reports show how much of each sale is VAT.</p>
      <label className="option">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
        <strong>My prices include VAT</strong>
      </label>
      {on && (
        <>
          <label htmlFor="vat-rate">VAT rate (%)</label>
          <input id="vat-rate" type="number" inputMode="decimal" min="0.01" max="100" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} />
          {valid && r > 0 && (
            <p className="muted">
              Example: a K116.00 item is {money(excludingVat(116, r))} plus {money(vatIn(116, r))} VAT at {r}%.
            </p>
          )}
        </>
      )}
      {error && <div className="error">{error}</div>}
      {msg && <div className="notice">{msg}</div>}
      <div style={{ height: 8 }} />
      <button className="btn full" disabled={busy || !valid} onClick={save}>
        {busy ? "Saving…" : "Save VAT settings"}
      </button>
    </div>
  );
}
