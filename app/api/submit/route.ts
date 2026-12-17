import { head, put } from "@vercel/blob";
import { after, NextResponse } from "next/server";
import { ANGLES, EXERCISES, type Angle } from "@/lib/exercises";
import { isValidRef } from "@/lib/ref";
import type { Submission, SubmissionVideo } from "@/lib/types";
import { notifyNewSubmission } from "@/lib/notify";

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

export async function POST(request: Request) {
  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  const raw = (data.videos ?? {}) as Record<string, unknown>;
  const exercise = clean(data.exercise, 40);
  const exerciseOther = exercise === "אחר" ? clean(data.exerciseOther, 60) : "";
  const load = clean(data.load, 120);
  const pain = clean(data.pain, 500);
  const name = clean(data.name, 80);
  const contact = clean(data.contact, 120);
  const r = isValidRef(data.r) ? data.r : "none";

  // לפחות זווית אחת חובה, השאר לא חובה. נתיב ריק = הזווית לא הועלתה.
  const given = ANGLES.map(({ key }) => ({ key, path: clean(raw[key], 300) })).filter((v) => v.path);

  if (
    given.length === 0 ||
    !given.every((v) => v.path.startsWith("videos/")) ||
    !(EXERCISES as readonly string[]).includes(exercise) ||
    (exercise === "אחר" && !exerciseOther) ||
    !load || !pain || !name || !contact ||
    data.consent !== true
  ) {
    return NextResponse.json({ error: "missing fields" }, { status: 400 });
  }

  // מוודא שהסרטונים שנשלחו באמת הועלו
  const videos: Partial<Record<Angle, SubmissionVideo>> = {};
  try {
    await Promise.all(
      given.map(async ({ key, path }) => {
        const meta = await head(path);
        videos[key] = { pathname: path, size: meta.size };
      }),
    );
  } catch {
    return NextResponse.json({ error: "video not found" }, { status: 400 });
  }

  const createdAt = new Date().toISOString();
  const id = `${createdAt.replace(/[:.]/g, "-")}-${Math.random().toString(36).slice(2, 8)}`;
  const submission: Submission = { id, createdAt, r, videos, exercise, exerciseOther, load, pain, name, contact };

  await put(`submissions/${id}.json`, JSON.stringify(submission), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
  });

  // רק אחרי שההגשה נשמרה. רץ אחרי שהתשובה נשלחה, ולא משפיע עליה גם אם נכשל.
  after(() => notifyNewSubmission(r, exercise));

  return NextResponse.json({ ok: true });
}
