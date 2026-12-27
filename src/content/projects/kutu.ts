import type { Project } from "../types";

export const kutu: Project = {
  id: "kutu",
  name: { tr: "Kutu", en: "Kutu" },
  tags: ["mobil", "donanim"],
  description: {
    tr: "Telefondan yönetilen gerçek bir kutu. Android uygulaması Bluetooth ile Arduino’ya bağlanıyor, kilidi yönetiyor ve sensör verilerini gösteriyor.",
    en: "A real box you control from your phone. The Android app connects to an Arduino over Bluetooth, runs the lock and shows sensor data.",
  },
  points: [
    {
      tr: "Kilidi açıp kapatıyor, şifreyi değiştiriyor.",
      en: "Locks and unlocks it, and changes the passcode.",
    },
    {
      tr: "LCD ekrana mesaj yolluyor.",
      en: "Sends messages to the LCD.",
    },
  ],
  tools: {
    tr: ".NET MAUI, Arduino, HC-05 / HC-06",
    en: ".NET MAUI, Arduino, HC-05 / HC-06",
  },
  quick: {
    description: {
      tr: "Telefondan Bluetooth ile kilitlenip açılan gerçek bir kutu.",
      en: "A real box locked and unlocked from a phone over Bluetooth.",
    },
    tools: {
      tr: ".NET MAUI, Arduino, HC-05 / HC-06",
      en: ".NET MAUI, Arduino, HC-05 / HC-06",
    },
  },
};
