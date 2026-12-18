"use client";

import { AppProvider, useApp } from "@/components/AppProvider";
import { TabBar } from "@/components/TabBar";
import { HouseholdSetupView } from "@/views/HouseholdSetupView";
import { SignInView } from "@/views/SignInView";

function Gate({ children }: { children: React.ReactNode }) {
  const { status, error, list, toast, reload } = useApp();

  if (status === "loading") {
    return (
      <div className="splash" aria-label="Loading">
        <div className="spinner" />
      </div>
    );
  }
  if (status === "signed-out") return <SignInView />;
  if (status === "no-household") return <HouseholdSetupView />;
  if (status === "error") {
    return (
      <div className="empty" style={{ minHeight: "100dvh", justifyContent: "center" }}>
        <p className="t-title3">Couldn’t load your kitchen</p>
        <p className="t-subhead secondary">{error ?? "Check your connection."}</p>
        <button type="button" className="capsule glass tinted" style={{ marginTop: 12 }} onClick={reload}>Try again</button>
      </div>
    );
  }
  return (
    <>
      {children}
      <TabBar groceryBadge={list.toBuy.length} />
      {toast && <div className="toast glass" role="status">{toast}</div>}
    </>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <Gate>{children}</Gate>
    </AppProvider>
  );
}
