// Classes kept in a school's or tutor's account (Supabase). Who can see what is decided
// by supabase/classes.sql, not here: an account reads only its own classes,
// and a child's device can only swap a code for that one card.
import { CLASS_SIZE, MAX_CLASSES, classLabel, makeCode, nextForms, shortName } from "./classes";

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
      return fail(messages[error.code] || OFFLINE);
    } catch (err) {
      return fail(OFFLINE);
    }
  };

  return {
    async list() {
      const res = await run(client.from("classes").select("id, intake, form, created_at, archived_at, class_spellers (id, name, code, joined_at, position)").order("created_at"));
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
      const now = await run(client.from("classes").select("intake, form"));
      if (!now.ok) return now;
      const res = await run(client.from("classes").insert(nextForms(now.data, intake, forms).map((form) => ({ intake, form }))).select("id"));
      return res.ok ? { ok: true, ids: res.data.map((c) => c.id) } : res;
    },
    async update(classId, { intake }) {
      const now = await run(client.from("classes").select("id, intake, form"));
      if (!now.ok) return now;
      if (now.data.find((c) => c.id === classId)?.intake === intake) return { ok: true };
      return run(client.from("classes").update({ intake, form: nextForms(now.data, intake)[0] }).eq("id", classId));
    },
    archive: (classId) => run(client.from("classes").update({ archived_at: new Date().toISOString() }).eq("id", classId)),
    bringBack: (classId) => run(client.from("classes").update({ archived_at: null }).eq("id", classId)),
    remove: (classId) => run(client.from("classes").delete().eq("id", classId)),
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
