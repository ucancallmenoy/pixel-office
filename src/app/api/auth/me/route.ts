import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";
import { getSession } from "@/server/session";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const account = await prisma.account.findUnique({ where: { id: session.userId } });
  if (!account) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  return NextResponse.json({ username: account.username, character: account.character });
}