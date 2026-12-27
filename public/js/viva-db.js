import { app } from "/js/firebase-client.js?v=menu-editor1";
import {
  getDatabase,
  onValue,
  ref,
  get,
  set,
  runTransaction,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const db = getDatabase(
  app,
  "https://cultura-viva-2026-default-rtdb.firebaseio.com",
);
const path = (u, key) => ref(db, "viva/" + u.uid + "/" + key);
export const observar = (u, key, update, error) =>
  onValue(path(u, key), (snapshot) => update(snapshot.val()), error);
export const leer = async (u, key) => (await get(path(u, key))).val();
export const guardar = (u, key, value) => set(path(u, key), value);
export const cambiar = (u, key, fn) =>
  runTransaction(path(u, key), fn, { applyLocally: false });
export const bonus = async (u) =>
  (await get(ref(db, "bonusVivi/" + u.uid))).val();

export { serverTimestamp };
let offset;
export function horaServidor() {
  if (offset === undefined) {
    offset = 0;
    onValue(ref(db, ".info/serverTimeOffset"), snap => { offset = snap.val() || 0; });
  }
  return Date.now() + offset;
}
