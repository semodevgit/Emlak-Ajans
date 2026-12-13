/** Bilinçli olarak istemciye gösterilebilen hata (status + Türkçe mesaj) */
export class HttpError extends Error {
  status: number;
  expose: boolean;
  constructor(status: number, message: string, opts: { cause?: unknown; expose?: boolean } = {}) {
    super(message, { cause: opts.cause });
    this.status = status;
    this.expose = opts.expose ?? status < 500;
  }
}

export const httpError = (status: number, message: string) => new HttpError(status, message);
