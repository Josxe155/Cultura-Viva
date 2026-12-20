const assert = require("node:assert/strict");
const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
if (!/^127\.0\.0\.1:\d+$/.test(host)) throw Error("Solo emulador local");
const local = require("node:module").createRequire(
  require.resolve("../functions/package.json"),
);
const { initializeApp, deleteApp } = local("firebase-admin/app");
const { getDatabase } = local("firebase-admin/database");
const apps = [];
function account(uid) {
  const app = initializeApp(
    {
      projectId: "demo-cultura-viva",
      databaseURL: "https://demo-cultura-viva-default-rtdb.firebaseio.com",
      databaseAuthVariableOverride: {
        uid,
        token: {
          email_verified: true,
          firebase: { sign_in_provider: "google.com" },
        },
      },
    },
    uid,
  );
  apps.push(app);
  return getDatabase(app).ref("viva/prueba/preferencias");
}
(async () => {
  const mine = account("prueba"),
    other = account("otro");
  try {
    await mine.child("noche").set(true);
    assert.equal((await mine.child("noche").once("value")).val(), true);
    await mine.child("ranking").set(false);
    assert.equal((await mine.child("ranking").once("value")).val(), false);
    await assert.rejects(
      other.child("noche").once("value"),
      /permission.denied/i,
    );
    await assert.rejects(
      mine.child("noche").set("texto"),
      /permission.denied/i,
    );
    console.log("Preferencias privadas verificadas");
  } finally {
    await Promise.all(apps.map(deleteApp));
  }
})();
