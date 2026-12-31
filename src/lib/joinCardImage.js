// A join card as a picture, for downloading or sending. Drawn to match the
// printed card (joinCards.js), always on white so the square scans.
import { showCode } from "./classes";
import { zipParts } from "./zip";

const W = 1200;
const H = 750;
const PAD = 70;
const FONT = '"Lexend", system-ui, sans-serif';

let logo;
const loadLogo = () => {
  logo =
    logo ||
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => {
        logo = undefined;
        resolve(null); // a card without the logo still works
      };
      img.src = "/brand/logo-on-light.svg";
    });
  return logo;
};

/** Draws text no wider than `max`, shrinking it if it has to. */
function fitText(ctx, text, x, y, max, size, weight, colour) {
  let px = size;
  do {
    ctx.font = `${weight} ${px}px ${FONT}`;
    px -= 2;
  } while (ctx.measureText(text).width > max && px > 16);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

/** Returns a PNG blob. `qr` is a QRCode.create result. */
export async function joinCardImage({ speller, group, address, qr }) {
  await Promise.all(["700 90px Lexend", "400 34px Lexend"].map((font) => document.fonts?.load(font).catch(() => {})));
  const art = await loadLogo();
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, W - 4, H - 4);
  if (art) ctx.drawImage(art, PAD, 60, 430, (430 * 232) / 1193);

  const { size, data } = qr.modules;
  const cell = Math.floor(420 / size);
  const side = cell * size;
  const left = W - PAD - side;
  const top = H - PAD - side;
  ctx.fillStyle = "#000000";
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (data[y * size + x]) ctx.fillRect(left + x * cell, top + y * cell, cell, cell);

  const room = left - PAD - 50;
  fitText(ctx, speller.name, PAD, 345, room, 92, 700, "#0b1220");
  fitText(ctx, `Class ${group.name}`, PAD, 405, room, 40, 400, "#334155");
  fitText(ctx, "Scan the square, or go to", PAD, 510, room, 32, 400, "#334155");
  fitText(ctx, address, PAD, 554, room, 32, 400, "#334155");
  fitText(ctx, "and type", PAD, 598, room, 32, 400, "#334155");
  fitText(ctx, showCode(speller.code), PAD, 672, room, 64, 700, "#0b1220");
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no picture"))), "image/png"));
}

/** A name that is safe as a file name everywhere. */
export const fileName = (text) => text.replace(/[^\p{L}\p{N} _-]/gu, "").replace(/\s+/g, " ").trim() || "card";

export function saveFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Every card in one zip. `pictures` is [{ name, blob }]. */
export async function zipPictures(pictures) {
  const files = await Promise.all(pictures.map(async ({ name, blob }) => ({ name, bytes: new Uint8Array(await blob.arrayBuffer()) })));
  return new Blob(zipParts(files), { type: "application/zip" });
}
