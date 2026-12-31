// Classes kept online (Supabase), for a school or a tutor. Who can see what is
// decided by supabase/classes.sql, not here: people see only the schools whose
// staff list has their email, and a child's device can only swap a code for
// that one card.
import { CLASS_SIZE, MAX_CLASSES, classLabel, makeCode, nextForms, shortName } from "./classes";
import { MAX_SCHOOL_NAME, MAX_STAFF, MAX_STAFF_NAME, cleanEmail, looksLikeEmail, tidy } from "./school";

const fail = (error) => ({ ok: false, error });
const OFFLINE = "Couldn't reach your classes. Check your connection and try again.";

export function createCloudStore(client) {
  const run = async (request, messages = {}) => {
    try {
      const { data, error } = await request;
      if (!error) return { ok: true, data };
      if (/class is full/.test(error.message)) return fail(`A class can have up to ${CLASS_SIZE} spellers.`);
      if (/too many classes/.test(error.message)) return fail(`You can have up to ${MAX_CLASSES} classes in use. Archive one to make room.`);
      if (/class is archived/.test(error.message)) return fail("This class is archived. Bring it back to change it.");
      if (/last admin/.test(error.message)) return fail("There has to be at least one admin. Make someone else an admin first.");
      if (/too many staff/.test(error.message)) return fail(`A school can have up to ${MAX_STAFF} staff.`);
      if (error.code === "42501") return fail("Only an admin can do that.");
      return fail(messages[error.code] || OFFLINE);
    } catch (err) {
      return fail(OFFLINE);
    }
  };

  // Which school is open. Most people only have one.
  let schoolId = null;
  const changed = async (request, messages) => {
    const res = await run(request.select("id"), messages);
    // The database hides rows you may not change, so nothing changed means no.
    return res.ok && !res.data.length ? fail("Only an admin can do that.") : res;
  };

  return {
    async school() {
      const mine = await run(client.rpc("my_schools"));
      if (!mine.ok) return mine;
      const open = mine.data.find((s) => s.id === schoolId) || mine.data[0];
      schoolId = open ? open.id : null;
      if (!open) return { ok: true, school: null };
      const res = await run(client.from("school_staff").select("id, name, email, role, places, joined_at").eq("school_id", open.id).order("created_at"));
      if (!res.ok) return res;
      const staff = res.data.map(({ joined_at, ...p }) => ({ ...p, joinedAt: joined_at }));
      return { ok: true, school: { id: open.id, name: open.name, staff, me: staff.find((p) => p.id === open.staff_id), others: mine.data.filter((s) => s.id !== open.id) } };
    },
    async openSchool(id) {
      schoolId = id;
      return { ok: true };
    },
    async startSchool({ name, myName }) {
      const clean = tidy(name, MAX_SCHOOL_NAME);
      const person = tidy(myName, MAX_STAFF_NAME);
      if (!clean) return fail("Type your school's name.");
      if (!person) return fail("Type a name.");
      const res = await run(client.rpc("start_school", { p_name: clean, p_my_name: person }));
      if (res.ok) schoolId = res.data;
      return res;
    },
    async renameSchool(raw) {
      const name = tidy(raw, MAX_SCHOOL_NAME);
      return name ? changed(client.from("schools").update({ name }).eq("id", schoolId)) : fail("Type your school's name.");
    },
    async addStaff({ name, email, role }) {
      const row = { school_id: schoolId, name: tidy(name, MAX_STAFF_NAME), email: cleanEmail(email), role: role === "admin" ? "admin" : "staff" };
      if (!row.name) return fail("Type a name.");
      if (!looksLikeEmail(row.email)) return fail("That doesn't look like an email address.");
      return run(client.from("school_staff").insert(row), { 23505: "That email is already on the list." });
    },
    async updateStaff(staffId, { name, role }) {
      const clean = tidy(name, MAX_STAFF_NAME);
      return clean ? changed(client.from("school_staff").update({ name: clean, role: role === "admin" ? "admin" : "staff" }).eq("id", staffId)) : fail("Type a name.");
    },
    removeStaff: (staffId) => changed(client.from("school_staff").delete().eq("id", staffId)),
    setPlace: (staffId, place, on) => run(client.rpc("set_place", { p_staff: staffId, p_place: place, p_on: on })),
    deleteSchool: () => changed(client.from("schools").delete().eq("id", schoolId)),

    async list() {
      const res = await run(client.from("classes").select("id, intake, form, created_at, archived_at, class_spellers (id, name, code, joined_at, position)").eq("school_id", schoolId).order("created_at"));
      if (!res.ok) return res;
      return {
        ok: true,
        classes: res.data.map((c) => ({
          id: c.id,
          intake: c.intake,
          form: c.form,
          name: classLabel(c, res.data),
          createdAt: c.created_at,
          archivedAt: c.archived_at,
          spellers: [...c.class_spellers].sort((a, b) => a.position - b.position).map((s) => ({ id: s.id, name: s.name, code: s.code, joinedAt: s.joined_at })),
        })),
      };
    },
    async create({ intake, forms = 1 }) {
      const now = await run(client.from("classes").select("intake, form").eq("school_id", schoolId));
      if (!now.ok) return now;
      const res = await run(client.from("classes").insert(nextForms(now.data, intake, forms).map((form) => ({ school_id: schoolId, intake, form }))).select("id"));
      return res.ok ? { ok: true, ids: res.data.map((c) => c.id) } : res;
    },
    async update(classId, { intake }) {
      const now = await run(client.from("classes").select("id, intake, form").eq("school_id", schoolId));
      if (!now.ok) return now;
      if (now.data.find((c) => c.id === classId)?.intake === intake) return { ok: true };
      return run(client.from("classes").update({ intake, form: nextForms(now.data, intake)[0] }).eq("id", classId));
    },
    archive: (classId) => run(client.from("classes").update({ archived_at: new Date().toISOString() }).eq("id", classId)),
    bringBack: (classId) => run(client.from("classes").update({ archived_at: null }).eq("id", classId)),
    remove: (classId) => changed(client.from("classes").delete().eq("id", classId)),
    async addSpellers(classId, names) {
      const taken = new Set();
      const rows = names.map((name) => {
        const code = makeCode(taken);
        taken.add(code);
        return { class_id: classId, name, code };
      });
      return run(client.from("class_spellers").insert(rows), { 23505: "One of those names is already in the class." });
    },
    async renameSpeller(classId, spellerId, raw) {
      const name = shortName(raw);
      if (!name) return fail("Type a name.");
      return run(client.from("class_spellers").update({ name }).eq("id", spellerId), { 23505: `There's already a ${name} in this class.` });
    },
    newCard: (classId, spellerId) => run(client.from("class_spellers").update({ code: makeCode(), joined_at: null }).eq("id", spellerId)),
    moveSpeller: (classId, spellerId, toId) =>
      run(client.from("class_spellers").update({ class_id: toId }).eq("id", spellerId), { 23505: "There's already a child with that name in that class. Change the name first." }),
    removeSpeller: (classId, spellerId) => run(client.from("class_spellers").delete().eq("id", spellerId)),
    async card(code) {
      const res = await run(client.rpc("class_card", { p_code: code }));
      if (!res.ok) return res;
      const row = res.data;
      return { ok: true, card: row ? { code, name: row.name, className: row.class_name, intake: row.intake } : null };
    },
    join: (code) => run(client.rpc("join_class", { p_code: code })),
  };
}
