/* Panelin /api/admin/data ile aldığı veri (ham: marka değişkenleri doldurulmamış) */
import type { Agent, Content, Listing, Location, Message, Post, Settings, Theme } from './domain';

export interface AdminEnv {
  /** local: sunucuya yükleme (yerel/demo) · direct: tarayıcıdan doğrudan depoya */
  uploadMode: 'local' | 'direct';
  storage: 'remote' | 'file';
  demo: boolean;
  tokens: Record<string, string>;
  /** Yeni yüklemelerin deposu (R2 / Supabase kökü) */
  mediaBase: string;
}

export interface AdminData {
  settings: Settings & { theme: Theme };
  content: Content;
  locations: Location[];
  agents: Agent[];
  listings: Listing[];
  posts: Post[];
  messages: Message[];
  defaults: { theme: Theme };
  email: string;
  env: AdminEnv;
}

/** Giriş ekranı ve yan menü için marka bilgisi (sunucu verir) */
export interface AdminBrand {
  siteName: string;
  logo?: Settings['logo'];
  loginImage?: string;
  loginTitle?: string;
  loginText?: string;
  demo?: { email: string; password: string } | null;
}
