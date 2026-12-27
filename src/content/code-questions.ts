import type { Localized } from "./types";

const t = (tr: string, en: string): Localized => ({ tr, en });

export interface CodeQuestion {
  question: Localized;
  /** Lines of the code sample that are marked. */
  marked: readonly number[];
  evidence: readonly { file: string; line: number; confirmed: boolean }[];
  /** On the laptop's screen. */
  answer: Localized;
  /** Under the model, as text of the page. */
  longAnswer: Localized;
}

const at = (file: string, line: number, confirmed = true) => ({ file, line, confirmed });

/** Prepared answers that show how TanıKode is meant to work. */
export const codeQuestions: readonly CodeQuestion[] = [
  {
    question: t("Topla değişirse ne etkilenir?", "What breaks if Topla changes?"),
    marked: [0],
    evidence: [
      at("OdemeServisi.cs", 41),
      at("FaturaYazici.cs", 18),
      at("SepetTesti.cs", 9),
      at("RaporEkrani.cs", 30, false),
    ],
    answer: t("3 yer etkilenir: ödeme, fatura ve bir test.", "3 places: payment, invoice and a test."),
    longAnswer: t(
      "Üç yer etkilenir: ödeme, fatura ve bir test. Rapor ekranı da öne sürülmüştü; derleyici verisinde öyle bir çağrı bulunmadığı için cevaptan çıkarıldı.",
      "Three places are affected: payment, invoice and a test. The report screen was also suggested, but compiler data shows no such call, so it was removed from the answer.",
    ),
  },
  {
    question: t("İndirim nereden geliyor?", "Where does the discount come from?"),
    marked: [4],
    evidence: [at("Sepet.cs", 16), at("Indirim.cs", 7), at("Uye.cs", 22)],
    answer: t("Üyenin seviyesinden geliyor.", "From the member’s level."),
    longAnswer: t(
      "Üyenin seviyesinden geliyor. Topla, Indirim.Bul’u çağırıyor; o da üyenin seviyesine bakıyor. Üç adımın da satırı gösteriliyor.",
      "From the member’s level. Topla calls Indirim.Bul, which looks at the member’s level. Each of the three steps is shown with its line.",
    ),
  },
  {
    question: t("Kargo ücreti nasıl hesaplanıyor?", "How is shipping calculated?"),
    marked: [],
    evidence: [],
    answer: t("Bu kodda kargo hesabı yok.", "This code has no shipping calculation."),
    longAnswer: t(
      "Bu kodda kargo hesabı yok. Kanıt bulamadığı için tahmin yürütmüyor, bulamadığını söylüyor.",
      "This code has no shipping calculation. With no evidence it does not guess; it says it found none.",
    ),
  },
];

export const codeSample = {
  file: "Sepet.cs",
  firstLine: 12,
  lines: [
    "decimal Topla()",
    "{",
    " var ara = Urunler",
    " .Sum(u => u.Tutar);",
    " var ind = Indirim.Bul();",
    " return ara - ind;",
    "}",
  ],
};

export const questionTexts = {
  sample: t("Örnek gösterim", "Sample demo"),
  searching: t("Kodda kanıt arıyor", "Searching the code for evidence"),
  checking: t("Derleyici verisiyle denetliyor", "Checking against compiler data"),
  looking: t("Kanıt var mı, bakıyor", "Checking whether there is evidence"),
  verified: t("Denetlenmiş kanıtlar", "Verified evidence"),
  notFound: t("Kanıt bulunamadı", "No evidence found"),
  noCall: t("çağrı yok", "no such call"),
  line: t("satır", "line"),
};
