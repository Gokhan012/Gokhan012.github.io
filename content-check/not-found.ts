import type { Content } from "./schema";

function escape(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function notFound({ title, heading, back }: Content["texts"]["notFound"]) {
  return `<!DOCTYPE html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title.tr)}</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;background:#0d1c19;color:#fff;font:500 20px system-ui"><h1 style="margin:0">${escape(heading.tr)}</h1><a href="/" style="color:#f0c26a">${escape(back.tr)}</a><p lang="en" style="margin:0;font-size:16px;opacity:.8">${escape(heading.en)} <a href="/" style="color:inherit">${escape(back.en)}</a></p>
`;
}
