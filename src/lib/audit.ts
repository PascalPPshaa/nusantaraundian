import { db } from "./db";
export async function audit(
  admin: string,
  action: string,
  targetId?: string,
  details?: unknown,
) {
  await db.query(
    "INSERT INTO audit_log(admin_username,action,target_id,details) VALUES(?,?,?,?)",
    [admin, action, targetId || null, details ? JSON.stringify(details) : null],
  );
}
