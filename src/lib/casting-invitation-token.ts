import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { getJwtSecretKey } from "@/lib/auth-secret";

const ISSUER = "eleve-casting";
const AUDIENCE = "casting-invitation";

/** No built-in expiry: the reply-by date and invite key on the record decide whether a link still works. */
export function createInvitationToken(candidateId: string, inviteKey: string): Promise<string> {
  return new SignJWT({ candidateId, inviteKey })
    .setProtectedHeader({ alg: "HS256" }).setIssuer(ISSUER).setAudience(AUDIENCE)
    .sign(getJwtSecretKey());
}

export async function readInvitationToken(token: string): Promise<{ candidateId: string; inviteKey: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), { issuer: ISSUER, audience: AUDIENCE });
    const { candidateId, inviteKey } = payload;
    return typeof candidateId === "string" && typeof inviteKey === "string" && inviteKey ? { candidateId, inviteKey } : null;
  } catch {
    return null;
  }
}
