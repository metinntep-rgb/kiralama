"use client";

import { createContext, useContext, useState } from "react";
import { Phone } from "lucide-react";
import type { PickupLocation, PublicSiteSettings, Vehicle } from "@/lib/types";
import {
  DEFAULT_INSURANCE_PACKAGE_ID,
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
    <div id="kasko-secimi" className="mt-4 scroll-mt-24 sm:mt-5">
      <InsurancePackageSelector
        value={selectedPackage}
        onChange={setSelectedPackage}
        variant="compact"
        showDetailsLink
      />
    </div>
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
  const waUrl = buildWhatsAppVehicleUrl(settings.whatsappNumber, vehicle, {
    insurancePackage: selectedPackage,
  });

  return (
    <div className="mt-4 space-y-2.5 sm:mt-5 sm:space-y-3">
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
