import { ImageResponse } from "next/og";
export const dynamic = "force-static";
export function GET() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        background:
          "radial-gradient(circle at 78% 50%, #252052, #0b1021 47%, #080c18)",
        color: "#f6f6ff",
        overflow: "hidden",
      }}
    >
      {Array.from({ length: 75 }, (_, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: (i * 337) % 1200,
            top: (i * i * 17 + 51) % 630,
            width: i % 6 ? 2 : 4,
            height: i % 6 ? 2 : 4,
            borderRadius: 10,
            background: "#d0d5ff",
            opacity: 0.32,
          }}
        />
      ))}
      <div
        style={{ position: "absolute", left: 630, top: 15, display: "flex" }}
      >
        <svg width="600" height="600" viewBox="0 0 600 600">
          {[120, 181, 240, 290].map((r) => (
            <circle
              key={r}
              cx="300"
              cy="300"
              r={r}
              fill="none"
              stroke={r === 181 ? "#ad99ff" : "#464269"}
              strokeWidth={r === 181 ? 4 : 1}
            />
          ))}
          <ellipse
            cx="300"
            cy="300"
            rx="272"
            ry="83"
            transform="rotate(-35 300 300)"
            stroke="#79dff6"
            strokeWidth="4"
            fill="none"
          />
          <circle cx="300" cy="300" r="64" fill="#ffca77" />
          <circle cx="435" cy="179" r="15" fill="#fff" />
          <circle cx="95" cy="425" r="9" fill="#79dff6" />
        </svg>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginLeft: 80,
          marginTop: 88,
        }}
      >
        <span style={{ fontSize: 22, letterSpacing: 5, color: "#96e7f4" }}>
          MYSTIFY OBSERVATORY
        </span>
        <span style={{ fontSize: 95, letterSpacing: -5, marginTop: 96 }}>
          Aryan Kumar
        </span>
        <span style={{ fontSize: 46, color: "#ffca77", marginTop: 4 }}>
          Software Engineer
        </span>
        <span style={{ fontSize: 24, color: "#bdc6df", marginTop: 104 }}>
          Projects · Case studies · Engineering decisions
        </span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
