import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  initializeAuth,
  browserLocalPersistence,
  browserSessionPersistence,
  indexedDBLocalPersistence,
  setPersistence,
  browserPopupRedirectResolver,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  getDocFromServer,
  getFirestore,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBMgYaTpZj3WeQ1qP5-H8nfLrp_SS-mVhM",
  authDomain: "cultura-viva-2026.firebaseapp.com",
  projectId: "cultura-viva-2026",
  messagingSenderId: "945735123720",
  appId: "1:945735123720:web:b5bce7cdddbc6d6d4e22bd",
};

export const app = initializeApp(firebaseConfig);
export const auth = initializeAuth(app, {
  persistence: [browserLocalPersistence, indexedDBLocalPersistence, browserSessionPersistence],
  popupRedirectResolver: browserPopupRedirectResolver,
});
export const db = getFirestore(app);
let guestClient;
export function guestCommitments() {
  if (!guestClient) {
    const guestApp = initializeApp(firebaseConfig, "compromisos-visitante");
    guestClient = {
      auth: initializeAuth(guestApp, { persistence: [browserLocalPersistence, indexedDBLocalPersistence] }),
      db: getFirestore(guestApp),
    };
  }
  return guestClient;
}

// Firebase can restore an older tab session without migrating it. Promote it
// explicitly so the restored account survives closing and reopening the browser.
function durablePersistence() {
  try {
    const key = "cv-auth-storage-check";
    localStorage.setItem(key, "1");
    localStorage.removeItem(key);
    return browserLocalPersistence;
  } catch {
    return indexedDBLocalPersistence;
  }
}

export const persistentSession = setPersistence(auth, durablePersistence());
export const redirectResult = getRedirectResult(auth);

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    return await signInWithPopup(auth, provider);
  } catch (error) {
    if (
      [
        "auth/popup-blocked",
        "auth/operation-not-supported-in-this-environment",
      ].includes(error.code)
    ) {
      return signInWithRedirect(auth, provider);
    }
    throw error;
  }
}

export function authErrorMessage(error) {
  if (error?.code === "auth/popup-closed-by-user")
    return "Inicio de sesión cancelado.";
  if (error?.code === "auth/unauthorized-domain")
    return "Este dominio no está autorizado en Firebase Authentication. Agrega cultura-viva-ec.web.app en Dominios autorizados.";
  if (error?.code === "auth/operation-not-allowed")
    return "Activa Google en Firebase Console > Authentication > Proveedores de acceso.";
  if (error?.code === "auth/configuration-not-found")
    return "Firebase Authentication aún no está inicializado. Pulsa Get started en Firebase Console > Authentication y activa Google.";
  if (error?.code === "auth/invalid-api-key")
    return "La clave web de Firebase no es válida para este proyecto.";
  return `No se pudo iniciar sesión con Google (${error?.code || "error desconocido"}).`;
}

export async function isAdmin(user) {
  if (!user?.emailVerified || !user.email) return false;
  try {
    const snapshot = await getDocFromServer(doc(db, "adminConfig", "admins"));
    const emails = snapshot.data()?.emails;
    return (
      Array.isArray(emails) &&
      emails.length === 2 &&
      new Set(emails).size === 2 &&
      emails.includes(user.email)
    );
  } catch (error) {
    if (error.code === "permission-denied") return false;
    throw error;
  }
}
