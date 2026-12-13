/** POST /api/admin/messages/read-all */
import { adminRoute } from '@/server/auth';
import { DEMO } from '@/server/config';
import { store } from '@/server/db';
import { json } from '@/server/http';

export const POST = adminRoute(async () => {
  if (!DEMO) await store.messages.readAll();
  return json({ ok: true });
});
