// זמני, לבדיקה בלבד, רק ב-Preview. לא ממוזג ל-main.
export const dynamic = "force-dynamic";

export async function GET() {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return Response.json({ ok: false, error: "NTFY_TOPIC is not set" });
  const res = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
    method: "POST",
    body: "הודעת בדיקה: התראות על הגשות חדשות פועלות",
    signal: AbortSignal.timeout(5000),
  });
  const body = await res.json().catch(() => null);
  return Response.json({ ok: res.ok, status: res.status, topicLength: topic.length, id: body?.id, time: body?.time });
}
