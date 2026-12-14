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

  const paths = Object.fromEntries(ANGLES.map(({ key }) => [key, clean(raw[key], 300)])) as Record<Angle, string>;

  if (
    !ANGLES.every(({ key }) => paths[key].startsWith("videos/")) ||
    !(EXERCISES as readonly string[]).includes(exercise) ||
    (exercise === "אחר" && !exerciseOther) ||
    !load || !pain || !name || !contact ||
    data.consent !== true
  ) {
    return NextResponse.json({ error: "missing fields" }, { status: 400 });
  }

  // מוודא ששלושת הסרטונים באמת הועלו
  const videos = {} as Record<Angle, SubmissionVideo>;
  try {
    await Promise.all(
      ANGLES.map(async ({ key }) => {
        const meta = await head(paths[key]);
        videos[key] = { pathname: paths[key], size: meta.size };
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
