import crypto from "node:crypto";
import { json, env, signSession, cookie, parseBody } from "./_shared.mjs";

export default async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Метод не поддерживается" });
  const data = parseBody(event);
  if (!data) return json(400, { error: "Некорректные данные" });

  try {
    const expected = env("ADMIN_PASSWORD");
    const supplied = String(data.password || "");
    const a = Buffer.from(supplied);
    const b = Buffer.from(expected);
    const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    if (!valid) return json(401, { error: "Неверный пароль" });

    const maxAge = 60 * 60 * 8;
    const token = signSession({ exp: Date.now() + maxAge * 1000 });
    return json(200, { ok: true }, { "Set-Cookie": cookie(token, maxAge) });
  } catch (e) {
    console.error(e);
    return json(500, { error: "Панель пока не настроена на сервере." });
  }
};
