import { json, env, supabase, parseBody } from "./_shared.mjs";

export default async (event) => {
  if (event.httpMethod !== "POST") return json(405, { error: "Метод не поддерживается" });
  const data = parseBody(event);
  if (!data) return json(400, { error: "Некорректные данные" });

  // Honeypot: обычный посетитель это поле не видит.
  if (data.website) return json(200, { ok: true });

  const song_title = String(data.song_title || "").trim();
  const artist = String(data.artist || "").trim();
  const nickname = String(data.nickname || "").trim();
  const comment = String(data.comment || "").trim();

  if (!song_title || !artist) return json(400, { error: "Укажи название песни и исполнителя." });
  if (song_title.length > 150 || artist.length > 150 || nickname.length > 60 || comment.length > 500) {
    return json(400, { error: "Проверь длину заполненных полей." });
  }

  try {
    const rows = await supabase("track_requests", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify([{ song_title, artist, nickname: nickname || null, comment: comment || null }])
    });
    const requestId = rows?.[0]?.id;

    let telegramSent = false;
    try {
      const token = env("TELEGRAM_BOT_TOKEN");
      const chatId = env("TELEGRAM_CHAT_ID");
      const safe = s => String(s || "—").replace(/[<>]/g, "");
      const message =
        `🎵 Новая заявка TRACKDROP\\n\\n` +
        `🎧 Трек: ${safe(song_title)}\\n` +
        `👤 Исполнитель: ${safe(artist)}\\n` +
        `🪪 Имя/ник: ${safe(nickname)}\\n` +
        `💬 Комментарий: ${safe(comment)}\\n` +
        `🔢 Заявка №${requestId}`;
      const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: message })
      });
      telegramSent = tg.ok;
    } catch (e) {
      console.error("Telegram notification failed:", e.message);
    }

    return json(200, {
      ok: true,
      message: telegramSent
        ? "Заявка отправлена организаторам!"
        : "Заявка сохранена. Уведомление организаторам временно не отправлено."
    });
  } catch (e) {
    console.error(e);
    return json(500, { error: "Не удалось сохранить заявку. Попробуй позже." });
  }
};
