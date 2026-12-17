/** טלפון: ספרות, רווחים, מקפים, סוגריים ו-+ בהתחלה. 9 עד 13 ספרות. */
export function isPhoneValid(v: string) {
  const s = v.trim();
  if (!/^\+?[\d\s\-()]+$/.test(s)) return false;
  const digits = s.replace(/\D/g, "").length;
  return digits >= 9 && digits <= 13;
}
