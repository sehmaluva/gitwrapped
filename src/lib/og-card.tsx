import { ImageResponse } from "next/og";

export function renderOg(stats: {
  username: string;
  name: string;
  year: number;
  totalCommits: number;
  totalPRs: number;
  totalReviews: number;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#efe6d2",
          color: "#16140e",
          padding: "64px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, letterSpacing: 4 }}>
          <span>GITWRAPPED</span>
          <span>{stats.year}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 28, color: "#e10600", letterSpacing: 3 }}>PUBLIC COMMITS</div>
          <div style={{ display: "flex", fontSize: 168, lineHeight: 0.9, marginTop: 12 }}>
            {stats.totalCommits.toLocaleString()}
          </div>
          <div style={{ display: "flex", fontSize: 36, marginTop: 16 }}>
            @{stats.username} · {stats.totalPRs.toLocaleString()} PRs · {stats.totalReviews.toLocaleString()} reviews
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, borderTop: "6px solid #16140e", paddingTop: 20 }}>
          <span>{stats.name}</span>
          <span style={{ width: 28, height: 28, background: "#e10600" }} />
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
