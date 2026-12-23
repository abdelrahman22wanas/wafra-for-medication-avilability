"use client";

/** Last resort: the frame of the site itself failed, so there are no translations or styles to rely on. */
export default function GlobalError() {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "20vh 1.5rem", lineHeight: 1.7 }}>
        <title>وفرة · Wafra</title>
        <h1 style={{ fontSize: "1.5rem" }}>تعذّر فتح وفرة</h1>
        <p>أعد تحميل الصفحة بعد قليل.</p>
        <p lang="en" dir="ltr">
          Wafra could not open. Reload the page in a moment.
        </p>
      </body>
    </html>
  );
}
