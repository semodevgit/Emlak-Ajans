/** PUT · DELETE /api/admin/listings/:id */
import { collectionItemRoutes } from '@/server/handlers';

export const { PUT, DELETE } = collectionItemRoutes('listings');
