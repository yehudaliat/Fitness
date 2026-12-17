import type { Angle } from "./exercises";

export type SubmissionVideo = { pathname: string; size: number | null };

export type Submission = {
  id: string;
  createdAt: string;
  r: string;
  /** 1 עד 3 זוויות */
  videos: Partial<Record<Angle, SubmissionVideo>>;
  exercise: string;
  /** כשנבחר "אחר": איזה תרגיל (חסר בהגשות ישנות) */
  exerciseOther?: string;
  /** משקל, סטים וחזרות (חסר בהגשות ישנות) */
  load?: string;
  pain: string;
  name: string;
  contact: string;
  /** הגשות ישנות, מלפני שהיו שלוש זוויות */
  videoPathname?: string;
  videoSize?: number | null;
};

/** פנייה בלי סרטון: "אין לך סרטון עכשיו? השאר שם וטלפון" */
export type Lead = {
  id: string;
  createdAt: string;
  r: string;
  name: string;
  phone: string;
};
