"use client";

import { useEffect, useRef, useState } from "react";
import AccessibilityDialog from "./AccessibilityDialog";
import LeadBox from "./LeadBox";
import { upload } from "@vercel/blob/client";
import { getRef } from "@/lib/ref";
import { initAnalytics, toMb, track } from "@/lib/analytics";
import { ANGLES, EXERCISES, MAX_VIDEO_BYTES, type Angle } from "@/lib/exercises";

const FORM_STARTED_KEY = "mp_form_started";

function videoContentType(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (file.type === "video/mp4" || ext === "mp4") return "video/mp4";
  if (file.type === "video/quicktime" || ext === "mov") return "video/quicktime";
  return null;
}

function isContactValid(v: string) {
  const s = v.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return true;
  return s.replace(/\D/g, "").length >= 9;
}

type Props = { hasExample: boolean; poster?: string };

type Slot = {
  file: File | null;
  status: "idle" | "uploading" | "done" | "error";
  pct: number;
  pathname?: string;
  fileError?: string;
};

const emptySlot: Slot = { file: null, status: "idle", pct: 0 };
const initialSlots = (): Record<Angle, Slot> => ({ side: { ...emptySlot }, front: { ...emptySlot }, back: { ...emptySlot } });

export default function Landing({ hasExample, poster }: Props) {
  const exampleTracked = useRef(false);
  const formStarted = useRef(false);

  const [slots, setSlots] = useState<Record<Angle, Slot>>(initialSlots);
  // עותק מסונכרן, כדי שהפונקציות האסינכרוניות יראו את המצב העדכני
  const slotsRef = useRef(slots);
  const setSlot = (angle: Angle, patch: Partial<Slot>) => {
    slotsRef.current = { ...slotsRef.current, [angle]: { ...slotsRef.current[angle], ...patch } };
    setSlots(slotsRef.current);
  };
  /** מחליף את כל מצב הזווית (בלי לשמור שדות קודמים, כמו הודעת שגיאה ישנה) */
  const replaceSlot = (angle: Angle, slot: Slot) => {
    slotsRef.current = { ...slotsRef.current, [angle]: slot };
    setSlots(slotsRef.current);
  };
  const [exercise, setExercise] = useState("");
  const [exerciseOther, setExerciseOther] = useState("");
  const isOther = exercise === "אחר";
  const [load, setLoad] = useState("");
  const [pain, setPain] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sentAngles, setSentAngles] = useState(0);

  useEffect(() => {
    initAnalytics();
    try {
      formStarted.current = sessionStorage.getItem(FORM_STARTED_KEY) === "1";
    } catch {}
  }, []);

  // פעם אחת בכל ביקור (נשמר ב-sessionStorage, כך שגם רענון לא שולח שוב)
  const onFormFocus = () => {
    if (formStarted.current) return;
    formStarted.current = true;
    try {
      sessionStorage.setItem(FORM_STARTED_KEY, "1");
    } catch {}
    track("Form Started");
  };

  const onExampleOpened = () => {
    if (exampleTracked.current) return;
    exampleTracked.current = true;
    track("Example Opened");
  };

  const onFile = (angle: Angle) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setError("");
    const f = e.target.files?.[0];
    e.target.value = ""; // מאפשר לבחור שוב את אותו קובץ
    if (!f) return;

    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    track("Video Selected", { file_size_mb: toMb(f.size), file_type: f.type || ext || "unknown", angle });

    if (!videoContentType(f)) {
      return replaceSlot(angle, { ...emptySlot, fileError: "אפשר להעלות רק סרטון בפורמט MP4 או MOV." });
    }
    if (f.size > MAX_VIDEO_BYTES) {
      return replaceSlot(angle, { ...emptySlot, fileError: "הסרטון גדול מ-100MB. צלמו \u20663–5\u2069 חזרות בלבד, או קצרו את הסרטון." /* ‏\u2066…\u2069 שומר על הסדר 3–5 */ });
    }
    // קובץ חדש מחליף את הקודם, גם אם הקודם כבר עלה, ומנקה הודעת שגיאה קודמת של אותה זווית
    replaceSlot(angle, { ...emptySlot, file: f });
  };

  /** מעלה קובץ אחד ישירות ל-Blob. מחזיר true אם הצליח. */
  const uploadOne = async (angle: Angle): Promise<boolean> => {
    const f = slotsRef.current[angle].file;
    if (!f) return false;
    const contentType = videoContentType(f)!;
    const ext = contentType === "video/mp4" ? "mp4" : "mov";

    track("Upload Started", { exercise, angle });
    setSlot(angle, { status: "uploading", pct: 0 });
    try {
      const blob = await upload(`videos/r${getRef()}/${Date.now()}-${angle}.${ext}`, f, {
        access: "private",
        handleUploadUrl: "/api/upload",
        contentType,
        multipart: f.size > 8 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => {
          if (slotsRef.current[angle].file === f) setSlot(angle, { pct: Math.round(percentage) });
        },
      });
      if (slotsRef.current[angle].file !== f) return false; // הקובץ הוחלף בינתיים
      setSlot(angle, { status: "done", pct: 100, pathname: blob.pathname });
      track("Upload Completed", { file_size_mb: toMb(f.size), angle });
      return true;
    } catch (err) {
      console.error(err);
      track("Upload Failed", {
        error: String((err as Error)?.message ?? err).slice(0, 200),
        file_size_mb: toMb(f.size),
        angle,
      });
      setSlot(angle, { status: "error" });
      return false;
    }
  };

  /** כל הסרטונים שנבחרו עלו (לפחות אחד) */
  const allDone = () => {
    const chosen = ANGLES.filter(({ key }) => !!slotsRef.current[key].file);
    return chosen.length > 0 && chosen.every(({ key }) => slotsRef.current[key].status === "done");
  };

  /** שומר את ההגשה, אחרי שכל הסרטונים שנבחרו עלו */
  const saveSubmission = async () => {
    const uploaded = ANGLES.filter(({ key }) => slotsRef.current[key].status === "done").map(({ key }) => key);
    const videos = Object.fromEntries(uploaded.map((key) => [key, slotsRef.current[key].pathname]));
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videos,
          exercise,
          exerciseOther: isOther ? exerciseOther : "",
          load,
          pain,
          name,
          contact,
          consent,
          r: getRef(),
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      track("Form Submitted", {
        exercise,
        has_pain_text: pain.trim().length > 0,
        has_load_text: load.trim().length > 0,
        angles_uploaded: uploaded,
      });
      setSentAngles(uploaded.length);
      setSent(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      console.error(err);
      setError("משהו השתבש בשליחה. נסו שוב בעוד רגע.");
    }
  };

  const failedMessage = "אחד הסרטונים לא עלה. הסרטונים שכבר עלו נשמרו. לחצו \"נסה שוב\" ליד הסרטון שנכשל.";

  const validateFields = () => {
    if (!exercise) return "בחרו תרגיל.";
    if (isOther && !exerciseOther.trim()) return "כתבו איזה תרגיל.";
    if (!load.trim()) return "כתבו משקל, סטים וחזרות.";
    if (!pain.trim()) return "כתבו מה הפציעה או הכאב.";
    if (!name.trim()) return "כתבו את השם שלכם.";
    if (!isContactValid(contact)) return "השאירו מספר ווטסאפ או כתובת מייל תקינה.";
    if (!consent) return "צריך לסמן את התיבה לפני השליחה.";
    return "";
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!anyChosen) return setError("צריך לבחור לפחות סרטון אחד.");
    const msg = validateFields();
    if (msg) return setError(msg);

    setSending(true);
    // אחד אחרי השני: בטלפון זה יציב יותר מהעלאה מקבילה. קבצים שכבר עלו מדולגים.
    for (const { key } of ANGLES) {
      if (slotsRef.current[key].file && slotsRef.current[key].status !== "done") await uploadOne(key);
    }
    if (allDone()) await saveSubmission();
    else setError(failedMessage);
    setSending(false);
  };

  const retry = async (angle: Angle) => {
    setError("");
    setSending(true);
    const ok = await uploadOne(angle);
    if (ok && allDone()) {
      const msg = validateFields();
      if (msg) setError(msg);
      else await saveSubmission();
    } else if (!ok) {
      setError(failedMessage);
    }
    setSending(false);
  };

  const anyChosen = ANGLES.some(({ key }) => !!slots[key].file);
  const uploadingNow = ANGLES.some(({ key }) => slots[key].status === "uploading");

  if (sent) {
    return (
      <>
        <main className="wrap done">
          <div className="mark" aria-hidden>✓</div>
          <h1>קיבלנו.</h1>
          <p className="lead">
            {sentAngles === ANGLES.length ? "המשוב יישלח תוך 24 שעות." : "ניצור איתך קשר תוך 24 שעות."}
          </p>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <main className="wrap">
        {/* 1. אזור עליון */}
        <section>
          <h1>להתקדם בלי להחמיר את הפציעה</h1>
          <p className="lead">
            מאמן או בדיקה מבוססת AI עוברים על הטכניקה שלך, בהתאם לפציעה, ואומרים לך מה לשנות בסט הבא ואם להעלות משקל.
          </p>
          <blockquote className="quote">
            <p>"מה שרואים מהצד שונה לגמרי ממה שאתה רואה מהנקודה שלך"</p>
            <footer>– מתאמן כוח</footer>
          </blockquote>
          <ol className="steps">
            <li><span className="num">1</span><span className="step-text">מצלמים סט אחד, אפילו מזווית אחת</span></li>
            <li><span className="num">2</span><span className="step-text">כותבים מה כואב</span></li>
            <li><span className="num">3</span><span className="step-text">מקבלים משוב ומה הצעד הבא תוך 24 שעות</span></li>
          </ol>
          <p className="free">הבדיקה הראשונה חינם</p>
          <a href="#send" className="btn" onClick={() => track("CTA Clicked")}>לשליחת סרטון</a>
        </section>

        {/* 2. דוגמה אמיתית */}
        <section>
          <h2>כך נראה משוב</h2>
          <p className="example-caption" id="example-caption">דוגמה למשוב ממאמן · סקוואט, בלטים בעמוד השדרה</p>
          {hasExample ? (
            <video
              className="example"
              src="/example-feedback.mp4"
              poster={poster}
              controls
              playsInline
              muted
              preload="metadata"
              aria-labelledby="example-caption"
              aria-describedby="example-feedback-text"
              onPlay={onExampleOpened}
            />
          ) : (
            <div className="example-missing">סרטון הדוגמה יופיע כאן</div>
          )}
          {/* המשוב מהסרטון גם בטקסט: חלופה נגישה וקריאה בטלפון */}
          <div className="feedback" id="example-feedback-text">
            <div>
              <h3>מה ראיתי</h3>
              <p>
                הברך הימנית קורסת פנימה. העקב מתרומם מהרצפה ובסיס העמידה הולך לאיבוד. האגן נוטה קדימה יותר
                מדי, הגב מקושת ו&quot;נשבר&quot;, והירידה לא בקו ישר.
              </p>
            </div>
            <div>
              <h3>למה זה חשוב לפציעה</h3>
              <p>הנטייה קדימה והגב שנשבר מעבירים לחץ לעמוד השדרה, בדיוק לאזור הבלטים.</p>
            </div>
            <div>
              <h3>מה לשנות בסט הבא</h3>
              <ol className="hebrew-list">
                <li>
                  לדחוף ברכיים החוצה בכיוון כפות הרגליים, לשמור על יציבה של הברכיים, לרדת לאט יותר (ממליץ עם
                  גומיה מתחת לברך), ולעצור למטה לשנייה לפני העלייה.
                </li>
                <li>לשמור על כף רגל מלאה על הרצפה: אמצע כף הרגל, לא עקב ולא כריות.</li>
                <li>
                  ללמוד לבצע <span lang="en" dir="ltr">brace</span> כמו שצריך: הוצאת הצלעות קדימה וגלגול הישבן
                  קדימה לא מאפשרים לייצר לחץ באזור הבטן ולשמור על הגב.
                </li>
              </ol>
            </div>
            <div>
              <h3>משקל</h3>
              <p>להוריד. לחזור לסקוואט עם משקולת יד ולעבוד על הדגשים.</p>
            </div>
          </div>
        </section>

        {/* 3. טופס */}
        <section id="send">
          <h2>שליחת סרטון לבדיקה</h2>
          <LeadBox />
          <div className="howto">
            <strong>איך מצלמים:</strong>
            <ul className="bullet-list">
              <li>סרטון אחד מספיק. הכי טוב מהצד: הטלפון בגובה המותניים, כ-<span className="range" dir="ltr">2–3</span> מטר ממך, וכל הגוף בפריים. רוצה משוב מלא יותר? אפשר להוסיף גם מלפנים ומאחור.</li>
              <li><span className="range" dir="ltr">3–5</span> חזרות בכל סרטון, במשקל הרגיל.</li>
              <li>הטלפון יציב (על ספסל או מדף), במרחק <span className="range" dir="ltr">2–3</span> מטרים.</li>
              <li>כל הגוף בפריים.</li>
              <li>לפני הסט, צלמו חזרה אחת ובדקו שרואים את כפות הרגליים ואת הראש.</li>
              <li>פינה שקטה או שעה פחות עמוסה. אף אחד לא שם לב.</li>
              <li>את הסרטונים רואים רק המאמן או כלי <span className="nowrap">ה-AI.</span></li>
            </ul>
          </div>
          <form onSubmit={onSubmit} onFocusCapture={onFormFocus} noValidate>
            <p className="hint angles-note">חובה סרטון אחד לפחות. שתי הזוויות האחרות לא חובה, אבל עוזרות.</p>
            {ANGLES.map(({ key, label }) => {
              const slot = slots[key];
              const id = `video-${key}`;
              return (
                <div className="field" key={key}>
                  <span className="label">סרטון {label}</span>
                  <div className={`file-box${slot.status === "done" ? " is-done" : ""}`}>
                    <input
                      id={id}
                      className="sr-only rr-ignore"
                      type="file"
                      accept="video/mp4,video/quicktime,.mp4,.mov"
                      onChange={onFile(key)}
                      disabled={sending}
                    />
                    <label htmlFor={id} className={`file-btn${sending ? " is-disabled" : ""}`}>
                      {slot.file ? "החלפת סרטון" : "בחירת סרטון"}
                    </label>
                    {/* mp-block / rr-ignore: שם הקובץ לא נכנס להקלטת המסך */}
                    {slot.file && <p className="file-name mp-block">{slot.file.name} · {toMb(slot.file.size)}MB</p>}
                    {slot.fileError && <p className="error" role="alert">{slot.fileError}</p>}
                    {slot.status === "uploading" && (
                      <>
                        <div className="progress" aria-hidden><span style={{ width: `${slot.pct}%` }} /></div>
                        <p className="progress-text" aria-live="polite">מעלה… {slot.pct}%</p>
                      </>
                    )}
                    {slot.status === "done" && <p className="progress-text ok">הועלה ✓</p>}
                    {slot.status === "error" && (
                      <div className="retry-row">
                        <p className="error" role="alert">ההעלאה נכשלה.</p>
                        <button type="button" className="retry-btn" onClick={() => retry(key)} disabled={sending}>
                          נסה שוב
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <p className="hint" style={{ marginTop: -10 }}>סט אחד, <span className="range" dir="ltr">10–30</span> שניות</p>
            <p className="hint" style={{ marginTop: -10 }}>מצלמת הטלפון, MP4 או MOV, עד 100MB לכל סרטון.</p>

            <div className="field">
              <label htmlFor="exercise">תרגיל</label>
              <select id="exercise" required aria-required="true" value={exercise} onChange={(e) => setExercise(e.target.value)}>
                <option value="" disabled>בחירת תרגיל</option>
                {EXERCISES.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </div>

            {isOther && (
              <div className="field">
                <label htmlFor="exercise-other">איזה תרגיל?</label>
                <input id="exercise-other" type="text" maxLength={60} required aria-required="true"
                  value={exerciseOther} onChange={(e) => setExerciseOther(e.target.value)} />
              </div>
            )}

            <div className="field">
              <label htmlFor="load">משקל, סטים וחזרות</label>
              {/* \u2066…\u2069 שומר על הסדר של 3×8 בתוך טקסט מימין לשמאל */}
              <input id="load" type="text" maxLength={120} required aria-required="true"
                placeholder={"למשל: מוט 20 ק\"ג + 10 בכל צד, \u20663×8\u2069"}
                value={load} onChange={(e) => setLoad(e.target.value)} />
            </div>

            <div className="field">
              <label htmlFor="pain">מה הפציעה או הכאב, מתי התחיל, ומה אבחנו (אם אבחנו)</label>
              <textarea
                id="pain"
                rows={3}
                maxLength={400}
                required
                aria-required="true"
                placeholder="למשל: כאב בגב התחתון בירידה של הסקוואט, התחיל לפני חודשיים. פיזיותרפיסט אמר שזה עומס על השריר."
                value={pain}
                onChange={(e) => setPain(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="name">שם</label>
              <input id="name" type="text" autoComplete="given-name" maxLength={80}
                value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="field">
              <label htmlFor="contact">ווטסאפ או מייל</label>
              <input id="contact" type="text" inputMode="email" autoComplete="email" dir="ltr"
                style={{ textAlign: "right" }} maxLength={120}
                value={contact} onChange={(e) => setContact(e.target.value)} />
              <p className="hint">לכאן יישלח המשוב.</p>
            </div>

            <label className="check">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>הבנתי שזה משוב מקצועי ולא אבחון רפואי, ושהסרטונים נצפים על ידי מאמן או כלי AI. כאב חד או הגבלה רפואית? לפנות תחילה לרופא או לפיזיותרפיסט.</span>
            </label>

            {error && <p className="error" role="alert">{error}</p>}

            <ul className="hint privacy-note bullet-list">
              <li><strong>מה אוספים:</strong> הסרטונים, התרגיל, תיאור הפציעה ופרטי הקשר, רק כדי לתת משוב.</li>
              <li><strong>מי רואה:</strong> המאמן המלווה, וכלי AI לניתוח הסרטון.</li>
              <li><strong>מה קורה אחר כך:</strong> לא מתפרסמים, לא משמשים לשום דבר אחר, ונמחקים עד 31/12/2026.</li>
            </ul>
            <p className="hint spots-note">מספר המקומות לבדיקה הראשונה מוגבל.</p>
            <p className="hint" style={{ textAlign: "center" }}>רק המאמן רואה את הסרטון. הכל נמחק עד 31/12/2026.</p>

            <button type="submit" className="btn" disabled={sending || !anyChosen} style={{ marginTop: 0 }}>
              {uploadingNow ? "מעלה את הסרטונים…" : sending ? "שולח…" : "שליחה לבדיקה"}
            </button>
            {!anyChosen && !sending && (
              <p className="hint" style={{ marginTop: -12, textAlign: "center" }}>
                הכפתור יופעל אחרי שבוחרים לפחות סרטון אחד.
              </p>
            )}
          </form>
        </section>
      </main>
      <Footer />
    </>
  );
}

function Footer() {
  return (
    <footer>
      <div className="wrap">
        המשוב אינו תחליף לאבחון רפואי. כאב חד או החמרה – לפנות לפיזיותרפיסט או לרופא.
        <div className="footer-links">
          <AccessibilityDialog />
        </div>
      </div>
    </footer>
  );
}
