const assert = require("node:assert/strict");
const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
if (!/^127\.0\.0\.1:\d+$/.test(host)) throw Error("Solo emulador local");
const local = require("node:module").createRequire(
  require.resolve("../functions/package.json"),
);
const { initializeApp, deleteApp } = local("firebase-admin/app");
const { getDatabase } = local("firebase-admin/database");
const apps = [];
function account(uid, verified = true) {
  const app = initializeApp(
    {
      projectId: "demo-cultura-viva",
      databaseURL: "https://demo-cultura-viva-default-rtdb.firebaseio.com",
      databaseAuthVariableOverride: {
        uid,
        token: {
          email_verified: verified,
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
    const keys = mine.root.child("accesoVivi");
    await keys.get();
    await assert.rejects(
      account("invitado", false).root.child("accesoVivi").get(),
      /permission.denied/i,
    );
    await assert.rejects(keys.set({ primary: "test" }), /permission.denied/i);
    const day = Math.floor((Date.now() - 18000000) / 86400000);
    const bonus = "bonusVivi/prueba/";
    await assert.rejects(
      other.root.child(bonus + day).set(true),
      /permission.denied/i,
    );
    await assert.rejects(
      mine.root.child(bonus + (day + 1)).set(true),
      /permission.denied/i,
    );
    await mine.root.child(bonus + day).set(true);
    const plot=mine.parent.child("jardin");
    await plot.set({0:"flor",1:"regado",cesta:2});
    await assert.rejects(plot.update({isla:"0000000005000000000"}),/permission.denied/i);
    await assert.rejects(plot.update({premioIsla:true}),/permission.denied/i);
    // Partida anterior a la retirada de la isla, solo en el emulador.
    const legacy = initializeApp({
      projectId: "demo-cultura-viva",
      databaseURL: "https://demo-cultura-viva-default-rtdb.firebaseio.com",
    }, "legacy");
    apps.push(legacy);
    await getDatabase(legacy).ref("viva/prueba/jardin").update({isla:"2231211045420100001",premioIsla:true});
    const preserved = await plot.transaction(old=>({...old,0:"surco"}));
    assert.equal(preserved.snapshot.val().premioIsla,true);
    await assert.rejects(plot.child("isla").set("0000000005000000000"),/permission.denied/i);
    const stamp = {".sv":"timestamp"};
    await assert.rejects(plot.update({dia:1}),/permission.denied/i);
    await assert.rejects(plot.update({dia:2,avanceEn:stamp}),/permission.denied/i);
    await plot.update({dia:1,avanceEn:stamp});
    await plot.update({riegoEn:stamp});
    await plot.update({climaEn:stamp});
    await assert.rejects(plot.update({climaEn:stamp}), /permission.denied/i);
    await plot.update({lluviaEn:stamp});
    await assert.rejects(plot.update({lluviaEn:stamp}), /permission.denied/i);
    await assert.rejects(plot.update({lluviaEn:null}), /permission.denied/i);
    await getDatabase(legacy).ref("viva/prueba/jardin/climaEn").set(Date.now() - 120000);
    // Se bloquea otro cambio en la misma fecha de Guayaquil.
    if (Math.floor((Date.now()-120000-18000000)/86400000) === day)
      await assert.rejects(plot.update({climaEn:stamp}), /permission.denied/i);
    await getDatabase(legacy).ref("viva/prueba/jardin/climaEn").set(Date.now() - 86400000);
    await plot.update({climaEn:stamp});
    await assert.rejects(plot.update({dia:2,avanceEn:stamp}),/permission.denied/i);
    await assert.rejects(plot.update({riegoEn:stamp}),/permission.denied/i);
    await assert.rejects(plot.update({avanceEn:null,riegoEn:null}),/permission.denied/i);
    await plot.update({vendidas:2,ampliacion:1,15:"fuente"});
    await assert.rejects(plot.update({fuenteEn:0}),/permission.denied/i);
    const watered = await plot.transaction(old=>({...old,1:"flor",fuenteEn:stamp}));
    assert.ok(watered.committed);
    assert.equal(watered.snapshot.val()[1],"flor");
    await assert.rejects(plot.update({fuenteEn:stamp}),/permission.denied/i);
    await assert.rejects(plot.update({fuenteEn:null}),/permission.denied/i);
    await assert.rejects(plot.child("vendidas").set(3),/permission.denied/i);
    await plot.update({ampliacion:6,20:"fresa1",25:"calabaza2",35:"lavanda"});
    await plot.update({ampliacion:9,47:"colmena",36:"tulipan",pedidos:1});
    await plot.update({rutas:1,compost:true,bomba:true,2:"uva1",3:"zanahoria2",4:"sandia"});
    await plot.update({cesta:6,vendidas:4,taller:{ramo:1}});
    await assert.rejects(plot.child("taller/falso").set(1),/permission.denied/i);
    await assert.rejects(plot.child("taller/ramo").set(2),/permission.denied/i);
    await assert.rejects(plot.child("rutas").set(7),/permission.denied/i);
    await assert.rejects(plot.child("compost").set("sí"),/permission.denied/i);
    await assert.rejects(other.parent.child("jardin").get(),/permission.denied/i);
    await assert.rejects(plot.child("ampliacion").set(10),/permission.denied/i);
    await assert.rejects(plot.child("21").set("fresa3"),/permission.denied/i);
    await assert.rejects(plot.child("48").set("flor"),/permission.denied/i);
    await assert.rejects(plot.child("cesta").set(-1),/permission.denied/i);
    await mine.child("altavoz").set(true);
    await assert.rejects(other.child("altavoz").get(), /permission.denied/i);
    await mine.child("vivi").set(true);
    await assert.rejects(other.child("vivi").get(), /permission.denied/i);
    await assert.rejects(mine.child("vivi").set("sí"), /permission.denied/i);
    await mine.child("vivi").set(false);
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
