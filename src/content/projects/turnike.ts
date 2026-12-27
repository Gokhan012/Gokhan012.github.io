import type { Project } from "../types";

export const turnike: Project = {
  id: "turnike",
  name: { tr: "Yüz tanıyan turnike", en: "Face recognition turnstile" },
  tags: ["masa", "ai"],
  description: {
    tr: "Yüzünü tanıdığı kişiyi geçiren giriş kontrol sistemi. Göz kırpmayı izleyerek karşısındakinin fotoğraf değil, canlı biri olduğunu denetliyor.",
    en: "An access control system that lets in the people it recognises. It watches for blinks to check that it is looking at a live person and not a photo.",
  },
  points: [
    {
      tr: "İş yükü işlemci çekirdeklerine dağıtıldı, yüz karşılaştırması vektörel hesaplanıyor.",
      en: "The work is spread across processor cores and faces are compared with vector maths.",
    },
    {
      tr: "Kayıtlar arka planda yazıldığı için görüntü beklemiyor.",
      en: "Records are written in the background, so the video never waits.",
    },
  ],
  tools: {
    tr: "Python, InsightFace, MediaPipe, OpenCV, SQLite",
    en: "Python, InsightFace, MediaPipe, OpenCV, SQLite",
  },
  quick: {
    description: {
      tr: "Fotoğrafla canlı kişiyi ayırt eden giriş kontrol sistemi.",
      en: "An access control system that tells a live person from a photo.",
    },
    tools: {
      tr: "Python, InsightFace, MediaPipe, OpenCV",
      en: "Python, InsightFace, MediaPipe, OpenCV",
    },
  },
};
