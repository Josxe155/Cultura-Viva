const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineString } = require("firebase-functions/params");
const admin = require("firebase-admin");

admin.initializeApp();
const adminEmails = defineString("ADMIN_EMAILS", {
  default: ""
});


exports.syncAdminRole = onCall({ region: "us-central1" }, async (request) => {
  if (!request.auth?.uid || !request.auth.token.email) {
    throw new HttpsError("unauthenticated", "Inicia sesión con Google.");
  }
  const allowed = adminEmails.value().split(',').map(email => email.trim().toLowerCase()).filter(Boolean);
  const isAdmin = allowed.includes(request.auth.token.email.toLowerCase());
  await admin.auth().setCustomUserClaims(request.auth.uid, { admin: isAdmin });
  return { admin: isAdmin };
});

exports.recordVisit = onCall({ region: "us-central1" }, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "Inicia sesión con Google.");
  }
  const db = admin.firestore();
  await db.runTransaction(async transaction => {
    const visitRef = db.collection("visitas").doc(request.auth.uid);
    const statsRef = db.collection("estadisticas").doc("general");
    const visit = await transaction.get(visitRef);
    const stats = await transaction.get(statsRef);
    if (!visit.exists) {
      transaction.set(visitRef, {
        primeraVisitaEn: admin.firestore.FieldValue.serverTimestamp(),
        ultimaVisitaEn: admin.firestore.FieldValue.serverTimestamp()
      });
      transaction.set(statsRef, {
        usuariosUnicos: (stats.data()?.usuariosUnicos || 0) + 1,
        visitasTotales: (stats.data()?.visitasTotales || 0) + 1,
        actualizadaEn: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    } else {
      transaction.update(visitRef, { ultimaVisitaEn: admin.firestore.FieldValue.serverTimestamp() });
      transaction.set(statsRef, {
        visitasTotales: (stats.data()?.visitasTotales || 0) + 1,
        actualizadaEn: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
    }
  });
  return { ok: true };
});
