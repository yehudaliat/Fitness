import { put } from "@vercel/blob";
import { after, NextResponse } from "next/server";
import { notifyNewLead } from "@/lib/notify";
import { isValidRef } from "@/lib/ref";
import { isPhoneValid } from "@/lib/phone";
import type { Lead } from "@/lib/types";

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

/** "אין לך סרטון עכשיו?": שם וטלפון בלבד, בלי סרטון. נשמר כקובץ פרטי. */
export async function POST(request: Request) {
  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  const name = clean(data.name, 80);
  const phone = clean(data.phone, 30);
  const r = isValidRef(data.r) ? data.r : "none";

  if (!name || !isPhoneValid(phone)) {
    return NextResponse.json({ error: "missing fields" }, { status: 400 });
  }

  const createdAt = new Date().toISOString();
  const id = `${createdAt.replace(/[:.]/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
  const lead: Lead = { id, createdAt, r, name, phone };

  await put(`leads/${id}.json`, JSON.stringify(lead), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
  });

  // רק אחרי שהפנייה נשמרה. רץ אחרי שהתשובה נשלחה, ולא משפיע עליה גם אם נכשל.
  after(() => notifyNewLead(r));

  return NextResponse.json({ ok: true });
}
