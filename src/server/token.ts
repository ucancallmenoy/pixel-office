import { SignJWT, jwtVerify } from "jose";

export const COOKIE_NAME = "pw_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

export interface SessionPayload {
  userId: string;
  username: string;
}

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error("JWT_SECRET must be set in .env (32+ characters)");
  return new TextEncoder().encode(s);
}

export function signSession(userId: string, username: string) {
  return new SignJWT({ username })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.username !== "string") return null;
    return { userId: payload.sub, username: payload.username };
  } catch {
    return null;
  }
}