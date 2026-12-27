import type { Project } from "../types";

export const robot: Project = {
  id: "robot",
  name: { tr: "Getir götür robotu", en: "Fetching robot" },
  tags: ["mobil", "donanim", "ai"],
  inProgress: true,
  description: {
    tr: "İlk hedef, bir kola kutusunu kavrayıp üstündeki hazneye kendi koyması.",
    en: "The first goal is to grip a cola can and put it in its own basket.",
  },
  points: [
    {
      tr: "Şu an telefon uygulaması ve yüz animasyonları yapılıyor.",
      en: "The phone app and face animations are being built now.",
    },
    {
      tr: "Yapay zekâ modeli olarak Qwen 3.5 4B seçildi.",
      en: "Qwen 3.5 4B is the chosen AI model.",
    },
    {
      tr: "Animasyonlarda ölçüt: en az pil, en yüksek akıcılık.",
      en: "The rule for animations: least battery, smoothest motion.",
    },
  ],
  tools: {
    tr: "",
    en: "",
  },
  quick: {
    description: {
      tr: "Yüzü ve beyni bir telefon olan ev robotu. Telefon uygulaması ve yüz animasyonları yapılıyor.",
      en: "A home robot whose face and brain are a phone. The phone app and face animations are in progress.",
    },
    tools: {
      tr: "Android, Qwen, ESP32",
      en: "Android, Qwen, ESP32",
    },
  },
};
