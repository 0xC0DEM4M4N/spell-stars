import { webcrypto } from "crypto";
import { createLocalStore } from "../classStoreLocal";
import { cleanEmail, hasClass, looksLikeEmail, placeOf, staffEmail, unlikeOurs } from "../school";

beforeAll(() => {
  if (!global.crypto?.getRandomValues || !global.crypto?.randomUUID) Object.defineProperty(global, "crypto", { value: webcrypto, configurable: true });
});

const memory = () => {
  const data = {};
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => (data[k] = String(v)), removeItem: (k) => delete data[k] };
};
const on = (text) => new Date(`${text}T12:00:00`);

test("emails are tidied, checked, and compared with the admin's own", () => {
  expect(cleanEmail("  Khan@Oak.Sch.UK ")).toBe("khan@oak.sch.uk");
  ["khan@oak.sch.uk", "a.b+c@x.example"].forEach((e) => expect(looksLikeEmail(e)).toBe(true));
  ["khan", "khan@oak", "a b@x.com", "a@b@c.com", "a@.com", "a@x.com,b@x.com"].forEach((e) => expect(looksLikeEmail(e)).toBe(false));
  expect(unlikeOurs("khan@oak.example", "head@oak.example")).toBe("");
  expect(unlikeOurs("khan@gmail.com", "head@oak.example")).toBe("oak.example");
  expect(unlikeOurs("khan@oak.example", "head@gmail.com")).toBe("");
});

test("an assignment stays with the year group when classes move up", () => {
  const khan = { places: ["4/1", "5/2"] };
  const of = (intake, form = 1) => ({ intake, form, archivedAt: null });
  expect(placeOf(of(2022), on("2027-08-31"))).toBe("4/1");
  expect(hasClass(khan, of(2022), on("2027-08-31"))).toBe(true);
  expect(hasClass(khan, of(2021, 2), on("2027-08-31"))).toBe(true);
  expect(hasClass(khan, of(2021, 1), on("2027-08-31"))).toBe(false);
  expect(hasClass(khan, of(2022), on("2027-09-01"))).toBe(false);
  expect(hasClass(khan, of(2023), on("2027-09-01"))).toBe(true);
  expect([placeOf(of(2028), on("2027-09-01")), placeOf(of(2020), on("2027-09-01"))]).toEqual([null, null]);
});

test("admins run the list; staff can only say which classes are theirs", async () => {
  const store = createLocalStore(memory());
  expect((await store.startSchool({ name: "Oak", myName: "Mrs A", email: "a@oak.example" })).ok).toBe(true);
  expect((await store.addStaff({ name: "Miss Khan", email: "KHAN@oak.example", role: "staff" })).ok).toBe(true);
  expect((await store.addStaff({ name: "Again", email: "khan@oak.example", role: "staff" })).ok).toBe(false);
  const { ids } = await store.create({ intake: 2022 });
  let { school } = await store.school();
  const [head, khan] = school.staff;
  expect((await store.updateStaff(head.id, { name: "Mrs A", role: "staff" })).ok).toBe(false);
  expect((await store.removeStaff(head.id)).ok).toBe(false);
  await store.setPlace(khan.id, "4/1", true);

  await store.viewAs(khan.id);
  ({ school } = await store.school());
  expect(school.me).toMatchObject({ name: "Miss Khan", places: ["4/1"] });
  expect(school.me.joinedAt).toBeTruthy();
  for (const no of [
    store.addStaff({ name: "X", email: "x@oak.example" }),
    store.updateStaff(khan.id, { name: "Miss Khan", role: "admin" }),
    store.removeStaff(head.id),
    store.setPlace(head.id, "1/1", true),
    store.renameSchool("Mine"),
    store.remove(ids[0]),
    store.deleteSchool(),
  ])
    expect((await no).ok).toBe(false);
  await store.setPlace(khan.id, "5/1", true);
  expect((await store.addSpellers(ids[0], ["Maya"])).ok).toBe(true);
  expect((await store.school()).school.me.places).toEqual(["4/1", "5/1"]);

  await store.viewAs(head.id);
  await store.removeStaff(khan.id);
  expect((await store.school()).school.staff).toHaveLength(1);
  expect((await store.list()).classes[0].spellers).toHaveLength(1);
  await store.deleteSchool();
  expect((await store.school()).school).toBeNull();
});

test("the email says which address to sign in with", () => {
  const { href, body } = staffEmail({ person: { name: "Miss Khan", email: "khan@oak.example" }, school: { name: "Oak & Ash" }, address: "site.example/account" });
  expect(href.startsWith("mailto:khan%40oak.example?subject=Oak%20%26%20Ash")).toBe(true);
  expect(body).toContain("site.example/account and sign in with this email address: khan@oak.example");
});
