import React, { Suspense } from "react";
import { DriftDesk } from "@/components/DriftDesk";

export const dynamic = "force-dynamic";

export default function AppPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F6F7F9] text-sm text-slate-600">
          Loading Drift Live Desk...
        </div>
      }
    >
      <DriftDesk />
    </Suspense>
  );
}
