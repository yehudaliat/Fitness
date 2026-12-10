import Link from "next/link";

export const metadata = { title: "הצהרת נגישות" };

export default function AccessibilityPage() {
  return (
    <main className="wrap">
      <section>
        <h1>הצהרת נגישות</h1>
        <p>
          האתר נבנה במטרה לעמוד בתקן הישראלי 5568 (המבוסס על WCAG 2.0 ברמה AA), ונבדק בכלי בדיקה
          אוטומטיים לניגודיות צבעים, לניווט ולהתאמה למובייל. האתר הוא חלק מניסוי זמני. נתקלתם בבעיית
          נגישות? כתבו ל-
          <a href="mailto:info@yehudaliat.com" dir="ltr">info@yehudaliat.com</a> ונטפל בהקדם. עודכן:{" "}
          <span dir="ltr">12/2026</span>.
        </p>
        <p className="back-link">
          <Link href="/">חזרה לדף הראשי</Link>
        </p>
      </section>
    </main>
  );
}
