import { existsSync } from "node:fs";
import path from "node:path";
import Landing from "./components/Landing";

// נבדק בזמן ה-build: אם יש public/example-feedback.mp4 מציגים נגן, ו-example-feedback-poster.jpg הוא תמונת הפתיחה.
const pub = (f: string) => existsSync(path.join(process.cwd(), "public", f));

export default function Page() {
  return (
    <Landing
      hasExample={pub("example-feedback.mp4")}
      poster={pub("example-feedback-poster.jpg") ? "/example-feedback-poster.jpg" : undefined}
    />
  );
}
