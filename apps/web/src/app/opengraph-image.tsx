import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const alt = "Scholion Bible — A closer reading.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function OpenGraphImage() {
  const [font, wordmark] = await Promise.all([
    readFile(join(process.cwd(), "public/fonts/CrimsonPro-Regular.ttf")),
    readFile(join(process.cwd(), "public/brand/wordmark.svg")),
  ]);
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
      <img
        src={`data:image/svg+xml;base64,${wordmark.toString("base64")}`}
        alt="Scholion Bible"
        width={640}
        height={158}
      />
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
