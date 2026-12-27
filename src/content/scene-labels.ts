import type { Localized } from "./types";

type LabelText = readonly [title: Localized, text: Localized];
const t = (tr: string, en: string): Localized => ({ tr, en });

/** Names of the details on the 3D models. */
export const sceneLabels = {
  board: {
    chip: [t("Mikrodenetleyici", "Microcontroller"), t("Dokun, yüklediğim program çalışsın", "Tap to run my program")],
    bluetooth: [t("Bluetooth modülü", "Bluetooth module"), t("Dokun, kutunun kilidi açılsın", "Tap to unlock the box")],
    pins: [t("Dijital pinler", "Digital pins"), t("Kilit, LCD ekran ve sensörler", "Lock, LCD and sensors")],
    usb: [t("USB girişi", "USB port"), t("Kod yükleme ve besleme", "Code upload and power")],
    power: [
      t("Güç girişi", "Power input"),
      t("Bilgisayardan ayrıyken buradan beslenir", "Powers it away from the computer"),
    ],
    programming: [t("Programlama pinleri", "Programming pins"), t("Çipe doğrudan erişim", "Direct access to the chip")],
    antenna: [t("Anten", "Antenna"), t("Kablosuz bağlantı", "Wireless link")],
    solder: [t("Lehim noktaları", "Solder joints"), t("Pinler karta burada bağlanır", "Where the pins join the board")],
    memory: [t("Bellek", "Memory"), t("Kapanınca da silinmeyen kayıtlar", "Keeps its data when switched off")],
  },
  phone: {
    apps: [t("Uygulamalarım", "My apps"), t("Tanıtımı için bir simgeye dokun", "Tap an icon to learn more")],
    frontCamera: [
      t("Ön kamera", "Front camera"),
      t("Robotta yüzleri bununla izleyecek", "The robot will follow faces with it"),
    ],
    volume: [t("Ses tuşları", "Volume keys"), t("", "")],
    power: [t("Güç tuşu", "Power key"), t("", "")],
    sim: [t("SIM yuvası", "SIM tray"), t("", "")],
    frame: [t("Metal çerçeve", "Metal frame"), t("165,8 mm boy, 8,8 mm kalınlık", "165.8 mm tall, 8.8 mm thick")],
    cameras: [t("Dörtlü kamera", "Four cameras"), t("Ana, geniş açı, makro, derinlik", "Main, wide, macro, depth")],
    back: [t("Arka kapak", "Back cover"), t("Robotun gövdesine bu yüz oturuyor", "This side sits against the robot")],
  },
  robot: {
    face: [
      t("Yüzü bir telefon", "Its face is a phone"),
      t("Dokun, animasyonlarını göstersin", "Tap to see its animations"),
    ],
    distance: [t("Mesafe sensörü", "Distance sensor"), t("Önündeki engeli ölçer", "Measures obstacles ahead")],
    arm: [t("Robot kolu", "Robot arm"), t("Kola kutusunu kavrayacak", "Will grip a cola can")],
    wheel: [t("Motorlu teker", "Motor wheel"), t("12 volt, dakikada 110 devir", "12 volts, 110 rpm")],
    handle: [t("Hazne tutamağı", "Basket handle"), t("Hazne elle kaldırılıp çıkar", "The basket lifts out by hand")],
    wheels: [t("Motorlu teker", "Motor wheel"), t("Dört tekerin dördü de çekiyor", "All four wheels drive")],
    basket: [t("Hazne", "Basket"), t("En az 2,5 litre eşya alır", "Holds at least 2.5 litres")],
    foldingArm: [
      t("Katlanan kol", "Folding arm"),
      t("Yolda güvertenin üstüne yatar", "Lies flat on the deck when moving"),
    ],
    stop: [t("Acil durdurma", "Emergency stop"), t("Basınca robotu durdurur", "Press to stop the robot")],
    mainSwitch: [t("Ana anahtar", "Main switch"), t("Bütün robotu açıp kapatır", "Turns the whole robot on and off")],
    charging: [
      t("Şarj girişi", "Charging port"),
      t("İçeride 11,1 voltluk batarya var", "There is an 11.1-volt battery inside"),
    ],
  },
  laptop: {
    speaker: [
      t("Ekranlı hoparlör", "Speaker with a screen"),
      t("Kendi tasarımım. Dokun, çalsın", "My own design. Tap to play"),
    ],
    speakerBack: [
      t("Hoparlörün arkası", "Back of the speaker"),
      t("Tip-C girişi ve güç anahtarı", "USB-C port and power switch"),
    ],
    touchpad: [t("Touchpad", "Touchpad"), t("Sağı sonraki, solu önceki proje", "Right: next project, left: previous")],
    screen: [t("Ekran", "Screen"), t("Dokun, proje ayrıntıları büyüsün", "Tap to zoom in on the project")],
    computer: [
      t("Bilgisayarım", "My computer"),
      t("Core Ultra 7 255HX, 8 GB ekran kartı", "Core Ultra 7 255HX, 8 GB graphics"),
    ],
    leftPorts: [
      t("Sol portlar", "Left ports"),
      t("Ağ, HDMI, iki Tip-C ve kulaklık", "Network, HDMI, two USB-C and audio"),
    ],
    rightPorts: [t("Sağ portlar", "Right ports"), t("İki USB ve hava çıkışı", "Two USB ports and an air vent")],
    vents: [
      t("Hava çıkışları", "Air vents"),
      t("Yerel yapay zekâ çalışınca ısınan yer", "Gets warm when local AI runs"),
    ],
    lid: [t("Kapak", "Lid"), t("Kendi imzam", "My own mark")],
  },
} as const satisfies Record<string, Record<string, LabelText>>;
