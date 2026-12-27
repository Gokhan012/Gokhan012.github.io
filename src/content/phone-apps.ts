import type { Localized } from "./types";

export interface PhoneApp {
  /** The same in both languages. */
  name: string;
  kind: Localized;
  description: Localized;
  points: readonly Localized[];
  tools: string;
  state: Localized;
  about: readonly { title: Localized; text: Localized }[];
}

const t = (tr: string, en: string): Localized => ({ tr, en });

/** The apps on the 3D phone, in the order of their icons. */
export const phoneApps = {
  crewup: {
    name: "CrewUp",
    kind: t("Grupça etkinlik planlama", "Event planning for groups"),
    description: t(
      "Kim geliyor, kim ne getiriyor, kim kime ne kadar borçlu: hepsi tek yerde.",
      "Who is coming, who brings what, who owes whom: all in one place.",
    ),
    points: [
      t("Fişi çek, tutar ve mağaza dolsun", "Snap a receipt to fill in the details"),
      t("Görevleri paylaş, ortak karara oy ver", "Share tasks and vote on plans"),
      t("Albüm, anı kartları ve mesajlaşma", "Album, memory cards and chat"),
    ],
    tools: "Flutter, Riverpod, Supabase, Gemini",
    state: t("APK ve kaynak kodu GitHub’da", "APK and source on GitHub"),
    about: [
      {
        title: t("Nasıl çalışır?", "How does it work?"),
        text: t(
          "Etkinliği oluşturur, arkadaşlarını davet edersin. Katılım durumu ve takvim aynı yerde görünür.",
          "Create an event and invite your friends. Replies and the calendar show in one place.",
        ),
      },
      {
        title: t("Harcamalar", "Expenses"),
        text: t(
          "Masrafı kişi başına paylaştırır, kimin kime ne kadar borçlu olduğunu gösterir.",
          "It splits the cost per person and shows who owes whom.",
        ),
      },
      {
        title: t("Fiş okutma", "Receipt scan"),
        text: t(
          "Fişin fotoğrafından tutarı ve mağaza adını yapay zekâ okur.",
          "AI reads the amount and shop name from a photo of the receipt.",
        ),
      },
      {
        title: t("Ekip", "Team"),
        text: t(
          "İki kişiyle, Mobil Uygulama Geliştirme dersinin dönem projesi olarak yapıldı.",
          "Made by two people as the term project of a mobile app development course.",
        ),
      },
    ],
  },
  kutu: {
    name: "Kutu",
    kind: t("Telefondan yönetilen gerçek kutu", "A real box run from your phone"),
    description: t(
      "Uygulama Bluetooth ile Arduino’ya bağlanır, kutunun kilidini telefondan yönetir.",
      "The app connects to an Arduino over Bluetooth and controls the lock from your phone.",
    ),
    points: [
      t("Kilidi aç, kapat, şifreyi değiştir", "Lock, unlock, change the passcode"),
      t("LCD ekrana mesaj gönder", "Send a message to the LCD"),
      t("Sensör verilerini canlı izle", "Watch sensor data live"),
    ],
    tools: ".NET MAUI, Arduino, HC-05 / HC-06",
    state: t("Tamamlandı", "Finished"),
    about: [
      {
        title: t("Nasıl çalışır?", "How does it work?"),
        text: t(
          "Telefon, kutunun içindeki Arduino’ya Bluetooth modülüyle bağlanır ve komut gönderir.",
          "The phone connects to the Arduino in the box through a Bluetooth module and sends commands.",
        ),
      },
      {
        title: t("Kilit ve şifre", "Lock and passcode"),
        text: t(
          "Kutu telefondan kilitlenip açılır, şifresi de uygulamadan değiştirilir.",
          "Lock and unlock the box by phone and change its passcode in the app.",
        ),
      },
      {
        title: t("Ekran", "Screen"),
        text: t(
          "Uygulamadan yazılan mesaj kutunun LCD ekranında görünür.",
          "A message typed in the app shows on the box’s LCD.",
        ),
      },
      {
        title: t("Sensörler", "Sensors"),
        text: t(
          "Kutudaki sensörlerin verileri uygulamada gösterilir.",
          "The app shows data from the sensors in the box.",
        ),
      },
    ],
  },
  robot: {
    name: "Robot",
    kind: t("Ev robotunun yüzü ve beyni", "The home robot’s face and brain"),
    description: t(
      "Telefon robotun gövdesine oturur; ekranı yüz, kamerası göz, işlemcisi beyin olur.",
      "The phone sits in the robot’s body. Its screen is the face, its camera the eyes, its processor the brain.",
    ),
    points: [
      t("Duygularını gösteren canlı yüz", "A lively face that shows feelings"),
      t("Getireceği eşya gözlerine yansır", "Its eyes show what it will fetch"),
      t("Telefonda çalışan yapay zekâ hedefi", "Goal: AI that runs on the phone"),
    ],
    tools: "Android, Qwen 3.5 4B",
    state: t("Geliştiriliyor", "In progress"),
    about: [
      {
        title: t("Nasıl çalışacak?", "How will it work?"),
        text: t(
          "Telefon robotun gövdesine takılacak; görme, düşünme ve yüz ifadeleri aynı cihazda olacak.",
          "The phone will fit into the robot’s body. Seeing, thinking and expressions will all run on one device.",
        ),
      },
      {
        title: t("Yüz", "Face"),
        text: t(
          "Gözler karşısındakini izler, getirilecek eşya gözlere çizim olarak yansır.",
          "The eyes follow the person in front, and the item to fetch appears in them as a drawing.",
        ),
      },
      {
        title: t("Yapay zekâ", "AI"),
        text: t(
          "Model olarak Qwen 3.5 4B seçildi. Hedef, robotun isteneni anlayıp bulması.",
          "Qwen 3.5 4B is the chosen model. The goal is for the robot to understand a request and find the item.",
        ),
      },
      {
        title: t("Şu anki durum", "Current state"),
        text: t(
          "Önce telefon uygulaması ve yüz animasyonları geliştiriliyor.",
          "The phone app and face animations come first.",
        ),
      },
    ],
  },
} as const satisfies Record<string, PhoneApp>;

/** Other texts on the phone's screens. */
export const phoneTexts = {
  myApps: t("Geliştirdiğim uygulamalar", "Apps I built"),
  tapAnIcon: t("Tanıtımı için simgeye dokun", "Tap an icon to learn more"),
  about: t("Uygulama hakkında", "About this app"),
  tools: t("Teknolojiler", "Technologies"),
};

/** The sample screen of CrewUp that the laptop shows. */
export const crewUpSample = {
  title: t("Sahil kampı", "Beach camp"),
  summary: t("Cumartesi, 6 kişi geliyor", "Saturday, 6 people coming"),
  tasks: [
    { name: t("Çadır", "Tent"), who: t("Ece", "Ece"), colour: "#ff6f7d" },
    { name: t("Mangal", "Barbecue"), who: t("Gökhan", "Gökhan"), colour: "#0091ff" },
    { name: t("İçecek", "Drinks"), who: t("Bekliyor", "Waiting"), colour: "#fca035" },
  ],
  owed: t("Sana borçlular", "They owe you"),
  amount: "240 TL",
  remind: t("Hatırlat", "Remind"),
  tabs: [t("Etkinlik", "Event"), t("Görev", "Tasks"), t("Sohbet", "Chat"), t("Ben", "Me")],
};
