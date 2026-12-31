// Which store classes use.
//
//   "tryout"  there is no account service (previews): classes stay in this
//             browser, for made-up children only
//   "cloud"   REACT_APP_CLASSES=cloud, set only once supabase/classes.sql has
//             been run and the data protection checks are done
//   "off"     accounts work but classes aren't switched on: nothing shows
import { accountsConfigured, getSupabase } from "./supabaseClient";
import { createCloudStore } from "./classStoreCloud";
import { createLocalStore } from "./classStoreLocal";

export function classMode() {
  if (!accountsConfigured()) return "tryout";
  return process.env.REACT_APP_CLASSES === "cloud" ? "cloud" : "off";
}

let store;
export function getClassStore() {
  if (!store) store = classMode() === "cloud" ? createCloudStore(getSupabase()) : createLocalStore();
  return store;
}
