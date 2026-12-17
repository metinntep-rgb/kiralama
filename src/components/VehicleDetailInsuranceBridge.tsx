"use client";

import { createContext, useContext, useState } from "react";
import { Phone, ShieldCheck } from "lucide-react";
import type { PickupLocation, PublicSiteSettings, Vehicle } from "@/lib/types";
import {
  DEFAULT_INSURANCE_PACKAGE_ID,
  getInsurancePackage,
  type InsurancePackageId,
} from "@/lib/insurance-packages";
import { buildWhatsAppVehicleUrl } from "@/lib/pricing";
import { InsurancePackageSelector } from "@/components/InsurancePackageSelector";
import { VehicleReserveInlineButton } from "@/components/VehicleReserveInlineButton";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

interface InsuranceSelectionContextValue {
  selectedPackage: InsurancePackageId;
  setSelectedPackage: (next: InsurancePackageId) => void;
}

const InsuranceSelectionContext =
  createContext<InsuranceSelectionContextValue | null>(null);

export function VehicleInsuranceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [selectedPackage, setSelectedPackage] = useState<InsurancePackageId>(
    DEFAULT_INSURANCE_PACKAGE_ID
  );

  return (
    <InsuranceSelectionContext.Provider
      value={{ selectedPackage, setSelectedPackage }}
    >
      {children}
    </InsuranceSelectionContext.Provider>
  );
}

function useInsuranceSelection() {
  const ctx = useContext(InsuranceSelectionContext);
  if (!ctx) {
    throw new Error(
      "useInsuranceSelection must be used inside VehicleInsuranceProvider"
    );
  }
  return ctx;
}

export function VehicleDetailInsuranceSection() {
  const { selectedPackage, setSelectedPackage } = useInsuranceSelection();
  return (
    <InsurancePackageSelector
      value={selectedPackage}
      onChange={setSelectedPackage}
      variant="cards"
      showDetailsLink
    />
  );
}

interface VehicleDetailBookingActionsProps {
  vehicle: Vehicle;
  locations: PickupLocation[];
  settings: PublicSiteSettings;
}

export function VehicleDetailBookingActions({
  vehicle,
  locations,
  settings,
}: VehicleDetailBookingActionsProps) {
  const { selectedPackage } = useInsuranceSelection();
  const activePkg = getInsurancePackage(selectedPackage);
  const waUrl = buildWhatsAppVehicleUrl(settings.whatsappNumber, vehicle, {
    insurancePackage: selectedPackage,
  });

  return (
    <div className="mt-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs">
        <span className="flex items-center gap-1.5 font-bold text-zinc-700">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF5F00]" />
          <span>Seçili Güvence:</span>
          <span className="font-extrabold text-[#111317]">
            {activePkg.name}
          </span>
        </span>
        <a
          href="#kasko-secimi"
          className="font-extrabold text-[#C44200] hover:underline"
        >
          Değiştir ↓
        </a>
      </div>

      <VehicleReserveInlineButton
        vehicle={vehicle}
        locations={locations}
        settings={settings}
        initialInsurancePackage={selectedPackage}
      />
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] text-sm font-extrabold text-white transition hover:bg-[#166534]"
      >
        <WhatsAppIcon className="h-4 w-4" />
        <span>Doğrudan WhatsApp ile Yaz</span>
      </a>
      <a
        href={`tel:+${settings.phoneRaw}`}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white text-sm font-extrabold text-[#111317] transition hover:border-[#C44200] hover:text-[#C44200]"
      >
        <Phone className="h-4 w-4 text-[#FF5F00]" />
        <span>Hemen Ara: {settings.phoneDisplay}</span>
      </a>
    </div>
  );
}
