import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Project Knowledge Management";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f3efe6",
          color: "#1c1915",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 0 }}>Marlow Studio</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 76, lineHeight: 1.05, maxWidth: 900 }}>Project Knowledge Management</div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 30, color: "#5e584e", maxWidth: 860 }}>
            Decisions, lessons, and project history in one library.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
