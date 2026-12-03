import crypto from "node:crypto";

export function json(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}

export function env(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Не настроена переменная окружения ${name}`);
  return value;
}

export function signSession(payload) {
  const secret = env("ADMIN_SESSION_SECRET");
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifySession(request) {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookiePart = cookieHeader.split(";").map(x => x.trim()).find(x => x.startsWith("td_session="));
  if (!cookiePart) return false;

  const token = cookiePart.slice("td_session=".length);
  const [encoded, supplied] = token.split(".");
  if (!encoded || !supplied) return false;

  const expected = crypto.createHmac("sha256", env("ADMIN_SESSION_SECRET"))
    .update(encoded).digest("base64url");

  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    return payload.exp > Date.now();
  } catch {
    return false;
  }
}

export function cookie(value, maxAge) {
  return `td_session=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}

export async function supabase(path, options = {}) {
  const url = env("SUPABASE_URL").replace(/\/$/, "");
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Supabase error ${response.status}: ${body.slice(0, 400)}`);
  return body ? JSON.parse(body) : null;
}

export async function parseBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
