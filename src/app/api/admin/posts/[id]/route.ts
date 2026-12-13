/** PUT · DELETE /api/admin/posts/:id */
import { collectionItemRoutes } from '@/server/handlers';

export const { PUT, DELETE } = collectionItemRoutes('posts');
