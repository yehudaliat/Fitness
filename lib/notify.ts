// התראה על הגשה חדשה דרך ntfy.sh. שם הנושא נשמר רק במשתנה הסביבה NTFY_TOPIC.
// ההודעה כוללת רק r ואת התרגיל מהרשימה: בלי שם, בלי פרטי קשר ובלי תיאור הכאב.
// כל כישלון נבלע: ההתראה לעולם לא חוסמת או מכשילה את שמירת ההגשה.

export async function notifyNewSubmission(r: string, exercise: string) {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return;
  try {
    const res = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: "POST",
      body: `הגשה חדשה: r=${r}, ${exercise}`,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("ntfy notification failed:", res.status);
  } catch (err) {
    console.error("ntfy notification failed:", (err as Error)?.name ?? "error");
  }
}
