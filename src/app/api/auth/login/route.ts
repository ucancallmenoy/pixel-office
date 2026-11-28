import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/server/prisma";
import { startSession } from "@/server/session";
import { loginSchema } from "@/shared/validation";

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid username or password" }, { status: 400 });
  }
  const { username, password } = parsed.data;

  const account = await prisma.account.findUnique({ where: { username } });
  const ok = await bcrypt.compare(password, account?.passwordHash ?? DUMMY_HASH);
  if (!account || !ok) {
    return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
  }

  await startSession(account.id, account.username);
  return NextResponse.json({ username: account.username, character: account.character });
}