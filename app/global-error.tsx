"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", background: "#f3efe6", color: "#1c1915", padding: "4rem 1.25rem" }}>
        <h1 style={{ fontSize: "2.4rem", margin: 0 }}>Something went wrong while loading this view.</h1>
        <button
          type="button"
          onClick={() => reset()}
          style={{ marginTop: "1.5rem", background: "#1c1915", color: "white", border: 0, borderRadius: 999, padding: "0.7rem 1rem" }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
