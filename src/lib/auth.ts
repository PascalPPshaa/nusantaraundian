import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
const key = () =>
  new TextEncoder().encode(process.env.JWT_SECRET || "dev-secret-change-me");
export async function sign(user: string) {
  return new SignJWT({ user })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("8h")
    .sign(key());
}
export async function currentAdmin() {
  try {
    const c = await cookies();
    const p = await jwtVerify(c.get("admin_session")?.value || "", key());
    return String(p.payload.user);
  } catch {
    return null;
  }
}
export async function isAdmin() {
  return !!(await currentAdmin());
}
