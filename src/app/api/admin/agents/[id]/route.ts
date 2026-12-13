/** PUT · DELETE /api/admin/agents/:id */
import { collectionItemRoutes } from '@/server/handlers';

export const { PUT, DELETE } = collectionItemRoutes('agents');
