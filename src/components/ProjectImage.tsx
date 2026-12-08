import { useMemo, useState } from "react";
import { getDisplayDomain, getImageSlug } from "../utils/url";

interface ProjectImageProps {
  url: string;
  title: string;
  className?: string;
  /** Load immediately instead of lazily (used for the open card) */
  eager?: boolean;
}

const LOCAL_EXTENSIONS = ["png", "jpg", "jpeg", "webp"] as const;

/**
 * ProjectImage: resolves the best available preview image for a project.
 *
 * Resolution order:
 *   1. A screenshot saved at /assets/images/{slug}.{ext} (png, jpg, jpeg, webp).
 *      Instant, reliable, no third party. `npm run shots` creates these for you.
 *   2. A live screenshot from Microlink.
 *   3. A live screenshot from thum.io.
 *   4. A drawn placeholder, so a card is never blank.
 */
export default function ProjectImage({ url, title, className, eager }: ProjectImageProps) {
  const slug = useMemo(() => getImageSlug(url), [url]);

  const sources = useMemo(() => {
    const local = LOCAL_EXTENSIONS.map((ext) => `/assets/images/${slug}.${ext}`);
    const microlink = `https://api.microlink.io/?url=${encodeURIComponent(
      url
    )}&screenshot=true&meta=false&embed=screenshot.url`;
    const thum = `https://image.thum.io/get/width/1280/crop/800/${url}`;
    return [...local, microlink, thum];
  }, [slug, url]);

  const [imageState, setImageState] = useState({ url, sourceIndex: 0 });
  const sourceIndex = imageState.url === url ? imageState.sourceIndex : 0;
  // Fade each image in once it has actually loaded, instead of popping in
  const [loadedKey, setLoadedKey] = useState("");
  const key = `${url}#${sourceIndex}`;

  if (sourceIndex >= sources.length) {
    const domain = getDisplayDomain(url);
    return (
      <div
        className={`card-back relative flex flex-col items-center justify-center gap-1 overflow-hidden ${className ?? ""}`}
      >
        <span className="font-display text-5xl text-accent">{domain.charAt(0).toUpperCase()}</span>
        <span className="px-2 text-center font-mono text-[10px] uppercase tracking-widest2 text-muted">{domain}</span>
      </div>
    );
  }

  return (
    <img
      src={sources[sourceIndex]}
      alt={`Homepage preview of ${title}`}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onLoad={() => setLoadedKey(key)}
      onError={() =>
        setImageState((current) => ({
          url,
          sourceIndex: current.url === url ? current.sourceIndex + 1 : 1,
        }))
      }
      className={`${className ?? ""} transition-opacity duration-700 ${loadedKey === key ? "opacity-100" : "opacity-0"}`}
    />
  );
}
