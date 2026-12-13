/** GET /api/admin/me — oturum açık mı? */
import { isAdmin } from '@/server/auth';
import { getDb } from '@/server/db';
import { json, route } from '@/server/http';

export const GET = route(async req => {
  const db = await getDb({ fresh: true });
  return json(isAdmin(req, db) ? { loggedIn: true, email: db.admin.email } : { loggedIn: false });
});
