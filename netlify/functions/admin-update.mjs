import { json, supabase, verifySession, parseBody } from "./_shared.mjs";
const allowed = new Set(["Новая", "Одобрена", "Отклонена", "В плейлисте"]);
export default async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Метод не поддерживается" });
  try {
    if (!verifySession(event)) return json(401, { error: "Сессия истекла. Войди снова." });
    const data = parseBody(event);
    const id = Number(data?.id);
    const status = String(data?.status || "");
    if (!Number.isInteger(id) || id < 1 || !allowed.has(status)) {
      return json(400, { error: "Некорректный статус или номер заявки." });
    }
    await supabase(`track_requests?id=eq.${id}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ status })
    });
    return json(200, { ok: true });
  } catch (e) {
    console.error(e);
    return json(500, { error: "Не удалось обновить заявку." });
  }
};
