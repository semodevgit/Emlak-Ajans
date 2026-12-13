/* ============================================================
   Panel formlarının tanım dili
   Bir ekran, alanlarını veri olarak tanımlar; Editor onları çizer.
   { k: 'yol.ile.anahtar', l: 'Etiket', t: 'tür', w: 2|3|4, h: ipucu, … }
   ============================================================ */
import type { ReactNode } from 'react';

/** Formun düzenlediği nesne. Alanlar ekrana göre değiştiği için gevşek tiplidir. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Obj = Record<string, any>;

/** Nesneyi değiştirmeden günceller (her zaman en güncel değer üzerinden) */
export type Update = (fn: (o: Obj) => Obj) => void;

export type Option = string | number | [value: string | number, label: string];

export type FieldType =
  | 'text' | 'email' | 'url' | 'date' | 'tel' | 'link' | 'datalist'
  | 'number' | 'money' | 'textarea' | 'inline' | 'md' | 'lines'
  | 'select' | 'check' | 'color' | 'icon'
  | 'image' | 'images' | 'coords' | 'list' | 'sep' | 'custom';

export interface FieldDef {
  /** Nesnedeki yol ("home.intro.title") */
  k?: string;
  l?: string;
  t?: FieldType;
  /** Genişlik: yoksa tam satır · 2 = yarım · 3 = üçte bir · 4 = üçte iki */
  w?: 2 | 3 | 4;
  h?: ReactNode;
  ph?: string;
  req?: boolean;
  max?: number;
  min?: number;
  step?: number;
  rows?: number;
  /** Kutunun sağındaki birim (m², TL…) */
  suf?: string;
  /** Salt okunur */
  ro?: boolean;
  /** check: anahtarın yanındaki yazı */
  text?: string;
  /** select: boş seçenek yazısı */
  empty?: string;
  o?: Option[] | ((obj: Obj) => Option[]);
  show?(obj: Obj): boolean;
  /** Değer değişince nesnenin başka alanlarını da düzeltmek için (ör. ilçe → mahalle) */
  onSet?(value: unknown, obj: Obj): Obj;
  /* coords */
  lat?: string;
  lng?: string;
  /* list */
  f?: FieldDef[];
  flat?: boolean;
  fixed?: boolean;
  item?: string;
  add?: string;
  /** Öğeler hep açık */
  open?: boolean;
  title?(it: Obj, i: number): string;
  thumb?(it: Obj): string | undefined;
  new?(arr: Obj[]): Obj;
  delWarn?(it: Obj): ReactNode;
  /* custom */
  render?(obj: Obj, update: Update): ReactNode;
}

export interface Section {
  title: string;
  icon?: string;
  desc?: ReactNode;
  /** Başlangıçta kapalı */
  collapsed?: boolean;
  fields: FieldDef[];
}

/** save bir nesne dönerse form o nesneyle yeniden kurulur (sunucu veriyi dönüştürdüyse) */
export type SaveFn = (work: Obj) => Promise<void | Obj>;
