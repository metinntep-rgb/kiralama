import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const SESSION_COOKIE = "ozturk_panel_session";
const DEV_FALLBACK_SECRET = "ozturk-local-dev-only-secret-do-not-use-in-prod-32chars";
const MIN_SECRET_LENGTH = 32;

export class AdminConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminConfigError";
  }
}

function isProductionRuntime(): boolean {
  return Boolean(process.env.VERCEL) || process.env.NODE_ENV === "production";
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function getSecret(): Uint8Array {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= MIN_SECRET_LENGTH) {
    return new TextEncoder().encode(envSecret);
  }
  if (isProductionRuntime()) {
    throw new AdminConfigError(
      "Sunucu yapılandırması eksik: SESSION_SECRET en az 32 karakter olacak şekilde ortam değişkenlerine eklenmelidir."
    );
  }
  return new TextEncoder().encode(envSecret || DEV_FALLBACK_SECRET);
}

export function getAdminCredentials(): { username: string; password: string } {
  const username = process.env.ADMIN_USERNAME?.trim();
  const password = process.env.ADMIN_PASSWORD?.trim();

  if (isProductionRuntime()) {
    if (!password) {
      throw new AdminConfigError(
        "Sunucu yapılandırması eksik: ADMIN_PASSWORD ortam değişkeni tanımlanmalıdır."
      );
    }
    return {
      username: username || "admin",
      password,
    };
  }

  return {
    username: username || "admin",
    password: password || "ozturk2727",
  };
}

export function verifyAdminCredentials(
  username: string,
  password: string
): boolean {
  const creds = getAdminCredentials();
  const userOk = timingSafeStringEqual(username.trim(), creds.username);
  const passOk = timingSafeStringEqual(password, creds.password);
  return userOk && passOk;
}

export async function createAdminSession(username: string): Promise<string> {
  return new SignJWT({ sub: username, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyAdminToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return false;
  return verifyAdminToken(token);
}

export const ADMIN_COOKIE_NAME = SESSION_COOKIE;
