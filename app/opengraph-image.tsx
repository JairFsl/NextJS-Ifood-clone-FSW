import { ImageResponse } from "next/og";

export const alt = "FSW Food: delivery de comida";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Preview image shown when the site link is shared. */
const OpengraphImage = () =>
  new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          background: "#EA1D2C",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 128 }}>FSW Food</div>
        <div style={{ fontSize: 40, opacity: 0.9 }}>
          Seus restaurantes favoritos, a um clique
        </div>
        <div style={{ fontSize: 28, opacity: 0.75, marginTop: 24 }}>
          Next.js · Prisma · NextAuth · PostgreSQL
        </div>
      </div>
    ),
    size,
  );

export default OpengraphImage;
