"use client";

import mixpanel from "mixpanel-browser";
import { getRef } from "./ref";
import type { Angle } from "./exercises";

// הטוקן מגיע רק ממשתנה סביבה. בלעדיו לא נשלח כלום.
const TOKEN = process.env.NEXT_PUBLIC_MIXPANEL_TOKEN;

let ready = false;

// set_config מחליף את api_routes כולו, ולכן כל הנתיבים מופיעים כאן. רק track שונה (בלי "/" בסוף,
// כדי שהבקשה תגיע ישירות ל-route ולא תעבור הפניה).
const API_ROUTES = { track: "track", engage: "engage/", groups: "groups/", record: "record/", flags: "flags/", settings: "settings/" };

/** מאתחל את Mixpanel פעם אחת, בצד הלקוח בלבד, ומזהה את המשתתף לפי r. */
export function initAnalytics() {
  if (ready || typeof window === "undefined" || !TOKEN) return;

  // אירועים נשלחים דרך הדומיין של האתר (app/api/mp/track) ולא ישירות ל-mixpanel.com,
  // כי בקשות ישירות ל-/track נחסמות במכשירים מסוימים. ההקלטה נשארת ישירה.
  // (api_hosts קיים בספרייה אבל חסר בהגדרות הטיפוסים, ולכן הוא מוגדר בנפרד)
  // המפתח events משמש לשליחה מיידית, והמפתח track לשליחה במנות (batch)
  const proxy = window.location.origin + "/api/mp";
  const proxyConfig = { api_hosts: { events: proxy, track: proxy }, api_routes: API_ROUTES };

  mixpanel.init(TOKEN, {
    // צפיית הדף נשלחת ידנית אחרי register, כדי שגם בה יהיה r
    track_pageview: false,
    persistence: "localStorage",
    record_sessions_percent: 100,
    record_mask_text_selector: "input, textarea, select",
    record_block_selector: "video",
    ...proxyConfig,
  });

  const r = getRef(); // קורא מה-URL ושומר ב-localStorage. בלי r תקין: "none"
  mixpanel.register({ r });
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
  "Form Submitted": { exercise: string; has_pain_text: boolean; angles_uploaded: Angle[] };
};

export function track<E extends keyof Events>(event: E, props?: Events[E]) {
  if (!ready) return;
  try {
    // r נשלח במפורש בכל אירוע, גם אם ה-super property חסר
    mixpanel.track(event, { ...(props ?? {}), r: getRef() });
  } catch {}
}

export const toMb = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;
