import type { Message, MediaFile } from '@/types/domain';

/** Tarayıcının görseli doğrudan depoya yüklemesi için imzalı adres */
export interface SignedUpload {
  url: string;
  uploadUrl: string;
  /** R2: ham PUT + imzaya dahil başlıklar. Yoksa Supabase FormData yüklemesi. */
  method?: 'PUT';
  headers?: Record<string, string>;
}

export interface UploadRequest { name: string; type: string; size: number }

/**
 * Depolama sürücüsü sözleşmesi. İki uygulaması var:
 *  - remote: Emlak-Veritabani API'si (Vercel OIDC ya da DATA_API_KEY ile)
 *  - file:   yerel data/*.json + public/uploads (geliştirme, demo)
 */
export interface Store {
  kind: 'remote' | 'file';
  readOnly: boolean;
  /** Yerel yüklemelerin klasörü (yalnız file) */
  uploadDir?: string;
  /** publicBase: yeni yüklemelerin deposu · mediaBases: görsel bulunabilecek tüm depolar */
  meta: { publicBase?: string; mediaBases?: string[] };

  loadDocs(names: readonly string[]): Promise<Record<string, unknown>>;
  saveDoc(name: string, value: unknown): Promise<unknown>;
  saveDocs(docs: Record<string, unknown>): Promise<unknown>;

  messages: {
    list(): Promise<Message[]>;
    add(m: Message): Promise<Message | undefined>;
    update(id: string, patch: Partial<Message>): Promise<Message | null | undefined>;
    readAll(): Promise<unknown>;
    remove(id: string): Promise<unknown>;
    replaceAll(list: Message[]): Promise<unknown>;
  };

  media: {
    list(): Promise<MediaFile[]>;
    remove(url: string): Promise<unknown>;
    sign?(files: UploadRequest[], caps: string[]): Promise<SignedUpload[]>;
  };
}
