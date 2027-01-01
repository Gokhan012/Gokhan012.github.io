import { z } from "zod";

// The limits on texts drawn in the scene are the longest original value in each slot
// (both languages) plus 15%, rounded down. Keep them independent from editable data.
const object = z.strictObject;
const id = z
  .string()
  .regex(/^[a-z][a-z0-9-]*$/)
  .meta({ title: "Kimlik" });
const number = z.int().nonnegative();
const date = z
  .string()
  .regex(/^(?:[1-9]\d{3}(?:-(?:0[1-9]|1[0-2]))?)?$/)
  .meta({ title: "Tarih", optional: true });
const address = z.string().meta({ title: "Bağlantı", optional: true });
const file = z.string().meta({ title: "Dosya", optional: true });
const media = object({
  src: file,
  width: number.describe("Genişlik"),
  height: number.describe("Yükseklik"),
  alt: text("Alternatif metin", 0, true),
});
const link = object({ id, href: z.string().min(1).describe("Bağlantı"), label: text("Bağlantı metni") });

function text(title: string, limit = 0, optional = false, multiline = false) {
  const value = limit ? z.string().max(limit) : z.string();
  return object({ tr: value, en: value }).meta({ title, optional, multiline, localized: true });
}
const point = (limit = 0) => object({ id, text: text("Madde", limit, false, true) });
const section = z.enum(["hak", "projeler", "yetenek", "deneyim", "iletisim"]);
export const knownProjects = [
  "tanikode",
  "crewup",
  "robot",
  "fiksera",
  "kutu",
  "turnike",
  "smart",
  "hoparlor",
] as const;
export const site = object({
  home: object({ title: text("Sayfa başlığı"), description: text("Sayfa açıklaması", 0, false, true) }),
  profile: object({
    photo: media,
    cv: object({ tr: file, en: file }).meta({ title: "Özgeçmiş dosyası", optional: true, perLanguage: true }),
    linkedin: address,
    lookingFor: object({ on: z.boolean().describe("Göster"), text: text("Arayış", 0, true, true) }),
    languages: z.array(object({ id, name: text("Dil"), level: text("Seviye") })),
    certificates: z.array(object({ id, name: text("Sertifika"), issuer: text("Kurum"), date, href: address, file })),
  }),
  sections: z.array(object({ id: section, visible: z.boolean().meta({ title: "Görünür" }) })).length(5),
  quickOrder: z.array(id).meta({ title: "Hızlı bakış sırası" }),
  skillOrder: z.array(id).meta({ title: "Yeteneklerdeki proje sırası" }),
  slideOrder: z.array(id).meta({ title: "Slayt sırası" }),
});
const experience = z.array(
  object({
    id,
    title: text("Başlık"),
    text: text("Açıklama", 0, false, true),
    start: date,
    end: date,
    ongoing: z.boolean().meta({ title: "Devam ediyor" }),
  }),
);
const skills = z.array(object({ id, name: text("Yetenek"), projects: z.array(id) }));
const slide = object({
  title: text("Başlık", 29),
  summary: text("Özet", 49),
  tools: text("Araçlar", 31),
  about: text("Hakkında", 133, false, true),
  allTools: text("Tüm araçlar", 52),
  points: z.array(point(63)).max(3),
});
const projects = z.array(
  object({
    id,
    visible: z.boolean().meta({ title: "Görünür" }),
    slug: text("Adres"),
    name: text("Proje adı"),
    tags: z.array(z.enum(["mobil", "masa", "web", "donanim", "ai"])).meta({ title: "Etiketler" }),
    inProgress: z.boolean().meta({ title: "Geliştiriliyor" }),
    description: text("Açıklama", 0, false, true),
    points: z.array(point()),
    tools: text("Araçlar", 0, true),
    links: z.array(link),
    quick: object({ description: text("Özet", 0, false, true), tools: text("Araçlar") }),
    chapters: z.array(
      object({
        id,
        title: text("Başlık", 19),
        text: text("Metin", 117, false, true),
      }),
    ),
    slide: slide.optional().meta({ title: "Dizüstü slaytı", optional: true }),
    role: text("Rol", 0, true),
    team: text("Ekip", 0, true),
    start: date,
    end: date,
    screenshots: z.array(media.extend({ id })),
    video: object({ src: file, poster: file, alt: text("Video açıklaması", 0, true) }),
  }),
);

const texts = object({
  shell: object({
    intro: text("Giriş metni", 0, false, true),
    quickView: text("Hızlı bakış"),
    header: object({
      otherLanguage: text("Diğer dilin kısaltması"),
      changeLanguage: text("İngilizceye geç"),
      night: text("Gece modu"),
      sound: text("Ses efektleri"),
      sectionsLabel: text("Bölümler"),
      sections: object({
        hak: text("Hakkımda"),
        projeler: text("Projeler"),
        deneyim: text("Deneyim"),
        iletisim: text("İletişim"),
      }),
      stopsLabel: text("Duraklar"),
      stops: z.array(text("Durak adı")).length(4),
    }),
    stage: object({
      preparing: text("Kart hazırlanıyor"),
      model: text("Model açıklaması"),
      dragHint: text("Sağa sola çevir"),
      down: text("Aşağı in"),
      startAutoplay: text("Kendiliğinden geçişi başlat"),
      stopAutoplay: text("Kendiliğinden geçişi durdur"),
      closeView: text("Yakın görünümü kapat"),
    }),
    phone: object({
      title: text("Başlık"),
      text: text("Metin"),
      homeScreen: text("Ana ekran"),
    }),
    robot: object({
      title: text("Başlık"),
      text: text("Metin", 0, false, true),
      showAnimations: text("Animasyonlarını göster"),
      previousAnimation: text("Önceki animasyon"),
      nextAnimation: text("Sonraki animasyon"),
      animations: z.array(text("Animasyon adı")).length(14),
      drive: text("Robotu sür"),
      forward: text("İleri"),
      back: text("Geri"),
      left: text("Sola dön"),
      right: text("Sağa dön"),
      fetchLabel: text("Ne getirsin?"),
      items: object({
        can: text("Kola"),
        elma: text("Elma"),
        bardak: text("Bardak"),
      }),
      fetchAll: text("Hepsini topla"),
      fetchRest: text("Kalanları topla"),
      startAgain: text("Baştan başlat"),
      working: text("Çalışıyor…"),
      distanceUnit: text("Mesafe birimi", 2),
      cameraLooks: text("Kamera bakıyor"),
      cameraSees: text("Kamera görüyor:"),
      says: object({
        start: text("Başlangıç yönergesi"),
        toCan: text("Kolaya yanaşıyor."),
        toElma: text("Elmaya yanaşıyor."),
        toBardak: text("Bardağa yanaşıyor."),
        grabbed: text("Kavradı, haznesine koyuyor."),
        next: text("Aldım. Sıradaki hangisi?"),
        all: text("Hepsi haznede. İstersen onlarla gez."),
        blocked: text("Önümde bir şey var, geri çekiliyorum."),
        returning: text("Eşyaları yerine koyuyor."),
      }),
    }),
    laptop: object({
      title: text("Başlık"),
      previousProject: text("Önceki proje"),
      nextProject: text("Sonraki proje"),
      details: text("Ayrıntıları göster"),
      zoomOut: text("Uzaklaş"),
      ask: text("TanıKode’ye soru sor"),
      gathering: text("Ekranda kanıt topluyor…"),
      sampleNote: text("Örnek açıklaması", 0, false, true),
    }),
    board: object({
      locked: text("Kutu kilitlendi"),
      unlocked: text("Kilit açıldı"),
      byBluetooth: text("Komut telefondan Bluetooth ile geldi."),
      restarted: text("Kart yeniden başladı"),
      fromStart: text("Program baştan çalışıyor."),
      running: text("Program çalışıyor"),
      lights: text("Işıklar sırayla yanıyor."),
    }),
  }),
  portfolio: object({
    about: object({
      title: text("Başlık"),
      lead: text("Giriş", 0, false, true),
      facts: z.array(
        object({
          id,
          label: text("Etiket"),
          value: text("Değer"),
        }),
      ),
    }),
    projects: object({
      title: text("Başlık"),
      filterLabel: text("Projeleri süz"),
      filters: object({
        all: text("Hepsi"),
        mobil: text("Mobil"),
        masa: text("Masaüstü"),
        web: text("Web"),
        donanim: text("Donanım"),
        ai: text("Yapay zekâ"),
      }),
      inProgress: text("Geliştiriliyor"),
      page: text("Proje sayfası"),
      tryOnLaptop: text("Laptopta dene"),
      playSpeaker: text("Masadaki hoparlörü çal"),
      speakerAlt: text("Ekranlı hoparlör"),
    }),
    demos: object({
      tanikode: object({
        steps: z
          .array(
            object({
              title: text("Başlık"),
              text: text("Metin"),
            }),
          )
          .length(4),
      }),
      crewup: object({
        prompt: text("Yönerge"),
        whoPaid: text("kim ödedi?"),
        perPerson: text("Kişi başı"),
        settled: text("Ödeşildi"),
        currency: text("TL"),
        people: z.array(text("Kişi adı")).length(3),
        expenses: z
          .array(
            object({
              name: text("Ad"),
              amount: number,
              payer: number.max(2),
            }),
          )
          .length(3),
      }),
      robotFace: object({
        title: text("Başlık"),
        description: text("Açıklama", 0, false, true),
        canvasLabel: text("Robotun yüzü: iki göz"),
        cola: text("Kola"),
        apple: text("Elma"),
        cup: text("Bardak"),
        dance: text("Dans et"),
      }),
      fiksera: object({
        prompt: text("Yönerge"),
        pointsUnit: text("puan"),
        ideas: z.array(
          object({
            id,
            title: text("Başlık"),
            votes: number,
          }),
        ),
      }),
      kutu: object({
        lockedLine: text("KUTU KİLİTLİ"),
        unlockedLine: text("KUTU AÇIK"),
        defaultMessage: text("Merhaba"),
        inputLabel: text("Ekrana mesaj yolla"),
        placeholder: text("En çok 16 harf"),
        lock: text("Kilitle"),
        unlock: text("Kilidi aç"),
      }),
      turnike: object({
        eyeOpenness: text("Göz açıklığı"),
        waiting: text("Kırpma bekleniyor"),
        watching: text("Gözlere bakıyor"),
        liveOk: text("Göz kırptı: canlı, geçebilir"),
        photoNo: text("Hiç kırpmadı: fotoğraf, geçemez"),
        blinkButton: text("Göz kırp"),
        photoButton: text("Fotoğraf göster"),
      }),
      smartCapture: object({
        frameLabel: text("Çerçeve yönergesi", 0, false, true),
        captureButton: text("Yakala"),
        hint: text("Çerçeveyi sürükle, köşesinden boyutlandır."),
        capturedUnit: text("piksel yakalandı"),
        canvasLabel: text("Yakalanan bölüm"),
      }),
    }),
    skills: object({
      title: text("Başlık"),
      prompt: text("Yönerge"),
    }),
    experience: object({
      title: text("Başlık"),
    }),
    contact: object({
      title: text("Başlık"),
      lead: text("Giriş"),
      email: z.email(),
      githubHref: z.string().min(1),
      githubLabel: text("GitHub bağlantı metni"),
      copy: text("Adresi kopyala"),
      copied: text("Kopyalandı"),
      copyFailed: text("Kopyalanamadı, basılı tut"),
      quickView: text("Hızlı bakış"),
      subjectGroupLabel: text("Konu"),
      subjects: object({
        proje: text("Proje fikri"),
        staj: text("Staj"),
        is: text("İş teklifi"),
      }),
      noteLabel: text("Notun"),
      notePlaceholder: text("Not örneği"),
      openEmail: text("E-posta uygulamasında aç"),
      howMadeSummary: text("Bu site nasıl yapıldı?"),
      howMadeParagraphs: z.array(point()),
    }),
    extras: object({
      cv: text("Özgeçmiş düğmesi"),
      linkedin: text("LinkedIn düğmesi"),
      languages: text("Diller başlığı"),
      certificates: text("Sertifikalar başlığı"),
      showCertificate: text("Sertifika bağlantısı"),
      role: text("Rol başlığı"),
      team: text("Ekip başlığı"),
      dates: text("Tarih başlığı"),
      present: text("Süren tarih"),
      gallery: text("Görseller bölümü"),
      enlarged: text("Büyütülmüş görsel"),
      close: text("Görseli kapat"),
      previous: text("Önceki görsel"),
      next: text("Sonraki görsel"),
    }),
    quickView: object({
      close: text("Kapat"),
      name: text("Ad"),
      bio: text("Kısa tanıtım", 0, false, true),
      projectsTitle: text("Projeler"),
    }),
  }),
  notFound: object({
    title: text("Başlık"),
    heading: text("Bu adreste bir şey yok"),
    back: text("Ana sayfaya dön"),
  }),
});

const phone = object({
  apps: object({
    crewup: object({
      name: text("Ad", 6),
      kind: text("Tür", 28),
      description: text("Açıklama", 83, false, true),
      points: z.array(point(42)).max(3),
      tools: text("Araçlar", 40),
      state: text("Durum", 32),
    }),
    kutu: object({
      name: text("Ad", 4),
      kind: text("Tür", 36),
      description: text("Açıklama", 96, false, true),
      points: z.array(point(39)).max(3),
      tools: text("Araçlar", 37),
      state: text("Durum", 11),
    }),
    robot: object({
      name: text("Ad", 5),
      kind: text("Tür", 35),
      description: text("Açıklama", 120, false, true),
      points: z.array(point(40)).max(3),
      tools: text("Araçlar", 23),
      state: text("Durum", 16),
    }),
  }),
  phoneTexts: object({
    myApps: text("Geliştirdiğim uygulamalar", 28),
    tapAnIcon: text("Tanıtımı için simgeye dokun", 31),
    about: text("Hakkında", 19),
    tools: text("Araçlar", 13),
  }),
  crewUpSample: object({
    title: text("Başlık", 12),
    summary: text("Özet", 28),
    tasks: z
      .array(
        object({
          name: text("Ad", 9),
          who: text("Kişi", 9),
          colour: z.string().regex(/^#[a-f0-9]{6}$/i),
        }),
      )
      .length(3),
    owed: text("Sana borçlular", 16),
    amount: text("Tutar", 6),
    remind: text("Hatırlat", 9),
    tabs: z.array(text("Sekme adı", 9)).length(4),
  }),
});

const laptop = object({
  slideTexts: object({
    question: text("Soru", 29),
    proof: text("3 yer bulundu, kanıtlı", 29),
    ideas: z.tuple([text("Birinci fikir", 26), text("İkinci fikir", 26), text("Üçüncü fikir", 26)]),
    unlocked: text("KİLİT AÇIK", 11),
    live: text("Canlı, geçebilir", 18),
    copy: text("Kopyala", 8),
  }),
  prints: object({
    board: text("Kart adı", 13),
    version: text("Kart sürümü", 27),
    reset: text("SIFIRLA", 8),
    power: text("GÜÇ", 3),
    data: text("VERİ", 4),
    design: text("Tasarımcı", 23),
    place: text("Yer ve tarih", 16),
    battery: text("Pil adı", 16),
    rechargeable: text("Li-Po, şarj edilebilir", 25),
    warning: text("Ezmeyin, delmeyin, ateşe atmayın", 36),
    song: text("Parça adı", 12),
    author: text("Üretici adı", 12),
    chip: text("İşlemci adı", 11),
    spec: text("Teknik özellikler", 14),
  }),
});
const label = (title: number, detail: number, optional = false) =>
  z.tuple([text("Başlık", title), text("İkinci satır", detail, optional)]);
const labels = object({
  board: object({
    chip: label(21, 44),
    bluetooth: label(21, 44),
    pins: label(21, 44),
    usb: label(21, 44),
    power: label(21, 44),
    programming: label(21, 44),
    antenna: label(21, 44),
    solder: label(21, 44),
    memory: label(21, 44),
  }),
  phone: object({
    apps: label(14, 40),
    frontCamera: label(14, 40),
    volume: label(14, 40, true),
    power: label(14, 40, true),
    sim: label(14, 40, true),
    frame: label(14, 40),
    cameras: label(14, 40),
    back: label(14, 40),
  }),
  robot: object({
    face: label(21, 41),
    distance: label(21, 41),
    arm: label(21, 41),
    wheel: label(21, 41),
    handle: label(21, 41),
    wheels: label(21, 41),
    basket: label(21, 41),
    foldingArm: label(21, 41),
    stop: label(21, 41),
    mainSwitch: label(21, 41),
    charging: label(21, 41),
  }),
  laptop: object({
    speaker: label(24, 42),
    speakerBack: label(24, 42),
    touchpad: label(24, 42),
    screen: label(24, 42),
    computer: label(24, 42),
    leftPorts: label(24, 42),
    rightPorts: label(24, 42),
    vents: label(24, 42),
    lid: label(24, 42),
  }),
});

const questions = object({
  questions: z
    .array(
      object({
        id,
        question: text("Soru", 39),
        marked: z.array(number.max(6)),
        evidence: z
          .array(object({ id, file: text("Dosya", 17), line: z.int().positive(), confirmed: z.boolean() }))
          .max(4),
        answer: text("Cevap", 49),
        longAnswer: text("Uzun cevap", 0, false, true),
      }),
    )
    .length(3),
  codeSample: object({
    file: text("Dosya", 9),
    firstLine: z.int().positive(),
    lines: z.array(z.string().min(1).max(28)).length(7),
  }),
  questionTexts: object({
    sample: text("Örnek gösterim", 16),
    searching: text("Kodda kanıt arıyor", 35),
    checking: text("Derleyici verisiyle denetliyor", 34),
    looking: text("Kanıt var mı, bakıyor", 39),
    verified: text("Denetlenmiş kanıtlar", 23),
    notFound: text("Kanıt bulunamadı", 19),
    noCall: text("çağrı yok", 13),
    line: text("satır", 5),
    brand: text("Ürün adı", 9),
  }),
});
export const schema = object({ site, texts, projects, experience, skills, phone, laptop, labels, questions });
export type Content = z.infer<typeof schema>;
export const formSchema = z.toJSONSchema(schema);
