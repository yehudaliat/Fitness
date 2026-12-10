export const EXERCISES = ["סקוואט", "דדליפט", "לחיצת חזה", "חתירה", "אחר"] as const;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;
export const VIDEO_TYPES = ["video/mp4", "video/quicktime"];

export const ANGLES = [
  { key: "side", label: "מהצד" },
  { key: "front", label: "מלפנים" },
  { key: "back", label: "מאחור" },
] as const;
export type Angle = (typeof ANGLES)[number]["key"];
