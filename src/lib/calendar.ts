export const WEEKDAYS = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pa"];

export const TIME_SLOTS = [
  "00:00", "00:30", "01:00", "01:30", "02:00", "02:30", "03:00", "03:30",
  "04:00", "04:30", "05:00", "05:30", "06:00", "06:30", "07:00", "07:30",
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30",
  "20:00", "20:30", "21:00", "21:30", "22:00", "22:30", "23:00", "23:30",
];

export const DROP_DESTINATIONS = [
  { label: "Diyarbakır Merkez", type: "city" as const },
  { label: "Diyarbakır Havalimanı", type: "airport" as const },
  { label: "Mardin Merkez", type: "city" as const },
  { label: "Mardin Havalimanı", type: "airport" as const },
  { label: "Şanlıurfa Merkez", type: "city" as const },
  { label: "Şanlıurfa GAP Havalimanı", type: "airport" as const },
  { label: "Kahramanmaraş Merkez", type: "city" as const },
  { label: "Kahramanmaraş Havalimanı", type: "airport" as const },
  { label: "Adana Merkez", type: "city" as const },
  { label: "Çukurova Uluslararası Havalimanı", type: "airport" as const },
  { label: "Kilis Merkez", type: "city" as const },
  { label: "Adıyaman Merkez", type: "city" as const },
  { label: "Adıyaman Havalimanı", type: "airport" as const },
  { label: "Hatay (Antakya / İskenderun)", type: "city" as const },
  { label: "Malatya Merkez", type: "city" as const },
  { label: "Malatya Havalimanı", type: "airport" as const },
  { label: "Osmaniye Merkez", type: "city" as const },
];

export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toLocalIsoDate(d);
}

export function getDefaultRentalDates(now = new Date()) {
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const returnDay = new Date(now);
  returnDay.setDate(now.getDate() + 4);
  return {
    todayIso: toLocalIsoDate(now),
    startIso: toLocalIsoDate(tomorrow),
    endIso: toLocalIsoDate(returnDay),
  };
}

export function getMonthGrid(year: number, monthIndex: number) {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: Array<{ iso: string; day: number } | null> = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthIndex, d);
    cells.push({ iso: toLocalIsoDate(dt), day: d });
  }
  return cells;
}
