// The sheet of join cards a teacher prints and cuts up: eight to a page.
import { PRINT_LOGO_SVG } from "./logoSvg";
import { readCode, showCode } from "./classes";

const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A QR code as an SVG path, one square per module. `qr` is QRCode.create(...). */
export function qrSvg(qr) {
  const { size, data } = qr.modules;
  let d = "";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) d += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="-2 -2 ${size + 4} ${size + 4}" class="qr" aria-hidden="true"><path d="${d}" fill="#000"/></svg>`;
}

export const CARDS_PER_PAGE = 8;

const STYLE = `
@page{size:A4;margin:10mm}
.sheet{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:67mm;break-after:page}
.sheet:last-child{break-after:auto}
.card{display:grid;grid-template-columns:1fr 33mm;grid-template-rows:auto 1fr auto;column-gap:4mm;padding:6mm;border:1px dashed #64748b;margin:0 -1px -1px 0;break-inside:avoid;overflow:hidden}
.card .logo{grid-column:1/-1;width:38mm}
.card .logo svg{display:block;width:100%;height:auto}
.name{font-size:21pt;font-weight:700;line-height:1.1;letter-spacing:-.02em;margin:0;align-self:end;overflow-wrap:anywhere}
.name small{display:block;margin-top:1.5mm;font-size:11pt;font-weight:400;letter-spacing:0;color:#334155}
.qr{grid-column:2;grid-row:2/4;width:33mm;height:33mm;align-self:end}
.how{overflow-wrap:anywhere;margin:3mm 0 0;font-size:9.5pt;line-height:1.4;color:#334155}
.code{display:block;margin-top:.5mm;font-size:14pt;font-weight:700;letter-spacing:.06em;color:#0b1220;white-space:nowrap}
`;

/** `makeQr(text)` returns a QRCode.create result; `linkFor(speller)` the address inside it. */
export function joinCardSheet({ group, spellers, address, makeQr, linkFor }) {
  const card = (s) => `<div class="card"><div class="logo">${PRINT_LOGO_SVG}</div>
<p class="name">${esc(s.name)}<small>Class ${esc(group.name)}</small></p>${qrSvg(makeQr(linkFor(s)))}
<p class="how">Scan the square, or go to ${esc(address)} and type<span class="code">${showCode(s.code)}</span></p></div>`;
  const pages = [];
  for (let i = 0; i < spellers.length; i += CARDS_PER_PAGE) pages.push(`<div class="sheet">${spellers.slice(i, i + CARDS_PER_PAGE).map(card).join("")}</div>`);
  return { title: `Join cards, class ${group.name}`, style: STYLE, body: pages.join("") };
}

// While classes only live in one browser, the square carries the made-up card
// itself, so it can still be scanned with a phone.
export const packCard = ({ code, name, className, intake }) => `t.${[code, name, className, String(intake)].map((v) => encodeURIComponent(v).replace(/~/g, "%7E")).join("~")}`;
export function unpackCard(text) {
  if (!text.startsWith("t.") || text.length > 800) return null;
  try {
    const list = text.slice(2).split("~").map(decodeURIComponent);
    if (list.length !== 4 || !list.every(Boolean) || readCode(list[0]) !== list[0]) return null;
    const [code, name, className, intake] = list;
    if (!/^20\d\d$/.test(intake)) return null;
    return { code, name: name.slice(0, 24), className: className.slice(0, 10), intake: Number(intake) };
  } catch (err) {
    return null;
  }
}

/** An email to one child's grown-up, opened in the teacher's own email app. */
export function joinCardEmail({ speller, group, link, address }) {
  const subject = `${speller.name}'s spelling card for class ${group.name}`;
  const body = [
    "Hello,",
    `We're using Startling Spelling to practise our spellings in class ${group.name}. Here is how ${speller.name} can join from home.`,
    `Open this link: ${link}`,
    `Or go to ${address} and type this code: ${showCode(speller.code)}`,
    `There's no account or password to set up. The code is just for ${speller.name}, so please don't share it. Keep it somewhere safe: the same code works right up to the end of Year 6.`,
    "Thank you",
  ].join("\r\n\r\n");
  return { subject, body, href: `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
}
