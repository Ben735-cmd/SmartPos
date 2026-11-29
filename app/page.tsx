"use client";

import { useState } from "react";
import AuthGate from "@/components/AuthGate";
import SellTab from "@/components/SellTab";
import ProductsTab from "@/components/ProductsTab";
import SalesTab from "@/components/SalesTab";
import ReportsTab from "@/components/ReportsTab";
import SettingsTab from "@/components/SettingsTab";
import StatusBar from "@/components/StatusBar";
import Icon from "@/components/Icons";

const TABS = [
  { id: "sell", label: "Sell", icon: "sell" },
  { id: "products", label: "Products", icon: "products" },
  { id: "sales", label: "Sales", icon: "sales" },
  { id: "reports", label: "Reports", icon: "reports" },
  { id: "settings", label: "Settings", icon: "settings" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const CASHIER_TABS: TabId[] = ["sell", "products", "settings"];

export default function Home() {
  const [tab, setTab] = useState<TabId>("sell");

  return (
    <AuthGate>
      {(shop, signOut) => {
        const tabs = shop.role === "cashier" ? TABS.filter((t) => CASHIER_TABS.includes(t.id)) : TABS;
        const active = tabs.some((t) => t.id === tab) ? tab : "sell";
        return (
        <>
          <div className="shell">
            <div className="topbar">
              <div className="brand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-mark.svg" fetchPriority="high" alt="SmartPOS" width={44} height={32} />
                <div>
                  <div className="name">{shop.name}</div>
                  <div className="sub">{shop.role === "cashier" && shop.staff_name ? `Signed in as ${shop.staff_name}` : "SmartPOS"}</div>
                </div>
              </div>
              <div className="row">
                <StatusBar />
              </div>
            </div>

            {/* Tabs stay mounted-by-key so each one refetches fresh data when opened. */}
            {active === "sell" && <SellTab key="sell" shop={shop} />}
            {active === "products" && <ProductsTab key="products" shop={shop} />}
            {active === "sales" && <SalesTab key="sales" shop={shop} />}
            {active === "reports" && <ReportsTab key="reports" shop={shop} />}
            {active === "settings" && <SettingsTab key="settings" shop={shop} onSignOut={signOut} />}
          </div>

          <nav className="tabs">
            {tabs.map((t) => (
              <button key={t.id} className={active === t.id ? "active" : ""} onClick={() => setTab(t.id)}>
                <span className="ico">
                  <Icon name={t.icon} />
                </span>
                {t.label}
              </button>
            ))}
          </nav>
        </>
        );
      }}
    </AuthGate>
  );
}
