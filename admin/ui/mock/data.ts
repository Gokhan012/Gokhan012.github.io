import type { Content, ContentName, Draft, MediaFile, State, Version } from "../../api.ts";
import type { JsonSchema } from "../logic/schema.ts";

const loc = (title: string, multiline = false, maxLength?: number, optional = false): JsonSchema => ({
  type: "object",
  title,
  multiline,
  localized: true,
  optional,
  properties: {
    tr: { type: "string", title: "Türkçe", multiline, ...(maxLength ? { maxLength } : {}) },
    en: { type: "string", title: "İngilizce", multiline, ...(maxLength ? { maxLength } : {}) },
  },
  required: ["tr", "en"],
});

const mediaSchema: JsonSchema = {
  type: "object",
  title: "Görsel",
  properties: {
    src: { type: "string", title: "Dosya", optional: true },
    width: { type: "integer", title: "Genişlik" },
    height: { type: "integer", title: "Yükseklik" },
    alt: loc("Alternatif metin", false, undefined, true),
  },
};

/** Mock JSON schemas mirroring content-check/schema.ts from task/4.6-content. Removable when connected to admin/server. */
export const MOCK_SCHEMA: Record<ContentName, JsonSchema> = {
  site: {
    type: "object",
    title: "Site ve bölümler",
    properties: {
      home: {
        type: "object",
        title: "Ana sayfa",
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
          photo: mediaSchema,
          cv: { ...loc("Özgeçmiş dosyası", false, undefined, true), perLanguage: true },
          linkedin: { type: "string", title: "LinkedIn", optional: true },
          lookingFor: {
            type: "object",
            title: "Ne arıyorum",
            properties: {
              on: { type: "boolean", title: "Göster" },
              text: loc("Arayış", true, 220, true),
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
              title: "Sertifika",
              properties: {
                id: { type: "string", title: "Kimlik" },
                name: loc("Sertifika"),
                issuer: loc("Kurum"),
                date: { type: "string", title: "Tarih", optional: true },
                href: { type: "string", title: "Bağlantı", optional: true },
                file: { type: "string", title: "Dosya", optional: true },
              },
            },
          },
        },
      },
      sections: {
        type: "array",
        title: "Ana sayfa bölümleri",
        minItems: 5,
        maxItems: 5,
        items: {
          type: "object",
          title: "Bölüm",
          properties: {
            id: { type: "string", title: "Bölüm", enum: ["hak", "projeler", "yetenek", "deneyim", "iletisim"] },
            visible: { type: "boolean", title: "Görünür" },
          },
          required: ["id", "visible"],
        },
      },
      quickOrder: { type: "array", title: "Hızlı bakış sırası", items: { type: "string", title: "Proje" } },
      skillOrder: { type: "array", title: "Yeteneklerdeki proje sırası", items: { type: "string", title: "Proje" } },
      slideOrder: { type: "array", title: "Slayt sırası", items: { type: "string", title: "Proje" } },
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
        visible: { type: "boolean", title: "Görünür" },
        slug: loc("Sayfa adresi"),
        name: loc("Proje adı", false, 60),
        tags: { type: "array", title: "Etiketler", items: { type: "string", enum: ["mobil", "masa", "web", "donanim", "ai"] } },
        inProgress: { type: "boolean", title: "Geliştiriliyor" },
        description: loc("Açıklama", true, 260),
        tools: loc("Araçlar", false, undefined, true),
        role: loc("Rol", false, 80, true),
        team: loc("Ekip", false, 80, true),
        start: { type: "string", title: "Başlangıç", optional: true },
        end: { type: "string", title: "Bitiş", optional: true },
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
        name: loc("Yetenek", false, 60),
        projects: { type: "array", title: "İlgili projeler", items: { type: "string", title: "Proje" } },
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
        title: "Sayfa bulunamadı ekranı",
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
      photo: { src: "/media/profil-ornek.webp", width: 600, height: 600, alt: { tr: "Gökhan Arda", en: "Gökhan Arda" } },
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
          href: "",
          file: "/media/ornek-sertifika.pdf",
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
    quickOrder: ["tanikode", "crewup"],
    skillOrder: ["tanikode", "crewup"],
    slideOrder: ["tanikode", "crewup"],
  },
  projects: [
    {
      id: "tanikode",
      visible: true,
      slug: { tr: "tanikode", en: "tanikode" },
      name: { tr: "TanıKode", en: "TanıKode" },
      tags: ["masa", "ai"],
      inProgress: true,
      description: { tr: "Kod asistanı ve bitirme projemiz.", en: "Code assistant and graduation project." },
      tools: { tr: "C#, .NET, Roslyn", en: "C#, .NET, Roslyn" },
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
      quick: {
        description: { tr: "Yerel kod asistanı.", en: "Local code assistant." },
        tools: { tr: "C#, Roslyn", en: "C#, Roslyn" },
      },
      chapters: [
        {
          id: "c1",
          title: { tr: "Nasıl çalışır?", en: "How does it work?" },
          text: { tr: "Kod tabanını Roslyn ile çözer ve kanıtlı yanıt verir.", en: "" },
        },
      ],
      screenshots: [
        { id: "s1", src: "/media/tanikode-ekran.webp", width: 1200, height: 750, alt: { tr: "TanıKode arayüzü", en: "TanıKode interface" } },
      ],
      video: { src: "", poster: "", alt: { tr: "", en: "" } },
    },
    {
      id: "crewup",
      visible: true,
      slug: { tr: "crewup", en: "crewup" },
      name: { tr: "CrewUp", en: "CrewUp" },
      tags: ["mobil"],
      inProgress: false,
      description: { tr: "Arkadaşlarla etkinlik planlama.", en: "Event planning with friends." },
      tools: { tr: "Flutter, Supabase", en: "Flutter, Supabase" },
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
      quick: {
        description: { tr: "Grupça etkinlik planlama uygulaması.", en: "Group event planning app." },
        tools: { tr: "Flutter", en: "Flutter" },
      },
      chapters: [],
      screenshots: [],
      video: { src: "", poster: "", alt: { tr: "", en: "" } },
    },
  ],
  experience: [
    {
      id: "education",
      title: { tr: "Bilgisayar Mühendisliği", en: "Computer Engineering" },
      text: { tr: "Lisans eğitimi ve bitirme projesi.", en: "Undergraduate degree and graduation project." },
      start: "2021-09",
      end: "2026-06",
    },
  ],
  skills: [
    { id: "csharp", name: { tr: "C# ve .NET", en: "C# and .NET" }, projects: ["tanikode"] },
    { id: "flutter", name: { tr: "Flutter", en: "Flutter" }, projects: ["crewup"] },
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
  { src: "/media/profil-ornek.webp", kind: "image", bytes: 42800, width: 600, height: 600, usedBy: ["Profil"], draft: false },
  { src: "/media/tanikode-ekran.webp", kind: "image", bytes: 98400, width: 1200, height: 750, usedBy: ["Projeler › TanıKode"], draft: false },
  { src: "/media/gokhan-arda-cv-tr.pdf", kind: "pdf", bytes: 184200, usedBy: ["Profil › Özgeçmiş (TR)"], draft: false },
  { src: "/media/ornek-sertifika.pdf", kind: "pdf", bytes: 91200, usedBy: ["Profil › Sertifikalar"], draft: false },
  { src: "/media/eski-ekran.webp", kind: "image", bytes: 64100, width: 1200, height: 750, usedBy: [], draft: false },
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
      description: { tr: "Henüz tamamlanmadı, yalnızca bu bilgisayarda duruyor.", en: "" },
      role: { tr: "", en: "" },
      team: { tr: "", en: "" },
      start: "",
      end: "",
      points: [],
      links: [],
      chapters: [],
      screenshots: [],
      video: { src: "", poster: "", alt: { tr: "", en: "" } },
    },
    changed: "2027-01-01 19:20",
  },
];

export const MOCK_HISTORY: Version[] = [
  { commit: "4f36bd8", date: "2027-01-01 18:10", summary: "Kontrast düzeltmeleri ve sahne iyileştirmeleri", places: ["Projeler", "Sahne etiketleri"] },
  { commit: "608611a", date: "2027-01-01 14:30", summary: "İçerik verisi güncellendi", places: ["Profil", "Deneyim ve eğitim"] },
  { commit: "92ab310", date: "2026-12-30 21:05", summary: "TanıKode açıklamaları düzenlendi", places: ["Projeler"] },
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
    cannotPublishBecause: "Canlı yayına alma henüz açılmadı. Değişikliklerin şimdilik hazırlık sürümüne gönderilir.",
  };
}
