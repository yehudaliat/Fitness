import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // טוקן Mixpanel נשמר ב-Vercel בלבד. נתמך גם השם MixPanelToken (כפי שהוגדר בפרויקט);
  // הערך מוטמע בקוד הדפדפן בזמן ה-build, כמו כל משתנה NEXT_PUBLIC.
  env: {
    NEXT_PUBLIC_MIXPANEL_TOKEN:
      process.env.NEXT_PUBLIC_MIXPANEL_TOKEN || process.env.MixPanelToken || "",
  },
  async headers() {
    return [
      {
        source: "/admin",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
