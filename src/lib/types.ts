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
  year?: number;
  category: VehicleCategory;
  transmission: TransmissionType;
  fuel: FuelType;
  seats: number;
  doors: number;
  luggage: number;
  minAge: number;
  minLicenseYears?: number;
  deposit: number;
  dailyPrice: number;
  weeklyDailyPrice: number;
  monthlyDailyPrice: number;
  kmLimitText?: string;
  insuranceInfo?: string;
  extraDriverPolicy?: string;
  fuelPolicy?: string;
  cancellationPolicy?: string;
  seoTitle?: string;
  seoDescription?: string;
  imageAlt?: string;
  imageUrl: string;
  gallery?: string[];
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

export type SeoContentFormat = "Rehber" | "Bilgi" | "Nasıl Yapılır" | "Haber";

export type SeoCoverStyle =
  | "Foto"
  | "Editoryal"
  | "İnfografik"
  | "Vektör"
  | "Minimal";

export type SeoTopicStatus =
  | "pool"
  | "queued"
  | "generating"
  | "pending_approval"
  | "published";

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoScoreCheckItem {
  id: string;
  label: string;
  passed: boolean;
  points: number;
  maxPoints: number;
  tip?: string;
}

export interface SeoScoreReport {
  score: number;
  wordCount: number;
  headingCount: number;
  faqCount: number;
  checks: SeoScoreCheckItem[];
}

export interface SeoTopicItem {
  id: string;
  title: string;
  focusKeyword: string;
  secondaryKeywords?: string[];
  format: SeoContentFormat;
  category: PostCategory;
  language: string;
  coverStyle: SeoCoverStyle;
  targetWordCount: number;
  estimatedVolume: number;
  cpcStrength: 1 | 2 | 3 | 4 | 5;
  searchIntent: "Bilgilendirici" | "Ticari" | "Yerel" | "Karşılaştırma";
  status: SeoTopicStatus;
  scheduledDate?: string;
  isCustomKeyword?: boolean;
  generatedPostId?: string;
  seoScore?: number;
  source?: "seed" | "ai" | "audit" | "custom";
  notes?: string;
  createdAt: string;
}

export interface SeoAuditCheck {
  id: string;
  category:
    | "Meta & Başlık"
    | "Teknik & İndeks"
    | "Yapısal Veri & AEO"
    | "İçerik & Görsel"
    | "Sitemap & Çakışma";
  label: string;
  status: "pass" | "warn" | "fail";
  detail: string;
  fixInstruction: string;
  weight: number;
}

export interface SeoSitemapDuplicate {
  title: string;
  urls: string[];
}

export interface SeoBrandProfile {
  detectedSector: string;
  brandTone: string;
  targetAudience: string;
  summary: string;
}

export interface SeoSuggestedTopic {
  title: string;
  focusKeyword: string;
  format: SeoContentFormat;
  category: PostCategory;
  estimatedVolume: number;
  cpcStrength: 1 | 2 | 3 | 4 | 5;
  rationale: string;
}

export interface SeoSiteAuditReport {
  id: string;
  url: string;
  mode: "self" | "url";
  language: string;
  checkedAt: string;
  overallScore: number;
  httpStatus: number;
  responseTimeMs: number;
  sitemapUrlCount: number;
  duplicateTitles: SeoSitemapDuplicate[];
  checks: SeoAuditCheck[];
  brandProfile: SeoBrandProfile;
  suggestedTopics: SeoSuggestedTopic[];
}

export interface SeoRankSnapshot {
  id: string;
  keyword: string;
  targetDomain: string;
  position: number | null;
  topCompetitor?: string;
  checkedAt: string;
  source: "serper" | "manual";
}

export interface SeoGscQueryRow {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface SeoGscSnapshot {
  syncedAt: string;
  dateRangeLabel: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  topQueries: SeoGscQueryRow[];
}

export interface SeoCronLogEntry {
  id: string;
  ranAt: string;
  trigger: "cron" | "manual";
  status: "ok" | "skipped" | "error";
  summary: string;
  generatedPostId?: string;
  refilledCount?: number;
  scheduledCount?: number;
  indexNowOk?: boolean;
  webhookOk?: boolean;
  telegramOk?: boolean;
}

export interface SeoContentGapItem {
  title: string;
  focusKeyword: string;
  format: SeoContentFormat;
  category: PostCategory;
  estimatedVolume: number;
  cpcStrength: 1 | 2 | 3 | 4 | 5;
  competitorExample?: string;
  reason: string;
}

export interface SeoContentGapReport {
  id: string;
  competitorUrl: string;
  language: string;
  analyzedAt: string;
  competitorUrlCount: number;
  gaps: SeoContentGapItem[];
}

export interface SeoAutopilotConfig {
  autoPublish: boolean;
  approvalMode: boolean;
  defaultLanguage: string;
  enabledLanguages: string[];
  defaultCoverStyle: SeoCoverStyle;
  publishFrequencyDays: number;
  targetDomain: string;
  brandVoicePrompt: string;
  autoRefillQueue: boolean;
  minQueueThreshold: number;
  autoSchedulePool: boolean;
  enableInternalLinking: boolean;
  enableIndexNow: boolean;
  indexNowKey: string;
  enableWebhookPublish: boolean;
  webhookUrl?: string;
  enableTelegramNotify: boolean;
  telegramChatId?: string;
  lastCronRunAt?: string;
  lastCronSummary?: string;
}

export interface SeoNotFoundEntry {
  path: string;
  hits: number;
  firstSeenAt: string;
  lastSeenAt: string;
  suggestedTarget: string;
  resolved?: boolean;
}

export interface SeoRedirectRule {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: 301 | 308;
  isActive: boolean;
  hits: number;
  createdAt: string;
}

export interface SeoAutopilotStore {
  config: SeoAutopilotConfig;
  topics: SeoTopicItem[];
  audits: SeoSiteAuditReport[];
  rankHistory: SeoRankSnapshot[];
  gscSnapshot: SeoGscSnapshot | null;
  cronLogs: SeoCronLogEntry[];
  contentGaps: SeoContentGapReport[];
  notFoundLogs: SeoNotFoundEntry[];
  redirects: SeoRedirectRule[];
}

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
  focusKeyword?: string;
  format?: SeoContentFormat;
  language?: string;
  coverStyle?: SeoCoverStyle;
  coverAlt?: string;
  infographicImage?: string;
  infographicAlt?: string;
  faqs?: SeoFaqItem[];
  seoScore?: number;
  approvalStatus?: "published" | "pending_approval" | "draft";
  sourceTopicId?: string;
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

export type LegalPageKey =
  | "kvkk"
  | "gizlilik"
  | "cerez"
  | "kiralama-kosullari"
  | "iptal-iade"
  | "sigorta-kasko"
  | "on-bilgilendirme";

export interface LegalPageContent {
  key: LegalPageKey;
  slug: string;
  title: string;
  summary: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
}

export interface VisitSession {
  sessionId: string;
  startedAt: string;
  lastActiveAt: string;
  durationSec: number;
  entryPage: string;
  exitPage: string;
  pagesVisited: string[];
  referrer: string;
  device: "Mobil" | "Masaüstü";
  ctaClicks: number;
  lastCtaLabel?: string;
}

export interface AnalyticsStore {
  totalPageViews: number;
  totalCtaClicks: number;
  sessions: VisitSession[];
}

export interface WelcomePopup {
  isActive: boolean;
  badgeText: string;
  title: string;
  message: string;
  imageUrl: string;
  ctaLabel: string;
  ctaHref: string;
  showOncePerSession: boolean;
}

export interface SiteSettings {
  companyName: string;
  legalEntityName: string;
  taxOfficeAndNo: string;
  mersisOrTradeNo: string;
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
  noPrepaymentTitle: string;
  noPrepaymentText: string;
  googlePlacesApiKey: string;
  googlePlaceId: string;
  geminiApiKey: string;
  serperApiKey?: string;
  gscSiteUrl?: string;
  gscAccessToken?: string;
  telegramBotToken?: string;
  seoWebhookSecret?: string;
  ga4MeasurementId: string;
  googleAdsId?: string;
  googleAdsWhatsappSendTo?: string;
  googleAdsPhoneSendTo?: string;
  googleSiteVerification: string;
  lastReviewsSyncAt: string;
  updatedAt: string;
}

export type PublicSiteSettings = Omit<
  SiteSettings,
  | "geminiApiKey"
  | "googlePlacesApiKey"
  | "serperApiKey"
  | "gscAccessToken"
  | "telegramBotToken"
  | "seoWebhookSecret"
>;

export interface SiteStore {
  vehicles: Vehicle[];
  locations: PickupLocation[];
  transfers: TransferRoute[];
  campaigns: Campaign[];
  posts: BlogPost[];
  announcements: Announcement[];
  welcomePopup: WelcomePopup;
  reviews: Review[];
  faqs: FaqItem[];
  pages: Record<PageKey, PageContent>;
  legalPages: Record<LegalPageKey, LegalPageContent>;
  analytics: AnalyticsStore;
  seoAutopilot: SeoAutopilotStore;
  settings: SiteSettings;
}

export interface PublicSiteStore extends Omit<SiteStore, "settings"> {
  settings: PublicSiteSettings;
}

export type CollectionKey = keyof SiteStore;
