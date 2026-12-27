import type { Project } from "../types";

export const smart: Project = {
  id: "smart",
  name: { tr: "SmartCapture", en: "SmartCapture" },
  tags: ["masa"],
  description: {
    tr: "Kısayol tuşuyla ekranın istediğin bölümünü yakalayan ekran görüntüsü aracı.",
    en: "A screenshot tool that captures any part of the screen with a shortcut key.",
  },
  points: [],
  tools: {
    tr: "C#, .NET MAUI",
    en: "C#, .NET MAUI",
  },
  link: {
    href: "https://github.com/Gokhan012/SmartCapture",
    label: {
      tr: "SmartCapture’ı GitHub’da incele",
      en: "See SmartCapture on GitHub",
    },
  },
  quick: {
    description: {
      tr: "Kısayol tuşuyla çalışan ekran görüntüsü aracı.",
      en: "A screenshot tool that works with a shortcut key.",
    },
    tools: {
      tr: "C#, .NET MAUI",
      en: "C#, .NET MAUI",
    },
  },
};
