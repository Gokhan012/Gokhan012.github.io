import type { Content, ContentName, Draft, MediaFile, State, Version } from "../../api.ts";
import type { JsonSchema } from "../logic/schema.ts";

const loc = (title: string, multiline = false, maxLength?: number, optional = false): JsonSchema => ({
  type: "object",
  title,
  multiline,
  optional,
  properties: {
    tr: { type: "string", title: "Türkçe", multiline, ...(maxLength ? { maxLength } : {}) },
    en: { type: "string", title: "İngilizce", multiline, ...(maxLength ? { maxLength } : {}) },
  },
  required: ["tr", "en"],
});

/** Mock JSON schemas mirroring docs/reviews/4.6-data-plan.md. Removable when connected to admin/server. */
export const MOCK_SCHEMA: Record<ContentName, JsonSchema> = {
  site: {
    type: "object",
    title: "Site ve bölümler",
    properties: {
      home: {
        type: "object",
        title: "Ana sayfa başlığı",
        properties: {
          title: loc("Sayfa başlığı", false, 80),
          description: loc("Sayfa açıklaması", true, 180),
        },
        required: ["title", "description"],
      },
      profile: {
        type: "object",
        title: "Profil",
        properties: {
          photo: { type: "string", title: "Profil fotoğrafı" },
          cv: loc("Özgeçmiş (PDF)", false, undefined, true),
          linkedin: { type: "string", title: "LinkedIn adresi" },
          lookingFor: {
            type: "object",
            title: "Ne arıyorum",
            properties: {
              on: { type: "boolean", title: "Sitede göster" },
              text: loc("Açıklama", true, 220, true),
            },
          },
          languages: {
            type: "array",
            title: "Diller",
            items: {
              type: "object",
              properties: {
                id: { type: "string", title: "Kimlik" },
                name: loc("Dil"),
                level: loc("Seviye"),
              },
            },
          },
          certificates: {
            type: "array",
            title: "Sertifikalar",
            items: {
              type: "object",
              properties: {
                id: { type: "string", title: "Kimlik" },
                name: loc("Sertifika adı"),
                issuer: loc("Kurum"),
                date: { type: "string", title: "Tarih (YYYY veya YYYY-AA)" },
                href: { type: "string", title: "Bağlantı veya PDF" },
              },
            },
          },
        },
      },
      sections: {
        type: "array",
        title: "Ana sayfa bölümleri",
        items: {
          type: "object",
          title: "Bölüm",
          properties: {
            id: { type: "string", title: "Bölüm kimliği", enum: ["hak", "projeler", "yetenek", "deneyim", "iletisim"] },
            visible: { type: "boolean", title: "Sitede göster" },
          },
          required: ["id", "visible"],
        },
      },
      quickOrder: { type: "array", title: "Hızlı bakış sırası", items: { type: "string", title: "Proje kimliği" } },
      skillOrder: { type: "array", title: "Yetenek sırası", items: { type: "string", title: "Yetenek kimliği" } },
      slideOrder: { type: "array", title: "Laptop slayt sırası", items: { type: "string", title: "Proje kimliği" } },
    },
  },
  projects: {
    type: "array",
    title: "Projeler",
    items: {
      type: "object",
      title: "Proje",
      properties: {
        id: { type: "string", title: "Kimlik" },
        visible: { type: "boolean", title: "Sitede göster" },
        slug: loc("Sayfa adresi (slug)"),
        name: loc("Proje adı", false, 60),
        summary: loc("Kısa özet", true, 160),
        role: loc("Rolüm", false, 80, true),
        team: loc("Ekip", false, 80, true),
        start: { type: "string", title: "Başlangıç (YYYY-AA)", optional: true },
        end: { type: "string", title: "Bitiş (YYYY-AA)", optional: true },
      },
    },
  },
  experience: {
    type: "array",
    title: "Deneyim ve eğitim",
    items: {
      type: "object",
      title: "Kayıt",
      properties: {
        id: { type: "string", title: "Kimlik" },
        visible: { type: "boolean", title: "Sitede göster" },
        title: loc("Başlık", false, 90),
        text: loc("Açıklama", true, 320),
        start: { type: "string", title: "Başlangıç (YYYY veya YYYY-AA)", optional: true },
        end: { type: "string", title: "Bitiş (YYYY veya YYYY-AA)", optional: true },
      },
      required: ["id", "title", "text"],
    },
  },
  skills: {
    type: "array",
    title: "Yetenekler",
    items: {
      type: "object",
      title: "Yetenek",
      properties: {
        id: { type: "string", title: "Kimlik" },
        visible: { type: "boolean", title: "Sitede göster" },
        name: loc("Yetenek adı", false, 60),
        projects: { type: "array", title: "İlgili projeler", items: { type: "string", title: "Proje kimliği" } },
      },
      required: ["id", "name"],
    },
  },
  phone: {
    type: "object",
    title: "Telefon ekranı",
    properties: {
      phoneTexts: {
        type: "object",
        title: "Genel metinler",
        properties: {
          myApps: loc("Uygulamalarım başlığı"),
          tapAnIcon: loc("Simgeye dokun ipucu"),
          about: loc("Hakkında düğmesi"),
        },
      },
      crewUpSample: {
        type: "object",
        title: "CrewUp örnek ekranı",
        properties: {
          title: loc("Etkinlik başlığı"),
          amount: loc("Tutar"),
        },
      },
    },
  },
  laptop: {
    type: "object",
    title: "Laptop ekranı",
    properties: {
      slideTexts: {
        type: "object",
        title: "Slayt yazıları",
        properties: {
          question: loc("Örnek soru"),
          proof: loc("Kanıt satırı"),
          unlocked: loc("Kutu açık etiketi"),
          live: loc("Canlı etiketi"),
          copy: loc("Kopyala düğmesi"),
        },
      },
      prints: {
        type: "object",
        title: "Kart ve hoparlör baskıları",
        properties: {
          board: loc("Kart adı"),
          song: loc("Şarkı adı"),
        },
      },
    },
  },
  labels: {
    type: "object",
    title: "Sahne etiketleri",
    properties: {
      board: {
        type: "object",
        title: "Devre kartı etiketleri",
        properties: {
          usbTitle: loc("USB girişi başlığı"),
          usbNote: loc("USB girişi açıklaması"),
          chipTitle: loc("Mikrodenetleyici başlığı"),
          chipNote: loc("Mikrodenetleyici açıklaması"),
        },
      },
      phone: {
        type: "object",
        title: "Telefon etiketleri",
        properties: {
          cameraTitle: loc("Ön kamera başlığı"),
          cameraNote: loc("Ön kamera açıklaması"),
        },
      },
    },
  },
  questions: {
    type: "object",
    title: "TanıKode soruları",
    properties: {
      questions: {
        type: "array",
        title: "Örnek sorular",
        items: {
          type: "object",
          title: "Soru",
          properties: {
            id: { type: "string", title: "Kimlik" },
            question: loc("Soru metni"),
            answer: loc("Kısa yanıt (ekran)"),
            longAnswer: loc("Uzun yanıt (sayfa)", true),
          },
        },
      },
    },
  },
  texts: {
    type: "object",
    title: "Diğer yazılar",
    properties: {
      shell: {
        type: "object",
        title: "Giriş metinleri",
        properties: {
          intro: loc("Giriş cümlesi", true, 160),
          quickView: loc("Hızlı bakış düğmesi"),
        },
      },
      portfolio: {
        type: "object",
        title: "İletişim",
        properties: {
          email: { type: "string", title: "E-posta adresi" },
          githubHref: { type: "string", title: "GitHub adresi" },
        },
      },
      notFound: {
        type: "object",
        title: "404 sayfası",
        properties: {
          title: loc("Sekme başlığı"),
          heading: loc("Ana başlık"),
          back: loc("Ana sayfaya dön"),
        },
      },
    },
  },
};

export const MOCK_CONTENT: Content = {
  site: {
    home: {
      title: { tr: "Gökhan Arda", en: "Gökhan Arda" },
      description: {
        tr: "Devre kartından telefona, robottan bilgisayara yazılım geliştiriyorum.",
        en: "I build software for circuit boards, phones, robots and computers.",
      },
    },
    profile: {
      photo: "/media/profil-ornek.webp",
      cv: { tr: "/media/gokhan-arda-cv-tr.pdf", en: "" },
      linkedin: "https://www.linkedin.com/in/example",
      lookingFor: {
        on: true,
        text: {
          tr: "Yazılım geliştirme ve gömülü sistemler alanında tam zamanlı fırsatlara açığım.",
          en: "",
        },
      },
      languages: [
        { id: "tr", name: { tr: "Türkçe", en: "Turkish" }, level: { tr: "Ana dil", en: "Native" } },
        { id: "en", name: { tr: "İngilizce", en: "English" }, level: { tr: "B2", en: "B2" } },
      ],
      certificates: [
        {
          id: "cert-1",
          name: { tr: "Örnek Sertifika", en: "Sample Certificate" },
          issuer: { tr: "Örnek Kurum", en: "Sample Organization" },
          date: "2025-05",
          href: "/media/ornek-sertifika.pdf",
        },
      ],
    },
    sections: [
      { id: "hak", visible: true },
      { id: "projeler", visible: true },
      { id: "yetenek", visible: true },
      { id: "deneyim", visible: true },
      { id: "iletisim", visible: true },
    ],
    quickOrder: ["tanikode", "crewup", "robot"],
    skillOrder: ["csharp", "flutter", "react"],
    slideOrder: ["tanikode", "crewup", "robot"],
  },
  projects: [
    {
      id: "tanikode",
      visible: true,
      slug: { tr: "tanikode", en: "tanikode" },
      name: { tr: "TanıKode", en: "TanıKode" },
      summary: { tr: "Kod asistanı ve bitirme projemiz.", en: "Code assistant and graduation project." },
      role: { tr: "Geliştirici", en: "Developer" },
      team: { tr: "3 kişi", en: "3 people" },
      start: "2025-09",
      end: "",
      points: [
        {
          id: "p1",
          text: { tr: "Yerel yapay zekâ cevaplar, derleyici verisi denetler", en: "Local AI answers, compiler data verifies" },
        },
      ],
      links: [{ id: "l1", href: "https://github.com/Gokhan012", label: { tr: "GitHub", en: "GitHub" } }],
      chapters: [
        {
          id: "c1",
          title: { tr: "Nasıl çalışır?", en: "How does it work?" },
          text: { tr: "Kod tabanını Roslyn ile çözer ve kanıtlı yanıt verir.", en: "" },
        },
      ],
      screenshots: [
        { src: "/media/tanikode-ekran.webp", width: 1200, height: 750, alt: { tr: "TanıKode arayüzü", en: "TanıKode interface" } },
      ],
      video: { src: "", poster: "", alt: { tr: "", en: "" } },
    },
    {
      id: "crewup",
      visible: true,
      slug: { tr: "crewup", en: "crewup" },
      name: { tr: "CrewUp", en: "CrewUp" },
      summary: { tr: "Arkadaşlarla etkinlik planlama.", en: "Event planning with friends." },
      role: { tr: "Mobil geliştirici", en: "Mobile developer" },
      team: { tr: "2 kişi", en: "2 people" },
      start: "2024-10",
      end: "2025-01",
      points: [
        {
          id: "p2",
          text: { tr: "Fiş okutma, görev paylaşımı ve ortak karar oylaması", en: "Receipt scanning, shared tasks and voting" },
        },
      ],
      links: [{ id: "l2", href: "https://github.com/Gokhan012", label: { tr: "Kaynak kodu", en: "Source code" } }],
      chapters: [],
      screenshots: [],
      video: { src: "", poster: "", alt: { tr: "", en: "" } },
    },
  ],
  experience: [
    {
      id: "education",
      visible: true,
      title: { tr: "Bilgisayar Mühendisliği", en: "Computer Engineering" },
      text: { tr: "Lisans eğitimi ve bitirme projesi.", en: "Undergraduate degree and graduation project." },
      start: "2021-09",
      end: "2026-06",
    },
  ],
  skills: [
    { id: "csharp", visible: true, name: { tr: "C# ve .NET", en: "C# and .NET" }, projects: ["tanikode"] },
    { id: "flutter", visible: true, name: { tr: "Flutter", en: "Flutter" }, projects: ["crewup"] },
    { id: "react", visible: true, name: { tr: "React ve TypeScript", en: "React and TypeScript" }, projects: [] },
  ],
  phone: {
    phoneTexts: {
      myApps: { tr: "Geliştirdiğim uygulamalar", en: "Apps I built" },
      tapAnIcon: { tr: "Tanıtımı için simgeye dokun", en: "Tap an icon to explore" },
      about: { tr: "Uygulama hakkında", en: "About this app" },
    },
    crewUpSample: {
      title: { tr: "Sahil kampı", en: "Beach camp" },
      amount: { tr: "240 TL", en: "$12" },
    },
  },
  laptop: {
    slideTexts: {
      question: { tr: "Değişirse ne etkilenir?", en: "What does a change affect?" },
      proof: { tr: "3 yer bulundu, kanıtlı", en: "3 places found, with proof" },
      unlocked: { tr: "KİLİT AÇIK", en: "UNLOCKED" },
      live: { tr: "Canlı tanıma", en: "Live match" },
      copy: { tr: "Kopyala", en: "Copy" },
    },
    prints: {
      board: { tr: "GÖKHAN KART", en: "GÖKHAN BOARD" },
      song: { tr: "İlk Ses", en: "First Sound" },
    },
  },
  labels: {
    board: {
      usbTitle: { tr: "USB girişi", en: "USB port" },
      usbNote: { tr: "Kod yükleme ve besleme", en: "Code upload and power" },
      chipTitle: { tr: "Mikrodenetleyici", en: "Microcontroller" },
      chipNote: { tr: "Dokun, programımı çalıştır", en: "Tap to run my program" },
    },
    phone: {
      cameraTitle: { tr: "Ön kamera", en: "Front camera" },
      cameraNote: { tr: "Robotta yüzleri bununla izleyecek", en: "Tracks faces on the robot" },
    },
  },
  questions: {
    questions: [
      {
        id: "q1",
        question: { tr: "Topla değişirse ne etkilenir?", en: "What breaks if Topla changes?" },
        answer: { tr: "3 yer etkilenir: ödeme, fatura ve bir test.", en: "3 places: payment, invoice and a test." },
        longAnswer: {
          tr: "Üç yer etkilenir: ödeme, fatura ve bir test.",
          en: "Three places are affected: payment, invoice and a test.",
        },
      },
    ],
  },
  texts: {
    shell: {
      intro: {
        tr: "Devre kartından telefona, robottan bilgisayara yazılım geliştiriyorum.",
        en: "I build software for circuit boards, phones, robots and computers.",
      },
      quickView: { tr: "Hızlı bakış", en: "Quick view" },
    },
    portfolio: {
      email: "ornek@example.com",
      githubHref: "https://github.com/Gokhan012",
    },
    notFound: {
      title: { tr: "Sayfa bulunamadı", en: "Page not found" },
      heading: { tr: "Bu sayfa bulunamadı", en: "This page could not be found" },
      back: { tr: "Ana sayfaya dön", en: "Back to home" },
    },
  },
};

export const MOCK_MEDIA: MediaFile[] = [
  { src: "/media/profil-ornek.webp", kind: "image", bytes: 42800, width: 600, height: 600, usedBy: ["Profil"] },
  { src: "/media/tanikode-ekran.webp", kind: "image", bytes: 98400, width: 1200, height: 750, usedBy: ["Projeler › TanıKode"] },
  { src: "/media/gokhan-arda-cv-tr.pdf", kind: "pdf", bytes: 184200, usedBy: ["Profil › Özgeçmiş (TR)"] },
  { src: "/media/eski-ekran.webp", kind: "image", bytes: 64100, width: 1200, height: 750, usedBy: [] },
];

export const MOCK_DRAFTS: Draft[] = [
  {
    id: "taslak-sensor",
    list: "projects",
    entry: {
      id: "taslak-sensor",
      visible: false,
      slug: { tr: "yeni-sensor", en: "new-sensor" },
      name: { tr: "Yeni Sensör Kartı (Taslak)", en: "" },
      summary: { tr: "Henüz tamamlanmadı, yalnızca bu bilgisayarda duruyor.", en: "" },
    },
    changed: "2027-01-01 19:20",
  },
];

export const MOCK_HISTORY: Version[] = [
  { commit: "4f36bd8", date: "2027-01-01 18:10", summary: "Bölüm B iyileştirmeleri ve kontrast düzeltmeleri" },
  { commit: "608611a", date: "2027-01-01 14:30", summary: "İçerik verisi planı güncellendi" },
  { commit: "92ab310", date: "2026-12-30 21:05", summary: "TanıKode açıklamaları düzenlendi" },
];

export function createInitialMockState(): State {
  return {
    content: structuredClone(MOCK_CONTENT),
    version: "mock-v1",
    schema: MOCK_SCHEMA,
    problems: [],
    media: structuredClone(MOCK_MEDIA),
    drafts: structuredClone(MOCK_DRAFTS),
    preview: "mock://preview",
    unsent: true,
    canPublish: false,
    cannotPublishBecause: "Görev 1.8 tamamlanana kadar canlı yayına alma kapalıdır. Değişiklikler develop dalına gönderilir.",
  };
}
