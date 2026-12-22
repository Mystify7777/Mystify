import "server-only";
import type { JWT } from "next-auth/jwt";
import type { NextAuthOptions, Session } from "next-auth";
import GitHub from "next-auth/providers/github";

// Verified against the connected Mystify7777 account. Login names can change.
const OWNER_ID = "80870997";

export function isOwner(provider: unknown, id: unknown) {
  return provider === "github" && id === OWNER_ID;
}

export function ownerAuth() {
  const {
    NEXTAUTH_SECRET: secret,
    NEXTAUTH_URL: origin,
    GITHUB_CLIENT_ID: clientId,
    GITHUB_CLIENT_SECRET: clientSecret,
  } = process.env;
  if (
    !secret ||
    secret.trim().length < 32 ||
    !clientId?.trim() ||
    !clientSecret?.trim() ||
    !origin
  )
    return null;
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return null;
  }
  const local =
    !process.env.VERCEL &&
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    url.origin !== origin.replace(/\/$/, "") ||
    (url.protocol !== "https:" && !(local && url.protocol === "http:"))
  )
    return null;
  return {
    secret,
    providers: [
      GitHub({
        clientId,
        clientSecret,
        authorization: { params: { scope: "" } },
        checks: ["state", "pkce"],
        userinfo: {
          url: "https://api.github.com/user",
          // Only the public profile is needed. Don't request private emails.
          async request({ client, tokens }) {
            return client.userinfo(tokens.access_token!);
          },
        },
        profile(profile) {
          return { id: String(profile.id) };
        },
      }),
    ],
    session: { strategy: "jwt", maxAge: 60 * 60 },
    pages: { signIn: "/owner", error: "/owner" },
    callbacks: {
      signIn({ account }) {
        return isOwner(account?.provider, account?.providerAccountId);
      },
      jwt({ account, token }) {
        // Never copy the provider credential or a client-supplied session update.
        return account
          ? {
              sub: account.providerAccountId,
              provider: account.provider,
              until: Date.now() + 3600000,
            }
          : token;
      },
      session({ session, token }: { session: Session; token: JWT }) {
        const valid =
          typeof token.until === "number" &&
          token.until > Date.now() &&
          isOwner(token.provider, token.sub);
        return { expires: session.expires, ownerId: valid ? token.sub : null };
      },
      redirect() {
        return url.origin + "/owner";
      },
    },
    logger: {
      error(code) {
        console.error("Owner authentication error", code);
      },
    },
  } satisfies NextAuthOptions;
}

export function ownerSession(session: unknown) {
  return (
    !!session &&
    typeof session === "object" &&
    "ownerId" in session &&
    session.ownerId === OWNER_ID
  );
}
