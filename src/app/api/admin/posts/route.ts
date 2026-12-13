/** POST /api/admin/posts (yeni kayıt) · PUT /api/admin/posts (toplu sıralama) */
import { collectionRoutes } from '@/server/handlers';

export const { POST, PUT } = collectionRoutes('posts');
