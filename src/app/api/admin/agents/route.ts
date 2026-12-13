/** POST /api/admin/agents (yeni kayıt) · PUT /api/admin/agents (toplu sıralama) */
import { collectionRoutes } from '@/server/handlers';

export const { POST, PUT } = collectionRoutes('agents');
