"use client";

import mixpanel from "mixpanel-browser";
import { getRef } from "./ref";
import type { Angle } from "./exercises";

// הטוקן מגיע רק ממשתנה סביבה. בלעדיו לא נשלח כלום.
const TOKEN = process.env.NEXT_PUBLIC_MIXPANEL_TOKEN;

let ready = false;

// הפרויקט ב-Mixpanel מוגדר עם Data Residency באירופה. אירועים שנשלחים לשרת האמריקאי
// מקבלים status:1 אבל לא נשמרים, ולכן כל התעבורה (אירועים והקלטה) יוצאת לשרת האירופי.
const MIXPANEL_API_HOST = "https://api-eu.mixpanel.com";

/** גרסת הדף. נשלחת בכל אירוע (כולל צפיית הדף) כמאפיין version. */
const APP_VERSION = "1.1";

/** מאתחל את Mixpanel פעם אחת, בצד הלקוח בלבד, ומזהה את המשתתף לפי r. */
export function initAnalytics() {
  if (ready || typeof window === "undefined" || !TOKEN) return;

  mixpanel.init(TOKEN, {
    // צפיית הדף נשלחת ידנית אחרי register, כדי שגם בה יהיה r
    track_pageview: false,
    persistence: "localStorage",
    record_sessions_percent: 100,
    record_mask_text_selector: "input, textarea, select",
    record_block_selector: "video",
    api_host: MIXPANEL_API_HOST, // אירועים, פרופילים והקלטת המסך
  });

  const r = getRef(); // קורא מה-URL ושומר ב-localStorage. בלי r תקין: "none"
  mixpanel.register({ r, version: APP_VERSION });
  if (r !== "none") mixpanel.identify("r-" + r);
  mixpanel.track_pageview();
  ready = true;
}

/**
 * האירועים היחידים שנשלחים. המאפיינים מוגדרים לכל אירוע בנפרד,
 * כך שאי אפשר לשלוח בטעות שם, פרטי קשר או את טקסט הכאב.
 */
type Events = {
  "Example Opened": Record<string, never>;
  "CTA Clicked": Record<string, never>;
  "Form Started": Record<string, never>;
  "Video Selected": { file_size_mb: number; file_type: string; angle: Angle };
  "Upload Started": { exercise: string; angle: Angle };
  "Upload Completed": { file_size_mb: number; angle: Angle };
  "Upload Failed": { error: string; file_size_mb: number; angle: Angle };
  "Form Submitted": { exercise: string; has_pain_text: boolean; has_load_text: boolean; angles_uploaded: Angle[] };
  /** "אין לך סרטון עכשיו?": בלי שם וטלפון */
  "Lead Submitted": Record<string, never>;
};

export function track<E extends keyof Events>(event: E, props?: Events[E]) {
  if (!ready) return;
  try {
    // r ו-version נשלחים במפורש בכל אירוע, גם אם ה-super property חסר
    mixpanel.track(event, { ...(props ?? {}), r: getRef(), version: APP_VERSION });
  } catch {}
}

export const toMb = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;
