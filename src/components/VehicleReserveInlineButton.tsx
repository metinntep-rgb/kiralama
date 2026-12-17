"use client";

import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import type { InsurancePackageId } from "@/lib/insurance-packages";
import type { PickupLocation, PublicSiteSettings, Vehicle } from "@/lib/types";
import { VehicleReserveModal } from "@/components/VehicleReserveModal";

interface VehicleReserveInlineButtonProps {
  vehicle: Vehicle;
  locations: PickupLocation[];
  settings: PublicSiteSettings;
  initialInsurancePackage?: InsurancePackageId;
}

export function VehicleReserveInlineButton({
  vehicle,
  locations,
  settings,
  initialInsurancePackage,
}: VehicleReserveInlineButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#C44200] text-sm font-extrabold text-white shadow-sm transition hover:bg-[#A63600]"
      >
        <CalendarCheck className="h-5 w-5" />
        <span>Rezervasyon Yap</span>
      </button>

      {open && (
        <VehicleReserveModal
          vehicle={vehicle}
          locations={locations}
          settings={settings}
          initialQuery={
            initialInsurancePackage
              ? { insurancePackage: initialInsurancePackage }
              : {}
          }
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
