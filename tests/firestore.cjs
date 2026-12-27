if (!/^127[.]0[.]0[.]1:[0-9]+$/.test(process.env.FIRESTORE_EMULATOR_HOST))
  throw Error("Solo emulador local");
const assert = require("node:assert/strict");
const project = "demo-cultura-viva";
const base = "http://" + process.env.FIRESTORE_EMULATOR_HOST;
const database = "projects/" + project + "/databases/(default)";
const documents = base + "/v1/" + database + "/documents";
const photo = "https://lh3.googleusercontent.com/test";
const encoded = (data) =>
  Buffer.from(JSON.stringify(data)).toString("base64url");
function token(uid, {verified = true, provider = "google.com"} = {}) {
  const now = Math.floor(Date.now() / 1000);
  return (
    encoded({ alg: "none", typ: "JWT" }) +
    "." +
    encoded({
      sub: uid,
      user_id: uid,
      aud: project,
      iss: "https://securetoken.google.com/" + project,
      iat: now,
      exp: now + 3600,
      auth_time: now,
      email: uid + "@example.org",
      email_verified: verified,
      name: "Test",
      picture: photo,
      firebase: { sign_in_provider: provider },
    }) +
    "."
  );
}
function value(v) {
  if (Array.isArray(v)) return { arrayValue: { values: v.map(value) } };
  if (typeof v === "number") return { integerValue: String(v) };
  if (typeof v === "object") return { mapValue: { fields: fields(v) } };
  return { stringValue: v };
}
const fields = (data) =>
  Object.fromEntries(Object.entries(data).map(([key, v]) => [key, value(v)]));
async function request(method, path, auth, body, expected) {
  const response = await fetch(documents + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(auth ? { authorization: "Bearer " + auth } : {}),
    },
    body: body && JSON.stringify(body),
  });
  const json = await response.json();
  assert.equal(response.status, expected, JSON.stringify(json));
  return json;
}
(async () => {
  for (const [path, data] of Object.entries({
    "adminConfig/admins": {
      emails: ["admin@example.org", "second@example.org"],
    },
    "perfiles/teacher": { rol: "docente" },
    "registroEscolar/teacher": {
      rol: "docente",
      estado: "aprobado",
      nombre: "María Andrade",
      funcion: "Biología",
    },
    "perfiles/student": { rol: "estudiante" },
  }))
    await request("PATCH", "/" + path, "owner", { fields: fields(data) }, 200);
  // El acceso al panel depende de las dos cuentas verificadas, incluso con un rol docente.
  const configPath = "/adminConfig/admins";
  const config = emails => ({fields: fields({emails})});
  const allowed = ["admin@example.org", "second@example.org"];
  for (const actor of [null, token("student"), token("teacher"), token("other"),
    token("admin", {verified:false}), token("second", {provider:"password"})]) {
    for (const path of [configPath, "/registroEscolar", "/buzon", "/visitasUnicas", "/visitasPorCuenta"])
      await request("GET",path,actor,null,403);
    await request("PATCH",configPath,actor,config(allowed),403);
  }
  for (const actor of [token("admin"),token("second")]) {
    await request("GET",configPath,actor,null,200);
    await request("GET","/registroEscolar",actor,null,200);
    await request("PATCH",configPath,actor,config([...allowed,"other@example.org"]),403);
    await request("DELETE",configPath,actor,null,403);
  }
  for (const invalid of [allowed.slice(0,1),[allowed[0],allowed[0]],[...allowed,"other@example.org"]]) {
    await request("PATCH",configPath,"owner",config(invalid),200);
    await request("GET","/registroEscolar",token("admin"),null,403);
  }
  await request("PATCH",configPath,"owner",config(allowed),200);
  const { actividad } = await import("../public/js/avance.mjs");
  const basePost={titulo:"Bosques",texto:"Más contenido",video:"",enlace:"",imagenUrl:"",alt:""};
  const entry={...basePost,destino:"categoria-bosques",clave:"cvabcdefghijklmnop",grupo:"Ambiente"};
  const publish=(key,data,actor,status)=>request("POST",":commit",token(actor),{writes:[{
    update:{name:database+"/documents/"+key,fields:fields(data)},
    updateTransforms:[{fieldPath:"creado",setToServerValue:"REQUEST_TIME"}]
  }]},status);
  for(const actor of ["student","teacher"]) await publish("paginas/bosques",entry,actor,403);
  await publish("paginas/bosques",entry,"admin",200);
  await publish("paginas/bosques",entry,"second",403);
  await publish("ampliaciones/a",{...basePost,destino:entry.destino},"second",200);
  await publish("ampliaciones/b",{...basePost,destino:"valores"},"admin",200);
  await publish("ampliaciones/c",{...basePost,destino:"categoria-inexistente"},"admin",403);
  await publish("ampliaciones/c",{...basePost,destino:"valores",video:"bad"},"admin",403);
  for(const actor of ["student","teacher"]) await publish("ampliaciones/c",{...basePost,destino:"valores"},actor,403);
  for(const path of ["/paginas/bosques","/ampliaciones/a"]) {
    await request("GET",path,null,null,200);
    await request("PATCH",path,token("admin"),{fields:fields(basePost)},403);
    await request("DELETE",path,token("second"),null,403);
  }
  for(const path of ["/ediciones/home","/siteConfig/global"]) await request("PATCH",path,token("admin"),{fields:{}},403);
  const { subjects } = await import("../public/js/aula-catalogo.mjs");
  const user = token("student");
  const group={nombreCuenta:"Test",foto:photo,correo:"student@example.org",estado:"activo",curso:"Octavo",rol:"estudiante",especialidad:""};
  const register=(paralelos,expected)=>request("PATCH","/registroEscolar/student",user,{fields:fields({...group,paralelos})},expected);
  await register({Octavo:"A"},200);
  const badgePath = "/distintivos/student";
  for (const tipo of ["administrador","creador"]) {
    const body = {fields:fields({tipo})};
    await request("PATCH",badgePath,user,body,403);
    await request("PATCH",badgePath,token("admin"),body,403);
    await request("PATCH",badgePath,"owner",body,200);
    await request("GET",badgePath,user,null,200);
    await request("GET",badgePath,token("teacher"),null,403);
    await request("GET","/adminConfig/admins",user,null,403);
    await request("GET","/registroEscolar",user,null,403);
    await request("PATCH","/contenido/prueba",user,body,403);
    await request("DELETE",badgePath,user,null,403);
  }
  await request("PATCH",badgePath,token("admin"),{fields:fields({tipo:"otro"})},403);
  await request("PATCH",badgePath,token("admin"),{fields:fields({tipo:"creador",permisos:1})},403);
  await request("DELETE",badgePath,token("admin"),null,403);
  await request("PATCH","/distintivos/admin",token("admin"),{fields:fields({tipo:"creador"})},403);
  await register({Octavo:"B",Noveno:"C"},200);
  await register({Octavo:"Z"},403);
  await register({"Primero de Bachillerato":"A"},200);
  await register({"Primero":"A"},403);
  const marker = "/visitasUnicas/12345678-1234-4abb-8555-123456789abc";
  const secondBrowser = marker.replace("abc","def");
  const visitData = {fields:fields({visita:1})};
  await request("PATCH",marker,null,visitData,200);
  await request("PATCH",marker,null,visitData,200);
  await request("PATCH",secondBrowser,null,{fields:fields({visita:1,nombre:"x"})},403);
  await request("PATCH","/visitasUnicas/valor-invalido",null,visitData,403);
  await request("GET",marker,user,null,403);
  await request("PATCH",marker,null,{fields:fields({visita:2})},403);
  await request("DELETE",marker,null,null,403);
  const firstCount = await request("GET","/visitasUnicas",token("admin"),null,200);
  assert.equal(firstCount.documents.length,1);
  await request("PATCH",secondBrowser,null,visitData,200);
  const secondCount = await request("GET","/visitasUnicas",token("admin"),null,200);
  assert.equal(secondCount.documents.length,2);
  await request("PATCH","/visitasPorCuenta/student",user,visitData,403);
  const links={fields:fields({youtube:"https://www.youtube.com/@ejemplo",correo:{url:"canal@example.org",nombre:"Canal",info:"Oficial",foto:photo}})};
  await request("PATCH","/canales/oficiales",user,links,403);
  await request("PATCH","/canales/oficiales",token("admin"),links,200);
  await request("GET","/canales/oficiales",null,null,200);
  const pledge = async (identity, expected) => {
    const id = "abcdefghijklmnopqrst";
    const write = (path,data,fieldPath) => ({
      update:{name:database+"/documents/"+path,fields:fields(data)},
      updateTransforms:[{fieldPath,setToServerValue:"REQUEST_TIME"}],
    });
    await request("POST",":commit",user,{writes:[
      write("compromisosPublicos/"+id,{texto:"Cuidar los parques",...identity},"creadoEn"),
      write("compromisosAutores/"+id,{uid:"student"},"creadoEn"),
      write("compromisosEnvios/student",{id},"fecha")
    ]},expected);
  };
  await pledge({nombre:""},403);
  await pledge({nombre:"Test"},403);
  await pledge({nombre:"Test",foto:photo},200);
  const save = async (p, code = 200) =>
    request(
      "PATCH",
      "/progresoAula/student",
      user,
      { fields: fields(p) },
      code,
    );
  let p = {
    saldo: 0,
    resueltos: [],
    rango: 0,
    titulo: 0,
    ejercicio: "",
    respuesta: "",
  };
  await save(p);
  const lifePath = "/progresoAula/vidas";
  const lifeUser = token("vidas");
  const cleared = {fields:{...fields({...p,vidas:3}),pausaDesde:{nullValue:null}}};
  for (const vidas of [0,1,2]) {
    for (const hours of [11,12]) {
      const timestampValue = new Date(Date.now()-hours*3600000).toISOString();
      await request("PATCH",lifePath,"owner",{fields:{...fields({...p,vidas}),pausaDesde:{timestampValue}}},200);
      await request("PATCH",lifePath,lifeUser,{fields:fields({...p,vidas:3,saldo:99})},403);
      await request("PATCH",lifePath,lifeUser,cleared,hours===12?200:403);
    }
  }
  await request("PATCH",lifePath,"owner",{fields:{...fields({...p,vidas:1}),pausaDesde:{nullValue:null}}},200);
  await request("PATCH",lifePath,lifeUser,cleared,200);
  for (const vidas of [2,1,0]) {
    const wrong={...p,vidas,ejercicio:subjects[0][4][0][0],respuesta:"-999"};
    await request("PATCH",lifePath,lifeUser,{fields:fields(wrong)},403);
    await request("POST",":commit",lifeUser,{writes:[{
      update:{name:database+"/documents"+lifePath,fields:fields(wrong)},
      updateTransforms:[{fieldPath:"pausaDesde",setToServerValue:"REQUEST_TIME"}],
    }]},200);
    await request("PATCH",lifePath,lifeUser,cleared,403);
  }
  for (const [id, , answer] of subjects.flatMap((x) => x[4]).slice(0, 5)) {
    p = actividad(p, id, answer);
    await save(p);
  }
  await save({ ...p, saldo: 200 }, 403);
  await request(
    "PATCH",
    "/rankingViva/student",
    user,
    {
      fields: fields({
        nombre: "Test",
        foto: photo,
        semana: p.semana,
        semanal: p.semanal,
        total: 25,
      }),
    },
    200,
  );
  const rank = "/rankingViva/student";
  const vote = (who,valor,likes,dislikes,expected,as=who) => request("POST",":commit", token(as),{writes:[
    {update:{name:database+"/documents"+rank+"/votos/"+who,fields:fields({valor})}},
    {update:{name:database+"/documents"+rank+"/social/total",fields:fields({likes,dislikes})}}
  ]},expected);
  await vote("student",1,1,0,403);
  await vote("other",1,1,0,403,"third");
  await vote("other",1,99,0,403);
  await vote("other",1,1,0,200);
  await vote("other",1,2,0,403);
  await vote("third",-1,1,1,200);
  await vote("other",-1,0,2,200);
  await vote("other",0,0,1,403);
  await vote("other",-1,0,2,403);
  await vote("other",1,1,1,200);
  await request("GET",rank+"/votos/third",user,null,403);
  await request("GET",rank+"/votos/third",token("third"),null,200);
  await request("GET",rank+"/social/total",null,null,403);
  await request("PATCH",rank+"/social/total",token("other"),{fields:fields({likes:77,dislikes:0})},403);
  await request("PATCH",rank+"/votos/third",token("third"),{fields:fields({valor:1})},403);
  const card={nombre:"Test",foto:photo,semana:p.semana,semanal:p.semanal,total:25,titulo:0,racha:1,vigencia:0,insignias:1};
  await request("PATCH",rank,user,{fields:fields(card)},200);
  await request("PATCH",rank,user,{fields:fields({...card,correo:"a@b.com"})},403);
  await request("PATCH",rank,user,{fields:fields({...card,titulo:4})},403);
  const cover = "/fondosPerfil/student";
  const picture = {fields:fields({imagen:"data:image/jpeg;base64,/9j/AAAA"})};
  await request("PATCH",cover,token("other"),picture,403);
  await request("PATCH",cover,user,{fields:fields({imagen:"https://example.org/image"})},403);
  await request("PATCH",cover,user,{fields:fields({imagen:"data:image/jpeg;base64,/9j/"+"a".repeat(110000)})},403);
  await request("PATCH",cover,user,picture,200);
  await request("GET",cover,token("other"),null,200);
  await request("GET",cover,null,null,403);
  await request("DELETE",cover,token("other"),null,403);
  await request("DELETE",rank,user,null,200);
  await request("GET",rank+"/social/total",user,null,200);
  await request("GET",rank+"/social/total",token("other"),null,403);
  await request("GET",cover,token("other"),null,403);
  await request("GET",cover,user,null,200);
  await request("DELETE",cover,user,null,200);
  await vote("third",0,0,0,403);
  p = { ...p, saldo: 10, compras: ["terreno"] };
  await save(p);
  await save({ ...p, saldo: 5, compras: ["terreno", "azada"] });
  const newQuestion=subjects.at(-1)[4].at(-1);
  await save(actividad({...p,saldo:5,compras:["terreno","azada"]},newQuestion[0],newQuestion[2]));
  const data = {
    autorUid: "teacher",
    nombre: "María Andrade",
    funcion: "Biología",
    foto: photo,
    titulo: "Guía",
    texto: "",
    imagen: "data:image/webp;base64," + "A".repeat(400000),
    imagenAlt: "Material del aula",
    video: "https://www.youtube.com/watch?v=EiKEpstqGuw",
    enlace: "",
    estado: "pendiente",
  };
  async function create(id, auth, entry, expected) {
    const name = database + "/documents/aportesEducativos/" + id;
    return request(
      "POST",
      ":commit",
      auth,
      {
        writes: [
          {
            update: { name, fields: fields(entry) },
            currentDocument: { exists: false },
            updateTransforms: [
              { fieldPath: "creadoEn", setToServerValue: "REQUEST_TIME" },
            ],
          },
        ],
      },
      expected,
    );
  }
  await create(
    "student",
    token("student"),
    { ...data, autorUid: "student" },
    403,
  );
  await create(
    "wrong-name",
    token("teacher"),
    { ...data, nombre: "Nombre distinto" },
    403,
  );
  await create("wrong-photo", token("teacher"), { ...data, foto: "" }, 403);
  await create(
    "wrong-url",
    token("teacher"),
    { ...data, video: "javascript:alert(1)" },
    403,
  );
  await create("fake-admin", token("teacher"), {...data,distintivo:"administrador"},403);
  await create("fake-creator", token("teacher"), {...data,distintivo:"creador",funcion:""},403);
  await create("badge-only", user, {...data,autorUid:"student",distintivo:"creador",funcion:""},403);
  const permitPath = "/autoresAportes/student";
  const permit = {fields:fields({nombre:"Autor",estado:"aprobado",email:"student@example.org"})};
  const invitedPost = {...data,nombre:"Autor",autorUid:"student",distintivo:"creador",funcion:""};
  await request("PATCH",permitPath,user,permit,403);
  await request("PATCH",permitPath,"owner",permit,200);
  await request("GET",permitPath,token("teacher"),null,403);
  await create("invited",user,invitedPost,200);
  await create("invited-name",user,{...invitedPost,nombre:"Otro"},403);
  await create("invited-direct",user,{...invitedPost,estado:"aprobado"},403);
  await create("invited-unverified",token("student",{verified:false}),invitedPost,403);
  await request("DELETE",permitPath,"owner",null,200);
  await create("revoked",user,invitedPost,403);
  await create("valid", token("teacher"), data, 200);
  await request("PATCH","/distintivos/teacher","owner",{fields:fields({tipo:"administrador"})},200);
  await create("real-admin",token("teacher"),{...data,distintivo:"administrador"},200);
  await create("wrong-type",token("teacher"),{...data,distintivo:"creador",funcion:""},403);
  const teacher = {
    nombre: data.nombre,
    funcion: data.funcion,
    correo: "student@example.org",
    estado: "pendiente",
  };
  await request(
    "PATCH",
    "/solicitudesDocentes/student",
    user,
    { fields: fields(teacher) },
    403,
  );
  await request("PATCH","/solicitudesDocentes/student","owner",{fields:fields(teacher)},200);
  await request(
    "PATCH",
    "/solicitudesDocentes/student",
    token("admin"),
    { fields: fields({ ...teacher, estado: "aprobado" }) },
    200,
  );
  await create("creator-with-subject", user, {...data, autorUid:"student",distintivo:"creador"},403);
  await create("approved", user, { ...data, autorUid: "student",distintivo:"creador",funcion:"" }, 200);
  const path = "/aportesEducativos/valid";
  await request("GET", path, null, null, 403);
  await request(
    "PATCH",
    path + "?updateMask.fieldPaths=estado",
    token("teacher"),
    { fields: fields({ estado: "aprobado" }) },
    403,
  );
  await request(
    "PATCH",
    path + "?updateMask.fieldPaths=estado",
    token("admin"),
    { fields: fields({ estado: "aprobado" }) },
    200,
  );
  const published = await request(
    "POST",
    ":runQuery",
    null,
    {
      structuredQuery: {
        from: [{ collectionId: "aportesEducativos" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "estado" },
            op: "EQUAL",
            value: value("aprobado"),
          },
        },
        orderBy: [
          { field: { fieldPath: "creadoEn" }, direction: "DESCENDING" },
        ],
      },
    },
    200,
  );
  assert.equal(
    published[0].document.fields.nombre.stringValue,
    "María Andrade",
  );
  console.log(
    "Firestore: envío, identidad, revisión y consulta pública verificados",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
