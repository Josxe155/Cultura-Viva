import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  getDoc,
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
export const auth = getAuth(app);
export const db = getFirestore(app);
export const redirectResult = getRedirectResult(auth);
let cachedAdminEmails;

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  const mobile =
    /Android|iPhone|iPad|iPod|IEMobile|Windows Phone/i.test(
      navigator.userAgent,
    ) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (mobile) return signInWithRedirect(auth, provider);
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
  if (!cachedAdminEmails) {
    const snapshot = await getDoc(doc(db, "adminConfig", "admins"));
    const emails = snapshot.exists() ? snapshot.data().emails : null;
    cachedAdminEmails =
      Array.isArray(emails) && emails.length === 2 && new Set(emails).size === 2
        ? emails.filter((email) => typeof email === "string")
        : [];
  }
  return (
    cachedAdminEmails.length === 2 && cachedAdminEmails.includes(user.email)
  );
}
