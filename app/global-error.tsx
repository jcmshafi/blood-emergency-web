"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Replaces the root layout; independent of its CSS, fonts and providers.
  const action = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    padding: "10px 18px",
    borderRadius: 8,
    font: "inherit",
    fontWeight: 600,
    cursor: "pointer",
  } as const;
  return (
    <html lang="en">
      <head>
        <title>Something went wrong | Blood Emergency</title>
      </head>
      <body
        style={{
          margin: 0,
          background: "#fafafa",
          color: "#171717",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <main
          style={{
            maxWidth: 560,
            margin: "0 auto",
            padding: "80px 24px",
            lineHeight: 1.6,
          }}
        >
          <p style={{ color: "#991b1b", fontWeight: 700 }}>Blood Emergency</p>
          <h1 style={{ fontSize: 32, lineHeight: 1.2 }}>
            We couldn’t open the application
          </h1>
          <p>
            Please try again. If the problem continues, return home to reload
            the application.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <button
              type="button"
              onClick={reset}
              style={{
                ...action,
                border: "2px solid #991b1b",
                background: "#991b1b",
                color: "white",
              }}
            >
              Try again
            </button>
            {/* Reload independently of the failed root layout/router. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                ...action,
                border: "2px solid #737373",
                color: "#171717",
                background: "white",
              }}
            >
              Return home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
