import { app } from "/js/firebase-client.js?v=menu-editor1";
import {
  getDatabase,
  ref,
  get,
  set,
  runTransaction,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const db = getDatabase(
  app,
  "https://cultura-viva-2026-default-rtdb.firebaseio.com",
);
const path = (u, key) => ref(db, "viva/" + u.uid + "/" + key);
export const leer = async (u, key) => (await get(path(u, key))).val();
export const guardar = (u, key, value) => set(path(u, key), value);
export const cambiar = (u, key, fn) =>
  runTransaction(path(u, key), fn, { applyLocally: false });
export const bonus = async (u) =>
  (await get(ref(db, "bonusVivi/" + u.uid))).val();
