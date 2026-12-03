import { json, supabase, verifySession } from "./_shared.mjs";
export default async (event) => {
  if (event.httpMethod !== "GET") return json(405, { error: "Метод не поддерживается" });
  try {
    if (!verifySession(event)) return json(401, { error: "Нужно войти в панель заново." });
    const rows = await supabase("track_requests?select=id,song_title,artist,nickname,comment,status,created_at&order=created_at.desc&limit=300");
    return json(200, { ok: true, requests: rows || [] });
  } catch (e) {
    console.error(e);
    return json(500, { error: "Не удалось загрузить заявки." });
  }
};
