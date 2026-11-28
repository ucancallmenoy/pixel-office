import { cookies } from "next/headers";
import { COOKIE_NAME, SESSION_SECONDS, signSession, verifySession } from "./token";

export async function getSession() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  return token ? verifySession(token) : null;
}

export async function startSession(userId: string, username: string) {
  const token = await signSession(userId, username);
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    // secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE_NAME);
}