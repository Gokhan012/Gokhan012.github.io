/** Texts of the sections below the first screen, the demos and the quick view. */
export const portfolioTr = {
  about: {
    title: "Hakkımda",
    lead: "Bir fikri kâğıtta bırakmayı sevmiyorum. Kasasını çiziyor, devresini bağlıyor, uygulamasını yazıyorum.",
    facts: [
      { label: "Okul", value: "İstanbul Beykent Üniversitesi, Bilgisayar Mühendisliği" },
      { label: "Ekip", value: "Projelerde çoğunlukla ekibi yöneten kişiyim" },
      { label: "Şu an", value: "TanıKode, Fiksera ve getir götür robotu" },
    ],
  },
  projects: {
    title: "Projeler",
    filterLabel: "Projeleri süz",
    filters: {
      all: "Hepsi",
      mobil: "Mobil",
      masa: "Masaüstü",
      web: "Web",
      donanim: "Donanım",
      ai: "Yapay zekâ",
    },
    inProgress: "Geliştiriliyor",
    page: "Proje sayfası",
    tryOnLaptop: "Laptopta dene",
    playSpeaker: "Masadaki hoparlörü çal",
    speakerAlt: "Ekranlı hoparlör",
  },
  demos: {
    tanikode: {
      steps: [
        { title: "Soru", text: "Geliştirici kod hakkında soru soruyor." },
        { title: "Kanıt", text: "Koddaki ilgili satırlar bulunuyor." },
        { title: "Taslak", text: "Yerel yapay zekâ bu satırlarla cevap yazıyor." },
        { title: "Denetim", text: "Derleyici verisinde karşılığı olmayan çıkarılıyor." },
      ],
    },
    crewup: {
      prompt: "Kim ödedi? Adına dokun, borçlar yeniden hesaplansın.",
      whoPaid: "kim ödedi?",
      perPerson: "Kişi başı",
      settled: "Ödeşildi",
      currency: "TL",
      people: ["Ece", "Mert", "Gökhan"] as readonly string[],
      expenses: [
        { name: "Market", amount: 480, payer: 0 },
        { name: "Benzin", amount: 360, payer: 1 },
        { name: "Kamp yeri", amount: 600, payer: 2 },
      ] as readonly { name: string; amount: number; payer: number }[],
    },
    robotFace: {
      title: "Ondan bir şey iste",
      description:
        "Bu, robotun kendi yüzü. Eşya seçince onu aklına getirir ve gözlerine yansıtır. Dokununca tepki verir, parmağını izler.",
      canvasLabel: "Robotun yüzü: iki göz",
      cola: "Kola",
      apple: "Elma",
      cup: "Bardak",
      dance: "Dans et",
    },
    fiksera: {
      prompt: "Beğendiğin fikre oy ver, sıralama değişsin.",
      pointsUnit: "puan",
      ideas: [
        { id: "dolap", title: "Mahalle takas dolabı", votes: 128 },
        { id: "harita", title: "Sessiz çalışma haritası", votes: 126 },
        { id: "arsiv", title: "Ders notu arşivi", votes: 125 },
      ] as readonly { id: string; title: string; votes: number }[],
    },
    kutu: {
      lockedLine: "KUTU KİLİTLİ",
      unlockedLine: "KUTU AÇIK",
      defaultMessage: "Merhaba",
      inputLabel: "Ekrana mesaj yolla",
      placeholder: "En çok 16 harf",
      lock: "Kilitle",
      unlock: "Kilidi aç",
    },
    turnike: {
      eyeOpenness: "Göz açıklığı",
      waiting: "Kırpma bekleniyor",
      watching: "Gözlere bakıyor",
      liveOk: "Göz kırptı: canlı, geçebilir",
      photoNo: "Hiç kırpmadı: fotoğraf, geçemez",
      blinkButton: "Göz kırp",
      photoButton: "Fotoğraf göster",
    },
    smartCapture: {
      frameLabel: "Seçim çerçevesi. Oklarla taşı, Shift ve oklarla boyutlandır.",
      captureButton: "Yakala",
      hint: "Çerçeveyi sürükle, köşesinden boyutlandır.",
      capturedUnit: "piksel yakalandı",
      canvasLabel: "Yakalanan bölüm",
    },
  },
  skills: {
    title: "Yetenekler",
    prompt: "Bir araca dokun, onunla yaptıklarım kalsın.",
  },
  experience: {
    title: "Eğitim ve deneyim",
    items: [
      {
        title: "İstanbul Beykent Üniversitesi",
        text: "Bilgisayar Mühendisliği öğrencisiyim. Bitirme projemde üç kişilik ekiple TanıKode’yi geliştiriyorum.",
      },
      {
        title: "YÖK Veri Analizi Okulu",
        text: "Veri analizi derslerini aldım.",
      },
    ],
  },
  contact: {
    title: "Sıradaki makineyi birlikte yapalım",
    lead: "Proje, staj ya da iş için yazabilirsin.",
    email: "gokhan28012arda@gmail.com",
    githubHref: "https://github.com/Gokhan012",
    githubLabel: "GitHub: Gokhan012",
    copy: "Adresi kopyala",
    copied: "Kopyalandı",
    copyFailed: "Kopyalanamadı, basılı tut",
    quickView: "Hızlı bakış",
    subjectGroupLabel: "Konu",
    subjects: {
      proje: "Proje fikri",
      staj: "Staj",
      is: "İş teklifi",
    },
    noteLabel: "Notun",
    notePlaceholder: "Merhaba Gökhan,",
    openEmail: "E-posta uygulamasında aç",
    howMadeSummary: "Bu site nasıl yapıldı?",
    howMadeParagraphs: [
      "Robot, gerçek tasarım dosyasından alındı. Kart özgün bir çizimdir ve Arduino ile bağlantısı yoktur; Arduino sahibinin tescilli markasıdır. Hoparlör de kendi tasarım dosyamdan alındı. Odalar bilgisayarda kuruldu; ahşap, taş, mobilya ve ışık kayıtları Poly Haven’dan (CC0). Telefon ve bilgisayar modelleri ile ekran görüntüleri temsilidir. Bu sayfa Three.js ile, hazır şablon kullanılmadan yapıldı.",
      "Sayfadaki denemeler, projelerin fikrini gösteren küçük örneklerdir; yazdıkların hiçbir yere kaydedilmez.",
    ],
  },
  quickView: {
    close: "Kapat",
    name: "Gökhan Arda",
    bio: "Bilgisayar mühendisliği öğrencisi, İstanbul Beykent Üniversitesi. Mobil, masaüstü ve gömülü yazılım geliştiriyorum; projelerde çoğunlukla ekibi yöneten kişiyim.",
    projectsTitle: "Projeler",
  },
};

export type PortfolioMessages = typeof portfolioTr;
