export type ExtraServiceId = "baby-seat" | "extra-driver" | "airport-meet";

export interface ExtraServiceOption {
  id: ExtraServiceId;
  label: string;
  helper: string;
  badge: string;
  whatsappText: string;
}

export const FREE_EXTRA_SERVICES: ExtraServiceOption[] = [
  {
    id: "baby-seat",
    label: "Bebek / Çocuk Koltuğu",
    helper: "Yaşa uygun oto koltuğu araca hazır edilir",
    badge: "Ücretsiz",
    whatsappText: "Bebek / Çocuk Koltuğu (Ücretsiz)",
  },
  {
    id: "extra-driver",
    label: "Ek Sürücü Tanımlama",
    helper: "23+ yaş ve 2 yıl ehliyet şartıyla sözleşmeye eklenir",
    badge: "Ücretsiz",
    whatsappText: "Ek Sürücü Tanımlama (Ücretsiz)",
  },
  {
    id: "airport-meet",
    label: "GZT Havalimanı Uçuş Karşılama",
    helper: "Rötar korumalı terminal çıkışı teslimat",
    badge: "Ücretsiz",
    whatsappText: "GZT Havalimanı Uçuş Karşılama (Ücretsiz)",
  },
];

export function formatSelectedExtraServices(ids?: ExtraServiceId[]): string[] {
  if (!ids || ids.length === 0) return [];
  const selectedSet = new Set(ids);
  return FREE_EXTRA_SERVICES.filter((item) => selectedSet.has(item.id)).map(
    (item) => item.whatsappText
  );
}
