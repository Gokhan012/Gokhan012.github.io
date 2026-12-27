import type { Localized, ProjectId } from "./types";

/** A project on the laptop screen of the first screen: the slide and its details. */
export interface Slide {
  id: ProjectId;
  title: Localized;
  summary: Localized;
  tools: Localized;
  about: Localized;
  points: readonly Localized[];
  /** The longer list of tools on the details page. */
  allTools: Localized;
}

const t = (tr: string, en: string): Localized => ({ tr, en });
const same = (text: string): Localized => ({ tr: text, en: text });

export const slides: readonly Slide[] = [
  {
    id: "tanikode",
    title: same("TanıKode"),
    summary: t("Kod asistanı ve bitirme projemiz", "Code assistant and graduation project"),
    tools: same("C#, Roslyn, WPF"),
    about: t(
      "Kodunu dışarıya veremeyen ekipler için, tamamen kendi bilgisayarında çalışan kod asistanı. Hâlâ geliştiriliyor.",
      "A code assistant that runs entirely on your own computer, for teams that cannot share their code. Still in progress.",
    ),
    points: [
      t("“Bunu değiştirirsem ne bozulur?” sorusuna kanıtlı cevap", "Answers “what breaks if I change this?”"),
      t("Yerel yapay zekâ cevaplar, derleyici verisi denetler", "Local AI answers, compiler data checks"),
      t("Üç kişilik bitirme projesi ekibi", "Graduation project team of three"),
    ],
    allTools: same("C#, .NET 10, Roslyn, WPF, SQLite"),
  },
  {
    id: "fiksera",
    title: same("Fiksera"),
    summary: t("Fikirleri toplulukla geliştiren platform", "A platform for growing ideas together"),
    tools: same("React, ASP.NET Core"),
    about: t(
      "Fikirlerin toplulukla birlikte bulunduğu, değerlendirildiği ve geliştirildiği web platformu.",
      "A web platform where a community finds, reviews and develops ideas together.",
    ),
    points: [
      t("Yazılım mühendisliği tasarım projesi", "Software engineering design project"),
      t("Üç kişilik ekip", "Team of three"),
    ],
    allTools: same("React, TypeScript, ASP.NET Core"),
  },
  {
    id: "crewup",
    title: same("CrewUp"),
    summary: t("Arkadaşlarla etkinlik planlama", "Event planning with friends"),
    tools: same("Flutter, Supabase"),
    about: t(
      "Kim geliyor, kim ne getiriyor, kim kime ne kadar borçlu: hepsi tek yerde.",
      "Who is coming, who brings what, who owes whom: all in one place.",
    ),
    points: [
      t("Fişin fotoğrafından tutar ve mağaza kendiliğinden dolar", "A receipt photo fills in the amount and shop"),
      t("Görev paylaşımı, oylama, mesajlaşma ve albüm", "Shared tasks, polls, chat and an album"),
      t("İki kişilik ekiple geliştirildi", "Built by a team of two"),
    ],
    allTools: same("Flutter, Riverpod, Supabase, Gemini"),
  },
  {
    id: "robot",
    title: t("Getir götür robotu", "Fetching robot"),
    summary: t("Gören, giden, getiren ev robotu", "A home robot that sees, goes and fetches"),
    tools: same("Android, Qwen, ESP32"),
    about: t(
      "Evde bir şeyi görüp gidip getirecek robot. Beyni ve yüzü, gövdeye gömülü bir telefon.",
      "A robot that will see, go and fetch at home. Its brain and face are a phone in the body.",
    ),
    points: [
      t("İlk hedef: kola kutusunu kavrayıp haznesine koymak", "First goal: put a cola can in its basket"),
      t("Şu an telefon uygulaması ve yüz animasyonları yapılıyor", "Building the phone app and face animations now"),
      t("Yapay zekâ modeli: Qwen 3.5 4B", "AI model: Qwen 3.5 4B"),
    ],
    allTools: same("Android, Qwen, ESP32"),
  },
  {
    id: "hoparlor",
    title: t("Ekranlı hoparlör", "Speaker with a screen"),
    summary: t("3,5 inç dokunmatik ekranlı, kendi tasarımım", "My own design with a 3.5-inch touchscreen"),
    tools: t("3B tasarım, Bluetooth", "3D design, Bluetooth"),
    about: t("Kasasını kendim tasarladığım Bluetooth hoparlör.", "A Bluetooth speaker with a case I designed myself."),
    points: [
      t("Ortasında 3,5 inç dokunmatik ekran var", "A 3.5-inch touchscreen in the middle"),
      t("İki yanda birer hoparlör", "One speaker on each side"),
      t("Arkada Tip-C girişi ve güç anahtarı", "USB-C port and power switch at the back"),
    ],
    allTools: t("3B tasarım, Bluetooth", "3D design, Bluetooth"),
  },
  {
    id: "kutu",
    title: same("Kutu"),
    summary: t("Telefondan açılan Bluetooth kutu", "A Bluetooth box you open by phone"),
    tools: same(".NET MAUI, Arduino"),
    about: t(
      "Telefondan yönetilen gerçek bir kutu. Android uygulaması Bluetooth ile Arduino’ya bağlanır.",
      "A real box you control by phone. The Android app connects to an Arduino over Bluetooth.",
    ),
    points: [
      t("Kilidi açıp kapatır, şifreyi değiştirir", "Locks, unlocks and changes the passcode"),
      t("LCD ekrana mesaj yollar", "Sends messages to the LCD"),
      t("Sensör verilerini gösterir", "Shows sensor data"),
    ],
    allTools: same(".NET MAUI, Arduino, HC-05 / HC-06"),
  },
  {
    id: "turnike",
    title: t("Yüz tanıyan turnike", "Face recognition turnstile"),
    summary: t("Canlılık kontrollü giriş sistemi", "Access control with a liveness check"),
    tools: same("Python, InsightFace, OpenCV"),
    about: t(
      "Yüzünü tanıdığı kişiyi geçiren giriş kontrol sistemi.",
      "An access control system that lets in people it knows.",
    ),
    points: [
      t("Göz kırpmayı izler: fotoğraf değil, canlı biri mi?", "Watches for blinks: a live person or a photo?"),
      t("Yüz karşılaştırması vektörel hesaplanır", "Compares faces with vector maths"),
      t("Kayıtlar arka planda yazılır, görüntü beklemez", "Writes records in the background"),
    ],
    allTools: same("Python, InsightFace, MediaPipe, OpenCV, SQLite"),
  },
  {
    id: "smart",
    title: same("SmartCapture"),
    summary: t("Kısayolla ekran görüntüsü aracı", "Screenshot tool with a shortcut"),
    tools: same("C#, .NET MAUI"),
    about: t(
      "Kısayol tuşuyla ekranın istediğin bölümünü yakalayan ekran görüntüsü aracı.",
      "A screenshot tool that captures any part of the screen with a shortcut key.",
    ),
    points: [
      t("Kısayol tuşuyla hemen açılır", "Opens at once with a shortcut key"),
      t("Yalnızca seçtiğin bölümü alır", "Captures only the part you pick"),
      t("Kaynak kodu GitHub’da açık", "Source code is on GitHub"),
    ],
    allTools: same("C#, .NET MAUI"),
  },
];

/** Small texts inside the pictures of the slides. */
export const slideTexts = {
  question: t("Değişirse ne etkilenir?", "What does a change affect?"),
  proof: t("3 yer bulundu, kanıtlı", "3 places found, with proof"),
  ideas: [
    t("Mahalle takas dolabı", "Street swap cupboard"),
    t("Sessiz çalışma haritası", "Quiet study map"),
    t("Ders notu arşivi", "Lecture note archive"),
  ],
  unlocked: t("KİLİT AÇIK", "UNLOCKED"),
  live: t("Canlı, geçebilir", "Live, may pass"),
  copy: t("Kopyala", "Copy"),
} as const;

/** Texts printed on the models. */
export const prints = {
  board: t("GÖKHAN KART", "GÖKHAN BOARD"),
  version: t("Gökhan Arda, sürüm 1.0", "Gökhan Arda, version 1.0"),
  reset: t("SIFIRLA", "RESET"),
  power: t("GÜÇ", "PWR"),
  data: t("VERİ", "DATA"),
  design: t("Tasarım: Gökhan Arda", "Design: Gökhan Arda"),
  place: t("İstanbul, 2026", "Istanbul, 2026"),
  battery: t("GÖKHAN PİL", "GÖKHAN BATTERY"),
  rechargeable: t("Li-Po, şarj edilebilir", "Li-Po, rechargeable"),
  warning: t("Ezmeyin, delmeyin, ateşe atmayın", "Do not crush, pierce or burn"),
  song: t("İlk Ses", "First Sound"),
} as const;
