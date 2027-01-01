import { codeQuestions, codeSample, questionTexts, type CodeQuestion } from "../../content/code-questions";
import { box, codeFont, headFont, lines, textFont, write, type Draw, type Say } from "../drawing";
import { clamp } from "../math";

const CONFIRMED = "#7fe0b0";
const REFUSED = "#ff9b86";
const MUTED = "#9fb2cd";
const FIRST_CHECK = 1500;
const PER_EVIDENCE = 380;

const answerAt = ({ evidence }: CodeQuestion) => (evidence.length ? 2000 + evidence.length * 900 : 2900);

function question(index: number): CodeQuestion {
  const found = codeQuestions[index];
  if (!found) throw new Error(`There is no question ${String(index)}`);
  return found;
}

/** Until when the picture still changes, in milliseconds. */
export const questionDuration = (index: number) => answerAt(question(index)) + 350;

/** Text that is squeezed when it is wider than `max`. */
function fit(c: Draw, text: string, x: number, y: number, font: string, colour: string, max: number) {
  c.font = font;
  const { width } = c.measureText(text);
  if (width <= max) {
    write(c, text, x, y, font, colour);
    return;
  }
  c.save();
  c.translate(x, y);
  c.scale(max / width, 1);
  write(c, text, 0, 0, font, colour);
  c.restore();
}

function mark(c: Draw, x: number, y: number, confirmed: boolean) {
  c.strokeStyle = confirmed ? CONFIRMED : REFUSED;
  c.lineWidth = 7;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  if (confirmed) {
    c.moveTo(x - 13, y);
    c.lineTo(x - 3, y + 11);
    c.lineTo(x + 15, y - 12);
  } else {
    c.moveTo(x - 11, y - 11);
    c.lineTo(x + 11, y + 11);
    c.moveTo(x + 11, y - 11);
    c.lineTo(x - 11, y + 11);
  }
  c.stroke();
}

function drawTop(c: Draw, asked: string, time: number, say: Say) {
  box(c, 0, 0, 1440, 900, 0, "#0d1626");
  box(c, 40, 26, 60, 60, 14, "#39c5ee");
  write(c, "T", 70, 73, headFont(700, 48), "#0d1626", "center");
  write(c, say(questionTexts.brand), 120, 74, headFont(700, 56), "#fff");
  c.font = textFont(500, 34);
  const sample = say(questionTexts.sample);
  write(c, sample, 1400 - c.measureText(sample).width, 70, textFont(500, 34), MUTED);
  box(c, 40, 108, 1360, 90, 18, "#1b2b49");
  write(c, "›", 66, 170, headFont(700, 56), "#39c5ee");
  const typed = asked.slice(0, Math.ceil(asked.length * clamp(time / 600)));
  fit(c, typed, 104, 169, textFont(600, 48), "#fff", 1270);
}

function drawCode(c: Draw, marked: readonly number[], time: number, say: Say) {
  box(c, 40, 222, 620, 590, 18, "#14213a");
  write(c, say(codeSample.file), 66, 276, textFont(600, 36), MUTED);
  for (const [i, line] of codeSample.lines.entries()) {
    const y = 350 + i * 70;
    const lit = marked.includes(i);
    if (lit && time > 700) {
      box(c, 40, y - 48, 620, 66, 0, `rgba(255,212,121,${String(0.2 * clamp((time - 700) / 300))})`);
    }
    write(c, String(codeSample.firstLine + i), 60, y, codeFont(500, 32), lit ? "#aab9d2" : "#7f92b0");
    fit(c, line, 118, y, codeFont(500, 36), lit ? "#ffd479" : "#d7e3f5", 524);
  }
}

function drawEvidence(c: Draw, { evidence }: CodeQuestion, time: number, checkAt: number, say: Say) {
  for (const [i, { file, line, confirmed }] of evidence.entries()) {
    const seen = clamp((time - 1000 - i * PER_EVIDENCE) / 260);
    if (seen <= 0) continue;
    const y = 306 + i * 86;
    const checked = time > checkAt + i * 480;
    const refused = checked && !confirmed;
    c.globalAlpha = seen;
    box(c, 700, y, 700, 74, 14, refused ? "#2b1f2c" : "#14213a");
    if (checked) mark(c, 740, y + 37, confirmed);
    else {
      c.strokeStyle = "#7f92b0";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(740, y + 37, 12, 0, 7);
      c.stroke();
    }
    write(c, say(file), 780, y + 51, textFont(600, 40), refused ? "#c9a3a3" : "#fff");
    const { width } = c.measureText(say(file));
    if (refused) {
      c.strokeStyle = REFUSED;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(780, y + 39);
      c.lineTo(780 + width, y + 39);
      c.stroke();
    }
    const note = refused ? say(questionTexts.noCall) : `${say(questionTexts.line)} ${String(line)}`;
    fit(c, note, 1194, y + 50, textFont(500, 36), refused ? REFUSED : MUTED, 186);
    c.globalAlpha = 1;
  }
}

function drawAnswer(c: Draw, answer: string, shown: number, y: number) {
  const font = textFont(600, 44);
  c.globalAlpha = shown;
  box(c, 700, y, 700, 146, 18, "#39c5ee");
  c.font = font;
  const rows = lines(c, answer, 640);
  let baseline = y + 73 - (rows.length - 1) * 27 + 15;
  for (const row of rows) {
    fit(c, row, 730, baseline, font, "#08131f", 645);
    baseline += 54;
  }
  c.globalAlpha = 1;
}

/** Draws the sample answer to question `index`, `time` milliseconds after it was asked. */
export function drawQuestion(c: Draw, index: number, time: number, say: Say) {
  const asked = question(index);
  const known = asked.evidence.length > 0;
  const end = answerAt(asked);
  const checkAt = FIRST_CHECK + asked.evidence.length * PER_EVIDENCE;
  drawTop(c, say(asked.question), time, say);
  drawCode(c, asked.marked, time, say);
  const font = textFont(600, 42);
  if (time >= end) {
    fit(
      c,
      say(known ? questionTexts.verified : questionTexts.notFound),
      700,
      276,
      font,
      known ? CONFIRMED : "#ffd479",
      700,
    );
  } else if (time >= 700) {
    const { searching, checking, looking } = questionTexts;
    fit(c, say(time < checkAt ? searching : known ? checking : looking), 700, 276, font, "#39c5ee", 700);
  }
  drawEvidence(c, asked, time, checkAt, say);
  if (time >= end) drawAnswer(c, say(asked.answer), clamp((time - end) / 300), known ? 666 : 420);
}
