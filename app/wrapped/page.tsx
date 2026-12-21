import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Detty December Wrapped",
  description:
    "Revisit your December nights. Pick the flyers, reveal your personality and share your story.",
};

export default function WrappedPage() {
  const id = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID?.trim() || "";
  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2147483646,
        background: "#11110f",
      }}
    >
      <style>{`body:has(#dd-story){overflow:hidden} body:has(#dd-story) :is(.dd-header,.dd-sheet,.footer){display:none}`}</style>
      <iframe
        id="dd-story"
        title="Detty December Wrapped"
        src={"/dd-wrapped/index.html?client=" + encodeURIComponent(id)}
        allow="web-share; clipboard-write; autoplay"
        style={{ display: "block", width: "100%", height: "100%", border: 0 }}
      />
    </main>
  );
}
