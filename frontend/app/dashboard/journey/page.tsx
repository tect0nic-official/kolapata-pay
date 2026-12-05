"use client";

import PaymentJourney from "../../../components/PaymentJourney";
import { useHealth } from "../../../hooks/useHealth";
import { useIncidents } from "../../../hooks/useIncidents";

export default function JourneyPage() {
  const { incidents, refresh: refreshIncidents } = useIncidents();
  const { refresh: refreshHealth } = useHealth();
  const refresh = () => {
    refreshIncidents();
    refreshHealth();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Payment Journey</h1>
        <p className="mt-1 text-sm text-slate-500">
          Normal → error → AI fix — live, from the latest 30 incidents.
        </p>
      </div>
      <PaymentJourney incidents={incidents} onAction={refresh} />
    </div>
  );
}
