/* ============================================================
   Alan modeli: veri servisinde (Emlak-Veritabani) her site için
   tutulan JSON belgelerinin şekilleri. Belge adları DOC_NAMES'te.
   Alanlar isteğe bağlıdır: eski kurulumlarda eksik olabilirler.
   ============================================================ */

export interface Theme {
  font: string;
  navy: string; navy2: string; band: string;
  red: string; redD: string;
  text: string; ink: string; muted: string; line: string; soft: string;
  blueSoft: string; blue: string; link: string; btnBlue: string;
  lime: string; purple: string; purple2: string;
  wa: string;
}

export interface Logo { bold?: string; rest?: string; image?: string; imageInverse?: string }
export interface Phone { number: string }
export interface Contact {
  phones?: Phone[];
  callLabel?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  hours?: string;
  license?: string;
  mapLat?: number | string;
  mapLng?: number | string;
}
export interface SocialLink { type: string; url: string }
export interface MenuItem { label: string; href: string; children?: MenuItem[] }
export interface MobileButton { label: string; href: string; style?: 'red' | 'ghost' }
export interface ListingStatus { key: string; label: string; suffix?: string }
export interface ListingType { key: string; label: string; isLand?: boolean }

export interface Settings {
  siteName: string;
  city?: string;
  domain?: string;
  logo?: Logo;
  favicon?: string;
  seo?: { title?: string; description?: string };
  theme?: Partial<Theme>;
  contact?: Contact;
  social?: SocialLink[];
  header?: { allListingsLabel?: string; showValueTab?: boolean; valueTabTop?: string; valueTabText?: string; valueTabLink?: string };
  menu?: MenuItem[];
  mobileButtons?: MobileButton[];
  footer?: { slogan?: string; licenseText?: string; addressTitle?: string; phonesTitle?: string; socialTitle?: string; copyright?: string };
  whatsappButton?: { show?: boolean; title?: string; text?: string };
  admin?: { loginImage?: string; loginTitle?: string; loginText?: string };
  statuses?: ListingStatus[];
  types?: ListingType[];
  options?: Record<string, string[]>;
  currency?: string;
  /** Marka geçiş sürümü (src/server/brand.ts). Sunucu yönetir. */
  _brandV?: number;
}

/* ---------- Sayfa içerikleri (content belgesi) ---------- */
export interface HomeContent {
  slides?: { img?: string; text?: string }[];
  slideInterval?: number;
  tiles?: { icon?: string; label?: string; href?: string }[];
  choiceLabel?: string;
  intro?: { title?: string; text?: string; linkLabel?: string; linkHref?: string };
  pagesTitle?: string; pagesButton?: string; pagesButtonHref?: string;
  featuredPages?: { label?: string; href?: string }[];
  featuredTitle?: string; featuredCount?: number;
  newsTitle?: string; servicesTitle?: string; services?: string[];
  servicesLinkLabel?: string; servicesLinkHref?: string;
}
interface Pill { pill?: string; title?: string }
export interface KurumsalContent {
  bandTitle?: string;
  hero?: Pill & { text?: string; stats?: { value?: string; suffix?: string; label?: string; noCount?: boolean }[] };
  about?: Pill & { text?: string; boxPill?: string; boxTitle?: string; boxText?: string };
  why?: Pill & { cards?: { emoji?: string; title?: string; text?: string }[] };
  regions?: Pill & { text?: string; items?: { name?: string; text?: string; href?: string }[] };
  vm?: Pill & { visionLabel?: string; vision?: string; missionLabel?: string; mission?: string };
  faq?: Pill & { items?: { q?: string; a?: string }[] };
  kunye?: { title?: string; rows?: { k?: string; v?: string }[] };
  cta?: { title?: string; text?: string; btn1Label?: string; btn1Href?: string; btn2Label?: string; btn2Href?: string };
}
export interface ListingsPageContent {
  titleAll?: string; titleFiltered?: string; perPage?: number;
  resultText?: string; emptyText?: string; alert?: string; seoTitle?: string; seoText?: string;
}
export interface ListingPageContent {
  contactLine?: string; recentTitle?: string; videoTitle?: string; videoText?: string; similarTitle?: string;
}
export interface BlogContent { bandTitle?: string; asideTitle?: string; ctaLabel?: string; ctaHref?: string }
export interface Factor { label: string; k: number }
export interface ValuationContent {
  bandTitle?: string; body?: string;
  formTitle?: string; formText?: string; buttonLabel?: string; resultLabel?: string; resultNote?: string;
  ctaLabel?: string; ctaHref?: string;
  spread?: number; ageFactor?: number; minAgeFactor?: number;
  types?: Factor[]; floors?: Factor[];
}
export interface ContactPageContent {
  bandTitle?: string; infoTitle?: string; formTitle?: string; successText?: string;
  topics?: { key: string; text: string }[];
  kvkkLabel?: string; kvkkTitle?: string; kvkkText?: string;
  messageModalTitle?: string; messageModalText?: string; messageSuccess?: string;
}
export interface Content {
  home?: HomeContent;
  kurumsal?: KurumsalContent;
  ilanlar?: ListingsPageContent;
  ilan?: ListingPageContent;
  sektorden?: BlogContent;
  degerleme?: ValuationContent;
  iletisim?: ContactPageContent;
}

/* ---------- Koleksiyonlar ---------- */
export interface Listing {
  id: number;
  title: string;
  /** Durum anahtarı (settings.statuses) */
  d: string;
  /** Tür anahtarı (settings.types) */
  t: string;
  sub?: string;
  ilce: string;
  mah?: string;
  price: number;
  m2: number;
  net?: number;
  oda?: string;
  kat?: string;
  katlar?: number;
  yas?: number;
  isinma?: string;
  durum?: string;
  tapu?: string;
  imar?: string;
  emsal?: string;
  ada?: string;
  date: string;
  lat?: number | '';
  lng?: number | '';
  /** Danışman id */
  ag?: number | '';
  imgs: string[];
  head?: string;
  desc?: string;
  feats: string[];
  ozel: string[];
  video?: string;
  active?: boolean;
  featured?: boolean;
}
export interface Post {
  id: number;
  slug: string;
  title: string;
  date: string;
  published?: boolean;
  img?: string;
  ex?: string;
  body?: string;
}
export interface Agent { id: number; name: string; phone?: string; mail?: string; photo?: string; title?: string }
export interface Location { name: string; m2Price?: number; neighborhoods?: string[] }

export type MessageType = 'iletisim' | 'ilan' | 'video' | 'degerleme';
export interface Message {
  id: string;
  type: MessageType;
  name: string;
  phone?: string;
  email?: string;
  message: string;
  listingId?: number | null;
  listingTitle?: string;
  extra?: string;
  note?: string;
  read?: boolean;
  date: string;
}

/** Yönetici hesabı (scrypt). Ziyaretçiye asla gönderilmez. */
export interface AdminRecord { email: string; salt: string; hash: string; envFp?: string }

/** Bir sitenin bütün belgeleri */
export interface Db {
  settings: Settings;
  content: Content;
  locations: Location[];
  agents: Agent[];
  listings: Listing[];
  posts: Post[];
  admin: AdminRecord;
}
export type DocName = keyof Db;

/** Ziyaretçiye giden veri: marka değişkenleri doldurulmuş, yalnız yayındakiler */
export interface PublicData {
  settings: Settings & { theme: Theme };
  content: Content;
  locations: Location[];
  agents: Agent[];
  listings: Listing[];
  posts: Post[];
}

/** Medya kütüphanesi kaydı: bir fotoğrafın boyut sürümleri tek kayıtta */
export interface MediaFile { url: string; thumb?: string; size: number; mtime: number; variants?: boolean; used?: number }
