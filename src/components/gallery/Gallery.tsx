import { useState } from "react";

import styles from "./Gallery.module.css";
import { Lightbox, type GalleryImage, type LightboxLabels } from "./Lightbox";

export interface GalleryVideo {
  src: string;
  poster?: string | undefined;
  alt: string;
}

export interface GalleryLabels extends LightboxLabels {
  /** Accessible label for the gallery region. */
  galleryLabel: string;
}

export interface GalleryProps {
  screenshots?: readonly GalleryImage[] | undefined;
  video?: GalleryVideo | undefined;
  labels: GalleryLabels;
}

/** Lazy-loaded screenshot thumbnails with native `<dialog>` lightbox and optional native video player. */
export function Gallery({ screenshots, video, labels }: GalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const validImages = (screenshots ?? []).filter((img) => Boolean(img.src.trim()));
  const validVideo = video && video.src.trim() ? video : null;

  if (validImages.length === 0 && !validVideo) return null;

  return (
    <div className={styles.root} role="region" aria-label={labels.galleryLabel}>
      {validImages.length > 0 && (
        <ul className={styles.grid}>
          {validImages.map((img, i) => (
            <li key={`${img.src}-${String(i)}`}>
              <button
                type="button"
                className={styles.thumbButton}
                onClick={(event) => {
                  // Safari does not focus a button on tap; focusing ensures focus returns here on close.
                  event.currentTarget.focus();
                  setOpenIndex(i);
                }}
              >
                <img
                  className={styles.thumb}
                  src={img.src}
                  width={img.width}
                  height={img.height}
                  alt={img.alt}
                  loading="lazy"
                  decoding="async"
                  style={{ aspectRatio: `${String(img.width)} / ${String(img.height)}` }}
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      {validVideo && (
        <div className={styles.videoWrap}>
          <video
            className={styles.video}
            controls
            preload="none"
            playsInline
            poster={validVideo.poster}
            aria-label={validVideo.alt}
          >
            <source src={validVideo.src} />
          </video>
        </div>
      )}

      {validImages.length > 0 && (
        <Lightbox
          images={validImages}
          index={openIndex}
          onChangeIndex={setOpenIndex}
          onClose={() => {
            setOpenIndex(null);
          }}
          labels={labels}
        />
      )}
    </div>
  );
}
