/** Bilinmeyen /api/* uçları → 404 JSON */
import { json } from '@/server/http';

const notFound = () => json({ error: 'Bulunamadı.' }, { status: 404 });
export { notFound as GET, notFound as POST, notFound as PUT, notFound as PATCH, notFound as DELETE };
