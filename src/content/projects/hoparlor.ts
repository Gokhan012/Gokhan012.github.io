import type { Project } from "../types";

export const hoparlor: Project = {
  id: "hoparlor",
  name: { tr: "Ekranlı hoparlör", en: "Speaker with a screen" },
  tags: ["donanim"],
  description: {
    tr: "Kasasını kendim tasarladığım Bluetooth hoparlör. Ortasında 3,5 inç dokunmatik ekran, iki yanında birer hoparlör var.",
    en: "A Bluetooth speaker whose case I designed. It has a 3.5-inch touchscreen in the middle and a speaker on each side.",
  },
  points: [
    {
      tr: "Arkada Tip-C girişi ve güç anahtarı bulunuyor.",
      en: "The USB-C port and power switch are at the back.",
    },
  ],
  tools: {
    tr: "3B tasarım, Bluetooth",
    en: "3D design, Bluetooth",
  },
  quick: {
    description: {
      tr: "Kasasını tasarladığım, ortasında dokunmatik ekran olan Bluetooth hoparlör.",
      en: "A Bluetooth speaker with a touchscreen in the middle; I designed its case.",
    },
    tools: {
      tr: "3B tasarım, Bluetooth",
      en: "3D design, Bluetooth",
    },
  },
};
