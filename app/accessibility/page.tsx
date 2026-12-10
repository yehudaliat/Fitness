import Link from "next/link";
import AccessibilityText from "../components/AccessibilityText";

export const metadata = { title: "הצהרת נגישות" };

// גרסת עמוד, למי שמגיע לכתובת ישירות. בדף הראשי ההצהרה נפתחת בחלון קופץ.
export default function AccessibilityPage() {
  return (
    <main className="wrap">
      <section>
        <h1>הצהרת נגישות</h1>
        <AccessibilityText />
        <p className="back-link">
          <Link href="/">חזרה לדף הראשי</Link>
        </p>
      </section>
    </main>
  );
}
