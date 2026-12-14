// מעביר אירועי Mixpanel דרך הדומיין של האתר עצמו (first-party proxy).
// דפדפנים, חוסמי פרסומות ו-DNS פרטי חוסמים לעיתים בקשות ישירות ל-mixpanel.com/track.
// ההקלטה (record) ממשיכה לצאת ישירות ל-Mixpanel ולא עוברת כאן.
export const dynamic = "force-dynamic";

const UPSTREAM = "https://api-js.mixpanel.com/track/";

function clientIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : req.headers.get("x-real-ip") || "").trim();
}

/** מוסיף לכל אירוע את כתובת ה-IP של המשתמש, כדי ש-Mixpanel ימקם לפי המשתמש ולא לפי השרת. */
function withIp(raw: string | null, ip: string): string | null {
  if (!raw || !ip) return raw;
  let json: string;
  let wasBase64 = false;
  try {
    JSON.parse(raw);
    json = raw;
  } catch {
    json = Buffer.from(raw, "base64").toString("utf8");
    wasBase64 = true;
  }
  try {
    const parsed = JSON.parse(json);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    for (const e of list) if (e && e.properties && e.properties.ip === undefined) e.properties.ip = ip;
    const out = JSON.stringify(parsed);
    return wasBase64 ? Buffer.from(out, "utf8").toString("base64") : out;
  } catch {
    return raw; // לא מצליח לפענח: מעביר כמו שהוא
  }
}

async function forward(req: Request, body: URLSearchParams) {
  const qs = new URL(req.url).search;
  const res = await fetch(UPSTREAM + qs, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  return new Response(await res.text(), {
    status: res.status,
    headers: { "Content-Type": res.headers.get("content-type") || "application/json", "Cache-Control": "no-store" },
  });
}

export async function POST(req: Request) {
  const body = new URLSearchParams(await req.text());
  const data = withIp(body.get("data"), clientIp(req));
  if (data) body.set("data", data);
  return forward(req, body);
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const body = new URLSearchParams();
  const data = withIp(params.get("data"), clientIp(req));
  if (data) body.set("data", data);
  return forward(req, body);
}
