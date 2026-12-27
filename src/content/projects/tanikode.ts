import type { Project } from "../types";

export const tanikode: Project = {
  id: "tanikode",
  name: { tr: "TanıKode", en: "TanıKode" },
  tags: ["masa", "ai"],
  inProgress: true,
  description: {
    tr: "Bitirme projemiz. Kodunu dışarıya veremeyen ekipler için, tamamen kendi bilgisayarında çalışan kod asistanı. “Bunu değiştirirsem ne bozulur?” sorusuna kanıtıyla cevap vermek için tasarlandı.",
    en: "Our graduation project. A code assistant that runs entirely on your own computer, for teams that cannot share their code. It is designed to answer “what breaks if I change this?” with evidence.",
  },
  points: [
    {
      tr: "İnternet ve ekran kartı gerektirmemesi hedefleniyor.",
      en: "It aims to need no internet and no graphics card.",
    },
    {
      tr: "Üç kişilik ekip.",
      en: "Team of three.",
    },
  ],
  tools: {
    tr: "C#, .NET 10, Roslyn, WPF, SQLite",
    en: "C#, .NET 10, Roslyn, WPF, SQLite",
  },
  quick: {
    description: {
      tr: "Kod sorularını kanıtıyla cevaplamak için tasarlanan, kendi bilgisayarında çalışan kod asistanı. Bitirme projesi, geliştiriliyor.",
      en: "A code assistant that runs on your own computer, designed to answer code questions with evidence. Graduation project, in development.",
    },
    tools: {
      tr: "C#, .NET 10, Roslyn, WPF, SQLite",
      en: "C#, .NET 10, Roslyn, WPF, SQLite",
    },
  },
};
