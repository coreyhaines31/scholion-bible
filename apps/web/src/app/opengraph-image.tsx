import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const alt = "Scholion Bible — A closer reading.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function OpenGraphImage() {
  const font = await readFile(
    join(process.cwd(), "public/fonts/CrimsonPro-Regular.ttf"),
  );
  return new ImageResponse(
    <div
      style={{
        background: "#fafaf8",
        color: "#282c30",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "90px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
        <svg width="104" height="104" viewBox="0 0 64 64">
          <path
            fill="#282c30"
            d="M7 21h29v5H7zm0 12h23v5H7zm0 12h29v5H7zM48.50 5.00L51.50 5.00L51.50 21.00L48.50 21.00zM56.18 7.70L57.68 10.30L43.82 18.30L42.32 15.70zM57.68 15.70L56.18 18.30L42.32 10.30L43.82 7.70z"
          />
        </svg>
        <span
          style={{ fontFamily: "Crimson", fontSize: 88, letterSpacing: -3 }}
        >
          Scholion Bible
        </span>
      </div>
      <div style={{ fontFamily: "Crimson", fontSize: 48, marginTop: 18 }}>
        A closer reading.
      </div>
      <div style={{ fontFamily: "Crimson", fontSize: 27, marginTop: 70 }}>
        Free forever. Room to study.
      </div>
    </div>,
    {
      ...size,
      fonts: [
        {
          name: "Crimson",
          data: new Uint8Array(font).buffer,
          style: "normal",
          weight: 400,
        },
      ],
    },
  );
}
