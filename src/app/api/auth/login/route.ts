import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { sign } from "@/lib/auth";
export async function POST(req: Request) {
  const { username, password } = await req.json();
  const [r] = await db.query<any[]>("SELECT * FROM admin WHERE username=?", [
    username,
  ]);
  if (!r[0] || !(await bcrypt.compare(password, r[0].password_hash)))
    return NextResponse.json({ error: "Login gagal" }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set("admin_session", await sign(username), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 28800,
    path: "/",
  });
  return res;
}
