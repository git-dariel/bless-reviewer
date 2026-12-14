import { ImageResponse } from "next/og";

export const alt = "Bless — Your Offline Study Companion";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FFFAF8",
          position: "relative",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        }}
      >
        {/* Subtle brand corner accents */}
        <div
          style={{
            position: "absolute",
            top: -110,
            left: -110,
            width: 360,
            height: 360,
            borderRadius: "9999px",
            backgroundColor: "#FBE5EE",
            opacity: 0.9,
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -120,
            right: -100,
            width: 380,
            height: 380,
            borderRadius: "9999px",
            backgroundColor: "#E5F2E5",
            opacity: 0.9,
          }}
        />

        {/* Safe-zone main card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: 1020,
            height: 490,
            backgroundColor: "#FFFFFF",
            border: "2px solid #E7DCE1",
            borderRadius: 36,
            padding: "48px 64px",
            boxShadow: "0 20px 50px rgba(97, 43, 68, 0.08)",
          }}
        >
          {/* Official Bless Logo + Wordmark */}
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 200 200"
              width="112"
              height="112"
            >
              <rect
                x="12"
                y="12"
                width="176"
                height="176"
                rx="44"
                fill="#FBE5EE"
                stroke="#ECAEC7"
                strokeWidth="4"
              />
              <path d="M62 46 L86 46 L86 154 L74 142 L62 154 Z" fill="#612B44" />
              <path
                d="M86 46 L112 46 C132 46, 144 58, 144 74 C144 88, 134 97, 120 99 C137 101, 148 112, 148 128 C148 145, 134 154, 114 154 L86 154 L86 134 L112 134 C122 134, 128 129, 128 121 C128 113, 121 108, 110 108 L86 108 L86 90 L108 90 C118 90, 124 85, 124 77 C124 69, 118 65, 108 65 L86 65 Z"
                fill="#ECAEC7"
                stroke="#612B44"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <circle
                cx="144"
                cy="54"
                r="16"
                fill="#E5F2E5"
                stroke="#A3C4A1"
                strokeWidth="3.5"
              />
              <path
                d="M137 54 L142 59 L152 48"
                fill="none"
                stroke="#355E3D"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div
              style={{
                fontSize: 84,
                fontWeight: 800,
                color: "#612B44",
                letterSpacing: "-0.03em",
                lineHeight: 1,
              }}
            >
              Bless
            </div>
          </div>

          {/* Tagline */}
          <div
            style={{
              marginTop: 32,
              fontSize: 36,
              fontWeight: 700,
              color: "#343039",
              letterSpacing: "-0.01em",
              textAlign: "center",
            }}
          >
            Your personal study companion.
          </div>

          {/* Core Pillars */}
          <div
            style={{
              marginTop: 28,
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div
              style={{
                backgroundColor: "#FBE5EE",
                color: "#803B5B",
                padding: "10px 22px",
                borderRadius: 999,
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              Free
            </div>
            <div
              style={{
                backgroundColor: "#FBE5EE",
                color: "#803B5B",
                padding: "10px 22px",
                borderRadius: 999,
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              Open Source
            </div>
            <div
              style={{
                backgroundColor: "#E5F2E5",
                color: "#355E3D",
                padding: "10px 22px",
                borderRadius: 999,
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              Offline-first
            </div>
          </div>

          {/* Production URL */}
          <div
            style={{
              marginTop: 28,
              fontSize: 20,
              fontWeight: 600,
              color: "#6F6269",
            }}
          >
            bless-reviewer.vercel.app
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
