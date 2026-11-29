"use client";

import { money, formatTime } from "@/lib/format";
import { excludingVat, vatIn } from "@/lib/vat";
import { PAYMENT_LABELS, type Sale, type Shop } from "@/lib/types";

export function receiptText(shop: Shop, sale: Sale): string {
  const lines: string[] = [];
  lines.push(shop.name);
  lines.push(`Receipt ${sale.receipt_no}`);
  lines.push(formatTime(sale.created_at));
  if (sale.cashier_name) lines.push(`Served by ${sale.cashier_name}`);
  lines.push("--------------------------");
  for (const it of sale.sale_items ?? []) {
    lines.push(`${it.quantity} x ${it.product_name}  ${money(it.quantity * it.unit_price)}`);
  }
  lines.push("--------------------------");
  if (sale.vat_rate) {
    lines.push(`Subtotal (excl. VAT) ${money(excludingVat(sale.total, sale.vat_rate))}`);
    lines.push(`VAT ${sale.vat_rate}% ${money(vatIn(sale.total, sale.vat_rate))}`);
  }
  lines.push(`TOTAL ${money(sale.total)}`);
  if (sale.payment_method === "cash" && sale.amount_received != null) {
    lines.push(`Received ${money(sale.amount_received)}`);
    lines.push(`Change ${money(Math.round((sale.amount_received - sale.total) * 100) / 100)}`);
  }
  lines.push(
    `Paid: ${PAYMENT_LABELS[sale.payment_method]}${sale.payment_reference ? " (" + sale.payment_reference + ")" : ""}`
  );
  if (sale.status === "refunded") lines.push("** REFUNDED **");
  lines.push("Thank you!");
  return lines.join("\n");
}

export default function Receipt({ shop, sale, onClose }: { shop: Shop; sale: Sale; onClose: () => void }) {
  async function share() {
    const text = receiptText(shop, sale);
    if (navigator.share) {
      try {
        await navigator.share({ title: `Receipt ${sale.receipt_no}`, text });
        return;
      } catch {
        /* user cancelled */
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="receipt paper" onClick={(e) => e.stopPropagation()}>
        <div className="center">
          <strong>{shop.name}</strong>
          <div>Receipt {sale.receipt_no}</div>
          <div className="muted">{formatTime(sale.created_at)}</div>
          {sale.cashier_name && <div className="muted">Served by {sale.cashier_name}</div>}
        </div>
        <hr />
        {(sale.sale_items ?? []).map((it) => (
          <div className="line" key={it.id}>
            <span>
              {it.quantity} x {it.product_name}
            </span>
            <span>{money(it.quantity * it.unit_price)}</span>
          </div>
        ))}
        <hr />
        {sale.vat_rate ? (
          <>
            <div className="line">
              <span>Subtotal (excl. VAT)</span>
              <span>{money(excludingVat(sale.total, sale.vat_rate))}</span>
            </div>
            <div className="line">
              <span>VAT {sale.vat_rate}%</span>
              <span>{money(vatIn(sale.total, sale.vat_rate))}</span>
            </div>
          </>
        ) : null}
        <div className="line">
          <strong>TOTAL</strong>
          <strong>{money(sale.total)}</strong>
        </div>
        {sale.payment_method === "cash" && sale.amount_received != null && (
          <>
            <div className="line">
              <span>Received</span>
              <span>{money(sale.amount_received)}</span>
            </div>
            <div className="line">
              <span>Change</span>
              <span>{money(Math.round((sale.amount_received - sale.total) * 100) / 100)}</span>
            </div>
          </>
        )}
        <div className="muted">
          Paid: {PAYMENT_LABELS[sale.payment_method]}
          {sale.payment_reference ? ` (${sale.payment_reference})` : ""}
        </div>
        {sale.status === "refunded" && <div className="error center">REFUNDED</div>}
        <p className="center" style={{ marginTop: 12 }}>
          Thank you!
        </p>
        <div className="row no-print" style={{ marginTop: 12 }}>
          <button className="btn ghost grow" onClick={share}>
            Share
          </button>
          <button className="btn ghost grow" onClick={() => window.print()}>
            Print
          </button>
          <button className="btn grow" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
