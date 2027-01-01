import type { PathSegment } from "./content.ts";
import type { JsonSchema } from "./schema.ts";

/** Turkish names for the parts of the data whose schema has no title of its own, and for the values of lists. */
const NAMES: Record<string, string> = {
  site: "Site",
  home: "Ana sayfa",
  profile: "Profil",
  photo: "Profil fotoğrafı",
  lookingFor: "Ne arıyorum?",
  languages: "Diller",
  certificates: "Sertifikalar",
  projects: "Projeler",
  experience: "Deneyim ve eğitim",
  skills: "Yetenekler",
  phone: "Telefon",
  laptop: "Laptop",
  labels: "Sahne etiketleri",
  questions: "Sorular",
  texts: "Diğer yazılar",
  shell: "İlk ekran ve üst çubuk",
  header: "Üst çubuk",
  stage: "Sahne düğmeleri",
  board: "Devre kartı",
  robot: "Robot",
  portfolio: "Sayfa bölümleri",
  about: "Hakkımda",
  demos: "Proje örnekleri",
  contact: "İletişim",
  extras: "Ek alanların başlıkları",
  quickView: "Hızlı bakış penceresi",
  notFound: "Bulunamayan sayfa",
  sections: "Bölümler",
  stops: "Duraklar",
  animations: "Animasyonlar",
  items: "Eşyalar",
  says: "Robotun söyledikleri",
  facts: "Bilgi satırları",
  filters: "Süzgeçler",
  subjects: "Konular",
  howMadeParagraphs: "“Bu site nasıl yapıldı?” maddeleri",
  steps: "Adımlar",
  people: "Kişiler",
  expenses: "Harcamalar",
  amount: "Tutar",
  payer: "Ödeyen (0, 1 veya 2)",
  votes: "Oy",
  ideas: "Fikirler",
  email: "E-posta",
  githubHref: "GitHub adresi",
  apps: "Uygulamalar",
  phoneTexts: "Telefondaki yazılar",
  crewUpSample: "CrewUp örneği",
  tasks: "Görevler",
  colour: "Renk (#rrggbb)",
  tabs: "Sekmeler",
  slideTexts: "Slayttaki sabit yazılar",
  prints: "Modellerin üzerindeki baskılar",
  questionTexts: "Soru ekranının yazıları",
  codeSample: "Kod örneği",
  file: "Dosya",
  firstLine: "İlk satır numarası",
  lines: "Satırlar",
  line: "Satır numarası",
  marked: "İşaretli satırlar (0–6)",
  evidence: "Kanıtlar",
  confirmed: "Doğrulandı",
  quick: "Hızlı bakış",
  slide: "Laptop slaytı",
  points: "Maddeler",
  chapters: "Bölümler (telefon ekranı ve proje sayfası)",
  links: "Bağlantılar",
  screenshots: "Ekran görüntüleri",
  video: "Video",
  slideOrder: "Laptop slayt sırası",
  quickOrder: "Hızlı bakış sırası",
  skillOrder: "Yeteneklerdeki proje sırası",
  start: "Başlangıç (YYYY veya YYYY-AA)",
  end: "Bitiş (YYYY veya YYYY-AA)",
  date: "Tarih (YYYY veya YYYY-AA)",
  tr: "Türkçe",
  en: "İngilizce",
  tanikode: "TanıKode",
  crewup: "CrewUp",
  robotFace: "Robot yüzü",
  fiksera: "Fiksera",
  kutu: "Akıllı kutu",
  turnike: "Turnike",
  smartCapture: "Smart Capture",
  // The labels on the models
  chip: "İşlemci",
  bluetooth: "Bluetooth",
  pins: "Bağlantı uçları",
  usb: "USB",
  power: "Güç",
  programming: "Programlama",
  antenna: "Anten",
  solder: "Lehim",
  memory: "Bellek",
  frontCamera: "Ön kamera",
  volume: "Ses tuşları",
  sim: "SIM yuvası",
  frame: "Çerçeve",
  cameras: "Arka kameralar",
  back: "Arka yüz",
  face: "Yüz",
  distance: "Mesafe ölçer",
  arm: "Kol",
  wheel: "Teker",
  handle: "Tutamak",
  wheels: "Tekerler",
  basket: "Hazne",
  foldingArm: "Katlanan kol",
  stop: "Durdurma düğmesi",
  mainSwitch: "Ana şalter",
  charging: "Şarj girişi",
  speaker: "Hoparlör",
  speakerBack: "Hoparlörün arkası",
  touchpad: "Dokunmatik yüzey",
  screen: "Ekran",
  computer: "Bilgisayar",
  leftPorts: "Sol girişler",
  rightPorts: "Sağ girişler",
  vents: "Havalandırma",
  lid: "Kapak",
  mobil: "Mobil",
  masa: "Masaüstü",
  web: "Web",
  donanim: "Donanım",
  ai: "Yapay zekâ",
};

/** The keys whose own name says more than the title in the schema. */
const OWN = new Set(["start", "end", "date"]);

export function nameOf(key: string, schema?: JsonSchema): string {
  if (OWN.has(key)) return NAMES[key] ?? key;
  return schema?.title ?? schema?.description ?? NAMES[key] ?? key;
}

export function schemaChild(schema: JsonSchema | undefined, key: PathSegment): JsonSchema | undefined {
  return typeof key === "number" ? (schema?.prefixItems?.[key] ?? schema?.items) : schema?.properties?.[key];
}

/** "Projeler › 3 › Proje adı › İngilizce" for the path of a field. */
export function readablePath(path: readonly PathSegment[], root: JsonSchema | undefined): string {
  let schema = root;
  return path
    .map((key) => {
      schema = schemaChild(schema, key);
      return typeof key === "number" ? String(key + 1) : nameOf(key, schema);
    })
    .join(" › ");
}
