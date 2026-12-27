import type { Project } from "../types";

export const crewup: Project = {
  id: "crewup",
  name: { tr: "CrewUp", en: "CrewUp" },
  tags: ["mobil", "ai"],
  description: {
    tr: "Arkadaş grupları için etkinlik planlama uygulaması. Kim geliyor, kim ne getiriyor, kim kime ne kadar borçlu; hepsi tek yerde.",
    en: "An event planning app for groups of friends. Who is coming, who brings what and who owes whom, all in one place.",
  },
  points: [
    {
      tr: "Fişin fotoğrafını çekince tutar ve mağaza adı kendiliğinden doluyor.",
      en: "Take a photo of a receipt and the amount and shop name fill themselves in.",
    },
    {
      tr: "Görev paylaşımı, oylama, mesajlaşma ve fotoğraf albümü var.",
      en: "It has shared tasks, polls, chat and a photo album.",
    },
    {
      tr: "İki kişilik ekiple geliştirildi.",
      en: "Built by a team of two.",
    },
  ],
  tools: {
    tr: "Flutter, Riverpod, Supabase, Gemini",
    en: "Flutter, Riverpod, Supabase, Gemini",
  },
  link: {
    href: "https://github.com/Gokhan012/CrewUp",
    label: {
      tr: "CrewUp’ı GitHub’da incele",
      en: "See CrewUp on GitHub",
    },
  },
  quick: {
    description: {
      tr: "Arkadaş grupları için etkinlik planlama uygulaması. Fişin fotoğrafından tutarı okuyor.",
      en: "An event planning app for groups of friends. It reads the total from a photo of the receipt.",
    },
    tools: {
      tr: "Flutter, Riverpod, Supabase, Gemini",
      en: "Flutter, Riverpod, Supabase, Gemini",
    },
  },
};
