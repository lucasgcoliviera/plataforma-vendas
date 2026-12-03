import "server-only";
import { createHash } from "crypto";

// Player do Bunny Stream. Com BUNNY_TOKEN_KEY, o link expira (evita compartilhamento do vídeo).
export function videoEmbedUrl(videoId: string) {
  const lib = process.env.BUNNY_LIBRARY_ID;
  if (!lib) return null;
  const url = new URL(`https://iframe.mediadelivery.net/embed/${lib}/${videoId}`);
  const key = process.env.BUNNY_TOKEN_KEY;
  if (key) {
    const expires = Math.floor(Date.now() / 1000) + 60 * 60 * 4;
    url.searchParams.set("token", createHash("sha256").update(key + videoId + expires).digest("hex"));
    url.searchParams.set("expires", String(expires));
  }
  return url.toString();
}
