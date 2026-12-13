/** POST /api/admin/listings (yeni kayıt) · PUT /api/admin/listings (toplu sıralama) */
import { collectionRoutes } from '@/server/handlers';

export const { POST, PUT } = collectionRoutes('listings');
