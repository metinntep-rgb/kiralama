export type VehicleCategory =
  | "Ekonomik"
  | "Orta Sınıf"
  | "Üst Sınıf"
  | "SUV"
  | "Ticari / MPV"
  | "Lüks";

export type TransmissionType = "Manuel" | "Otomatik";
export type FuelType = "Benzin" | "Dizel" | "Hibrit" | "Elektrik";

export interface Vehicle {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: VehicleCategory;
  transmission: TransmissionType;
  fuel: FuelType;
  seats: number;
  doors: number;
  luggage: number;
  minAge: number;
  deposit: number;
  dailyPrice: number;
  weeklyDailyPrice: number;
  monthlyDailyPrice: number;
  imageUrl: string;
  features: string[];
  description: string;
  isFeatured: boolean;
  isAvailable: boolean;
  sortOrder: number;
  updatedAt: string;
}

export type LocationType = "airport" | "city" | "hub";

export interface PickupLocation {
  id: string;
  name: string;
  shortName: string;
  type: LocationType;
  address: string;
  workingHours: string;
  deliveryNote: string;
  isActive: boolean;
  sortOrder: number;
}

export type TransferServiceType = "drop" | "vip-transfer";

export interface TransferRoute {
  id: string;
  fromCity: string;
  toCity: string;
  serviceType: TransferServiceType;
  distanceKm: number;
  durationText: string;
  fee: number;
  notes: string;
  isActive: boolean;
  sortOrder: number;
}

export interface Campaign {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  badgeText: string;
  description: string;
  imageUrl: string;
  validUntil: string;
  isActive: boolean;
  sortOrder: number;
}

export type PostCategory =
  | "Haberler"
  | "Gaziantep Rehberi"
  | "Araç Kiralama İpuçları"
  | "Duyuru";

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: PostCategory;
  coverImage: string;
  seoTitle: string;
  seoDescription: string;
  publishedAt: string;
  isPublished: boolean;
  author: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  ctaLabel: string;
  ctaHref: string;
  placement: "top-bar" | "hero-banner";
  isActive: boolean;
  startsAt: string;
  endsAt: string;
}

export interface Review {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  relativeTime: string;
  publishedAt: string;
  locationTag: string;
  source: "google_sync" | "manual";
  isFeatured: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  isActive: boolean;
}

export type PageKey =
  | "home"
  | "fleet"
  | "airport"
  | "transfer"
  | "campaigns"
  | "blog"
  | "about"
  | "contact";

export interface PageContent {
  key: PageKey;
  label: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  body: string;
  seoTitle: string;
  seoDescription: string;
  bannerImage: string;
}

export interface SiteSettings {
  companyName: string;
  tagline: string;
  phoneDisplay: string;
  phoneRaw: string;
  whatsappNumber: string;
  email: string;
  address: string;
  workingHours: string;
  googleMapsUrl: string;
  googleRating: number;
  googleReviewCount: number;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  googlePlacesApiKey: string;
  googlePlaceId: string;
  geminiApiKey: string;
  lastReviewsSyncAt: string;
  updatedAt: string;
}

export interface SiteStore {
  vehicles: Vehicle[];
  locations: PickupLocation[];
  transfers: TransferRoute[];
  campaigns: Campaign[];
  posts: BlogPost[];
  announcements: Announcement[];
  reviews: Review[];
  faqs: FaqItem[];
  pages: Record<PageKey, PageContent>;
  settings: SiteSettings;
}

export type CollectionKey = keyof SiteStore;
