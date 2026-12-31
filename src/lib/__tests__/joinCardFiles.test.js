import fs from "fs";
import os from "os";
import path from "path";
import { execFileSync } from "child_process";
import { TextDecoder, TextEncoder } from "util";
import { crc32, zipParts } from "../zip";
import { fileName } from "../joinCardImage";
import { joinCardEmail } from "../joinCards";

beforeAll(() => Object.assign(global, { TextDecoder, TextEncoder }));

test("the zip opens, with accented names intact", () => {
  expect(crc32(Buffer.from("123456789"))).toBe(0xcbf43926);
  const file = path.join(os.tmpdir(), `cards-${process.pid}.zip`);
  fs.writeFileSync(file, Buffer.concat(zipParts([{ name: "Zoë join card.png", bytes: Buffer.from("one") }, { name: "Tom P join card.png", bytes: Buffer.from("two!") }]).map((p) => Buffer.from(p))));
  const out = execFileSync("python3", ["-c", "import zipfile,sys,json;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;print(json.dumps([[n,z.read(n).decode()] for n in z.namelist()]))", file]);
  fs.unlinkSync(file);
  expect(JSON.parse(out)).toEqual([["Zoë join card.png", "one"], ["Tom P join card.png", "two!"]]);
});

test("file names lose anything a computer would refuse", () => {
  expect(fileName('Zoë "Z" / O\'Neil')).toBe("Zoë Z ONeil");
  expect(fileName("***")).toBe("card");
});

test("the email holds the link and the code, safely written", () => {
  const { href, body } = joinCardEmail({ speller: { name: "Zoë & Co", code: "BKM47TXRD" }, group: { name: "2022/1" }, link: "https://x.test/join#t.A~B%20C", address: "x.test/join" });
  expect(body).toContain("BKM-47T-XRD");
  const read = new URL(href).searchParams;
  expect(read.get("body")).toBe(body);
  expect(read.get("subject")).toBe("Zoë & Co's spelling card for class 2022/1");
});
