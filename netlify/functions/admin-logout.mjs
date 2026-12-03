import { json } from "./_shared.mjs";
export default async (event) => json(200, { ok: true }, {
  "Set-Cookie": "td_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
});
