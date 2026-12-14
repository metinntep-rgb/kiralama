"use client";

import { useState } from "react";
import { CalendarCheck } from "lucide-react";
import type { PickupLocation, PublicSiteSettings, Vehicle } from "@/lib/types";
import { VehicleReserveModal } from "@/components/VehicleReserveModal";

interface VehicleReserveInlineButtonProps {
  vehicle: Vehicle;
  locations: PickupLocation[];
  settings: PublicSiteSettings;
}

export function VehicleReserveInlineButton({
  vehicle,
  locations,
  settings,
}: VehicleReserveInlineButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FF5F00] text-sm font-extrabold text-white shadow-sm transition hover:bg-[#E55300]"
      >
        <CalendarCheck className="h-5 w-5" />
        <span>Rezervasyon Yap</span>
      </button>

      {open && (
        <VehicleReserveModal
          vehicle={vehicle}
          locations={locations}
          settings={settings}
          initialQuery={{}}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
