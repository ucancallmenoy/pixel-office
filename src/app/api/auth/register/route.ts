import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/server/prisma";
import { startSession } from "@/server/session";
import { credentialsSchema } from "@/shared/validation";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { username, password } = parsed.data;

  if (await prisma.account.findUnique({ where: { username } })) {
    return NextResponse.json({ error: "That username is taken" }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const account = await prisma.account.create({ data: { username, passwordHash } });
    await startSession(account.id, account.username);
    return NextResponse.json({ username: account.username, character: null });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "That username is taken" }, { status: 409 });
    }
    console.error("register failed", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}