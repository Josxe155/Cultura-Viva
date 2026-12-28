const { chromium } = require("playwright"),
  fs = require("fs");
(async () => {
  const b = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
  });
  try {
    const p = await b.newPage();
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 150));
    });
    await p.route("**/*", (r) => {
      let u = new URL(r.request().url()),
        path = u.pathname;
      if (u.host === "www.gstatic.com")
        return r.fulfill({
          contentType: "application/javascript",
          headers: { "Access-Control-Allow-Origin": "*" },
          body: `
export const isSupported=async()=>false, initializeAnalytics=()=>{};
const admins=["first@example.org","second@example.org"];
const testUser={uid:"test",displayName:"María Andrade",photoURL:"https://lh3.googleusercontent.com/mock-photo",metadata:{creationTime:"2025-06-10T14:00:00Z",lastSignInTime:"2026-03-01T12:00:00Z"},email:location.search.includes("staff")?"staff@example.org":admins[0],emailVerified:true,providerData:[{providerId:"google.com"}],getIdToken:async()=>true,getIdTokenResult:async()=>({claims:{name:"María Andrade",picture:"https://lh3.googleusercontent.com/mock-photo"}})};
const listeners=new Map();
const badges=window.badges ||= new Map();
export const onSnapshot=(key,fn)=>{
  const notify=()=>fn({data:()=>JSON.parse(localStorage[key]||"null")});
  badges.set(key,notify);notify();return ()=>badges.delete(key);
};
const readValue=path=>JSON.parse(localStorage[path]??"null");
const snap=path=>({val:()=>readValue(path)});
window.mockReads={};
const count=key=>window.mockReads[key]=(window.mockReads[key]||0)+1;
export const onValue=(path,fn)=>{
 listeners.set(path,fn);
 fn(snap(path));
 return ()=>listeners.delete(path);
},onDisconnect=()=>({remove:async()=>{}}),remove=async path=>{delete localStorage[path]},getDatabase=()=>({}),ref=(db,path)=>path,get=async path=>snap(path),
set=async(path,v)=>{localStorage[path]=JSON.stringify(v);listeners.get(path)?.(snap(path))};
window.remoteUpdate=set;
export const initializeApp=()=>({}), initializeAuth=()=>({authStateReady:async()=>{},currentUser:location.search.includes("guest")?null:testUser}),
browserLocalPersistence={},indexedDBLocalPersistence={},setPersistence=async()=>{},browserSessionPersistence={},browserPopupRedirectResolver={},getRedirectResult=async()=>null,
signInAnonymously=async()=>({user:{uid:"visitante"}}),GoogleAuthProvider=class {setCustomParameters(){}},signInWithPopup=async()=>{if(window.cancelGoogle)throw {code:"auth/popup-closed-by-user"};return window.changeUser({...testUser,uid:"entry",email:"entry@example.org"})},signInWithRedirect=()=>{},getFirestore=()=>({}),
getDocFromServer=async path=>{
 if(path.startsWith("perfiles/")){
   if(window.pendingProfileRead)await window.pendingProfileRead;
   if(window.failRead)throw Error("offline");
   return {data:()=>localStorage[path]?JSON.parse(localStorage[path]):location.search.includes("onboard")?undefined:{rol:"estudiante"}};
 }
 if(path.startsWith("registroEscolar/")){
   const current=localStorage[path];
   return {data:()=>current?JSON.parse(current):location.search.includes("onboard")?undefined:{rol:"estudiante",estado:"activo",curso:"Octavo"}};
 }
 if(path.startsWith("solicitudesDocentes/"))return {data:()=>localStorage[path]?JSON.parse(localStorage[path]):undefined};
 if(path.startsWith("credencialesDocentes/")) return {data:()=>undefined};
 if(path.startsWith("progresoAula/"))return {data:()=>JSON.parse(localStorage[path]||"null")};
 if(path.startsWith("autoresAportes/") || path.startsWith("distintivos/")) return {data:()=>JSON.parse(localStorage[path]||"null")};
 if(path!=="adminConfig/admins")throw Error(path);
 return {data:()=>({emails:admins})};
},
onAuthStateChanged=(a,f)=>{window.changeUser=u=>f(a.currentUser=u);window.logout=()=>window.changeUser(null);f(a.currentUser)},
signOut=()=>window.logout(),doc=(db,...a)=>a.join('/'),getDoc=async k=>(count(k),{exists:()=>!!localStorage[k],data:()=>localStorage[k]?JSON.parse(localStorage[k]):undefined}),getDocs=(q)=>{count(q.name);
  if(!["rankingViva","buzon","paginas","ampliaciones","aportesEducativos","registroEscolar","visitasUnicas"].includes(q?.name))return [];
  const docs=Object.keys(localStorage).filter(key=>key.startsWith(q.name+"/")&&key.split("/").length===2).map(ref=>({ref,id:ref.split("/")[1],data:()=>JSON.parse(localStorage[ref])}))
    .filter(item=>(q.filters||[]).every(filter=>!filter||item.data()[filter.field]===filter.value));
  return {docs,size:docs.length,forEach:fn=>docs.forEach(fn)};
},getCountFromServer=async q=>({data:()=>({count:getDocs(q).size})}),collection=(db,name)=>({name}),query=({name},...filters)=>({name,filters}),where=(field,op,value)=>({field,value}),limit=()=>{},orderBy=()=>{},startAfter=()=>{},serverTimestamp=()=>Date.now(),deleteDoc=async k=>{localStorage.removeItem(k);badges.get(k)?.()},updateDoc=async(k,x)=>{localStorage[k]=JSON.stringify({...JSON.parse(localStorage[k]),...x})},setDoc=async(k,x)=>{if(window.failSave)throw Error("offline");localStorage[k]=JSON.stringify(x);badges.get(k)?.()},runTransaction=async (db, fn)=>{
 if(typeof db!=="string")return fn({get:getDoc,set:setDoc});
 const value=fn(readValue(db));
 if(value!==undefined)await set(db,value);
 return {committed:value!==undefined,snapshot:snap(db)};
},writeBatch=()=>({set:setDoc,commit:async()=>{}})`,
        });
      if (u.host === "lh3.googleusercontent.com")
        return r.fulfill({ path: "public/assets/logo.svg", contentType: "image/svg+xml" });
      if (u.host === "www.googletagmanager.com") return r.fulfill({body:"",contentType:"application/javascript"});
      if (u.host !== "localhost")
        return r.fulfill({ body: "", contentType: "text/css" });
      if (path === "/") path = "/index.html";
      if (!path.includes(".")) path += ".html";
      return r.fulfill({ path: "public" + path });
    });
    const assert = require("node:assert/strict");
    const verification = fs.readFileSync("public/index.html","utf8").match(/<meta name="google-site-verification" content="([^"]+)"/g);
    assert.equal(verification?.length,1);
    // Comprueba también las páginas tal como llegan, antes de ejecutar JavaScript.
    const origin = "https://cultura-viva-ec.web.app";
    const sitemap = fs.readFileSync("public/sitemap.xml","utf8");
    const robots = fs.readFileSync("public/robots.txt","utf8");
    assert.ok(robots.split(/\r?\n/).includes("Sitemap: " + origin + "/sitemap.xml"));
    const html = Object.fromEntries(fs.readdirSync("public")
      .filter(file => file.endsWith(".html") && !["admin.html","edicion.html","pagina.html"].includes(file))
      .map(file => [file === "index.html" ? "/" : "/" + file.slice(0,-5), fs.readFileSync("public/"+file,"utf8")]));
    const audit = await p.evaluate(({html,sitemap}) => {
      const parser = new DOMParser();
      const xml = parser.parseFromString(sitemap,"application/xml");
      const locations = [...xml.querySelectorAll("url > loc")].map(loc=>loc.textContent);
      const pages = Object.entries(html).map(([path,source])=>{
        const doc = parser.parseFromString(source,"text/html");
        return {
          path, title:doc.title, headings:doc.querySelectorAll("h1").length,
          description:doc.querySelector('meta[name="description"]')?.content,
          blocked:[...doc.querySelectorAll('meta[name="robots"],meta[name="googlebot"]')]
            .some(meta=>/noindex|none/i.test(meta.content)),
          links:[...doc.querySelectorAll("a[href]")].map(a=>a.getAttribute("href"))
            .filter(href=>href.startsWith("/")).map(href=>href.split(/[?#]/)[0])
        };
      });
      return {locations,pages};
    },{html,sitemap});
    assert.deepEqual(audit.locations.sort(),Object.keys(html).map(path=>origin+path).sort());
    const reachable = new Set(["/"]);
    for (const page of audit.pages) {
      assert.ok(page.title.includes("Cultura Viva") && page.description?.trim(),page.path);
      assert.equal(page.headings,1,page.path);
      assert.equal(page.blocked,false,page.path);
      for (const link of page.links) assert.ok(Object.hasOwn(html,link),page.path+" → "+link);
    }
    for (const path of reachable)
      for (const link of audit.pages.find(page=>page.path===path).links) reachable.add(link);
    assert.equal(reachable.size,audit.pages.length);
    assert.equal(new Set(audit.pages.map(page=>page.title)).size,audit.pages.length);
    const metrics = () => p.evaluate(() => {
      const layer = document.querySelector('iframe[title="Estadísticas"]').contentWindow.dataLayer;
      return layer.filter(entry => entry[0] === "event").map(entry => [entry[1], entry[2]]);
    });
    const recorded = name => p.waitForFunction(event =>
      document.querySelector('iframe[title="Estadísticas"]')?.contentWindow.dataLayer?.some(e => e[1] === event), name);
    await p.setViewportSize({ width: 360, height: 800 });
    await p.goto("https://localhost/aula?guest&onboard");
    await p.getByRole("heading", { name: "¿Eres docente o eres estudiante?" }).waitFor();
    assert.equal(await p.getByRole("button", { name: "Iniciar sesión" }).count(), 0);
    await p.getByText("Estudiante", { exact: true }).click();
    await p.getByRole("button", { name: "Continuar", exact: true }).click();
    const levels = ["Octavo", "Noveno", "Décimo", "Primero de Bachillerato",
      "Segundo de Bachillerato", "Tercero de Bachillerato"];
    assert.deepEqual(await p.locator('select[name="curso"] option').allTextContents(), ["Elige tu curso", ...levels]);
    await p.getByLabel("Curso", {exact:true}).selectOption("Noveno");
    await p.getByLabel("Paralelo",{exact:true}).selectOption("B");
    assert.equal(await p.getByLabel("Carrera de bachillerato", { exact: true }).isVisible(), false);
    await p.getByLabel("Curso", {exact:true}).selectOption("Primero de Bachillerato");
    await p.getByLabel("Paralelo",{exact:true}).selectOption("C");
    assert.equal(await p.getByLabel("Carrera de bachillerato", { exact: true }).locator("option").count(), 6);
    await p.getByLabel("Carrera de bachillerato", { exact: true }).selectOption("Química");
    await p.getByRole("button", { name: "Entrar a Cultura Viva" }).click();
    await p.getByRole("button", { name: "Iniciar sesión con Google", exact: true }).waitFor();
    assert.equal(await p.evaluate(() => localStorage["registroEscolar/entry"]), undefined);
    await p.reload();
    await p.getByRole("button", { name: "Iniciar sesión con Google", exact: true }).click();
    await p.getByRole("button", { name: "Abrir mi perfil" }).waitFor();
    const entry = await p.evaluate(() => JSON.parse(localStorage["registroEscolar/entry"]));
    assert.equal(entry.especialidad, "Química");
    assert.equal(entry.paralelos["Primero de Bachillerato"],"C");
    assert.equal(entry.rol, "estudiante");
    assert.equal((await metrics()).filter(([name])=>name==="page_view").length,0);
    await p.click(".cv-avatar-link");
    assert.equal(await p.innerText(".profile-role strong"), "Primero de Bachillerato C");
    await recorded("abrir_perfil");
    await p.click(".cv-dismiss");
    await p.click(".cv-avatar-link");
    assert.deepEqual((await metrics()).map(([name])=>name),["abrir_perfil"]);
    await p.click(".cv-dismiss");

    await p.evaluate(() => {
      localStorage.removeItem("cv-registro-entrada-completa");
      sessionStorage.removeItem("cv-registro-entrada");
    });
    await p.evaluate(()=>{localStorage.removeItem("registroEscolar/entry");localStorage.removeItem("perfiles/entry");});
    await p.goto("https://localhost/?guest&onboard");
    await p.getByText("Docente", { exact: true }).click();
    await p.getByRole("button", { name: "Continuar", exact: true }).click();
    await p.getByLabel("Nombre y apellido").fill("María Gómez");
    await p.getByLabel("Asignatura o función en la institución").fill("Docente de Lengua");
    await p.evaluate(()=>window.cancelGoogle=true);
    await p.getByRole("button", {name:"Registrarse"}).click();
    await p.getByText(/debes verificar tu cuenta con Google/).waitFor();
    assert.equal(await p.getByLabel("Nombre y apellido").inputValue(),"María Gómez");
    assert.equal(await p.evaluate(()=>localStorage["registroEscolar/entry"]),undefined);
    await p.evaluate(()=>window.cancelGoogle=false);
    await p.getByRole("button", {name:"Registrarse"}).click();
    await p.waitForSelector(".cv-avatar-link");
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage["registroEscolar/entry"]).estado),"pendiente");
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage["registroEscolar/entry"]).funcion),"Docente de Lengua");
    await p.evaluate(()=>localStorage.removeItem("cv-registro-entrada-completa"));
    await p.goto("https://localhost/?guest&onboard");
    await p.getByText("Ya tengo una cuenta").click();
    await p.waitForSelector(".cv-avatar-link");
    assert.equal(await p.locator(".cv-choice").count(),0);
    await p.evaluate(()=>{localStorage.removeItem("registroEscolar/entry");localStorage.removeItem("perfiles/entry");localStorage.removeItem("cv-registro-entrada-completa");});
    await p.goto("https://localhost/?guest&onboard");
    await p.getByText("Ya tengo una cuenta").click();
    await p.getByText(/aún no tiene un perfil/).waitFor();
    assert.equal(await p.locator(".cv-choice input").count(),2);
    await p.evaluate(() => {
      sessionStorage.removeItem("cv-registro-entrada");
      localStorage.setItem("cv-registro-entrada-completa", "1");
      localStorage["registroEscolar/test"] = JSON.stringify({rol:"estudiante", estado:"activo", curso:"Octavo"});
    });
    await p.goto("https://localhost/compromiso");
    await p.locator("#commitmentIdentity strong").waitFor();
    await p.fill("#pledgeText","Cuidar el agua");
    assert.match(await p.innerText("#commitmentIdentity"),/Cuidar el agua/);
    assert.equal(await p.locator("#commitmentIdentity input").count(), 0);

    await p.getByRole("button", { name: "Abrir mi perfil" }).click();
    await p.locator(".profile-stats").waitFor();
    await p.click(".cover-edit");
    await p.setInputFiles(".cover-tools input[type=file]",{name:"banner.png",mimeType:"image/png",buffer:await p.screenshot()});
    await p.waitForSelector("[data-save]");
    await p.locator(".cover-tools input[type=range]").press("ArrowRight");
    await p.click("[data-save]");
    await p.waitForSelector(".cv-profile > .rank-cover[style]");
    const banner=await p.evaluate(()=>localStorage["fondosPerfil/test"]);
    assert.match(banner,/data:image.jpeg;base64/);
    await p.evaluate(b=>localStorage["fondosPerfil/vecino"]=b,banner);
    await p.click(".cover-edit");
    await p.click("[data-view-cover]");
    await p.waitForSelector(".cover-view img");
    await p.keyboard.press("Escape");
    await p.click("[data-remove]");
    await p.click("[data-save]");
    await p.waitForSelector(".cover-tools",{state:"detached"});
    assert.equal(await p.evaluate(()=>localStorage["fondosPerfil/test"]),undefined);
    await p.getByLabel("Curso y paralelo").selectOption("B");
    await p.locator(".profile-role").getByText("Octavo B",{exact:true}).waitFor();
    assert.equal(await p.innerText(".profile-role"), "Octavo B");
    const center = async selector => {const {x,width}=await p.locator(selector).boundingBox();return x+width/2};
    assert.ok(Math.abs(await center(".profile-role strong")-await center(".cv-identity")) < 1);
    assert.equal(await p.locator(".cv-profile input[type=checkbox]").count(), 0);
    await p.click(".cv-dismiss");
    const { currentGrade, canChooseCareer } = await import("../public/js/cursos-escolares.mjs");
    const base = { rol: "estudiante", curso: "Octavo", edadInicial: 13,
      edadRegistradaEn: new Date("2025-06-10T15:00:00Z") };
    const before = new Date("2026-05-04T04:59:59Z");
    const after = new Date("2026-05-04T05:00:00Z");
    assert.equal(currentGrade(base, before), "Octavo");
    assert.equal(currentGrade(base, after), "Noveno");
    assert.equal(currentGrade({ ...base, curso: "Séptimo", edadInicial: 12 }, before), null);
    assert.equal(currentGrade({ ...base, curso: "Séptimo", edadInicial: 12 }, after), "Octavo");
    assert.equal(currentGrade({ ...base, edadInicial: 12 }, before), null);
    assert.equal(currentGrade({ ...base, edadInicial: 12 }, after), "Octavo");
    levels.forEach((curso, index) => {
      const record = { ...base, curso, edadInicial: 13 + index };
      assert.equal(currentGrade(record, before), curso);
      assert.equal(currentGrade({ ...record, edadInicial: 12 + index }, before), null);
      assert.equal(currentGrade(base, new Date(Date.UTC(2025 + index, 7, 1))), curso);
      assert.equal(canChooseCareer(record, before), index >= 3);
      assert.equal(canChooseCareer(record, after), index >= 2);
    });
    assert.equal(currentGrade(base, new Date("2031-08-01")), null);
    await p.click(".cv-avatar-link");
    await p.getByText("Confirmar edad y curso").click();
    assert.deepEqual(await p.locator('select[name="curso"] option').allTextContents(), ["Elige tu curso", ...levels]);
    await p.getByLabel("Curso", {exact:true}).selectOption("Octavo");
    await p.getByLabel("Paralelo",{exact:true}).selectOption("A");
    await p.getByLabel("Edad actual en años").fill("12");
    await p.getByLabel("Confirmo que mi edad y curso son correctos.").check();
    await Promise.all([p.waitForEvent("load"), p.getByText("Guardar registro").click()]);
    await p.click(".cv-avatar-link");
    assert.equal(await p.locator(".profile-role").innerText(), "Estudiante");
    assert.equal(await p.getByText("Confirmar edad y curso").count(), 0);
    await p.goto("https://localhost/aula");
    await p.getByText(/El Aula de práctica ofrece/).waitFor();
    assert.equal(await p.locator("#aulaCourse").count(), 0);
    await p.evaluate(() => {
      const student = JSON.parse(localStorage["registroEscolar/test"]);
      localStorage["registroEscolar/test"] = JSON.stringify({ ...student, edadInicial: 15, curso: "Décimo", edadRegistradaEn: Date.UTC(new Date().getUTCFullYear() - 1, 0, 2) });
    });
    await p.goto("https://localhost/");
    await p.getByLabel("Carrera", { exact: true }).selectOption("otra");
    await p.getByLabel("Nombre de la carrera").fill("Ingeniería Ambiental");
    await p.getByText("Guardar carrera").click();
    await p.locator(".profile-role").getByText("Ingeniería Ambiental").waitFor();
    await p.reload();
    await p.click(".cv-avatar-link");
    await p.getByText("Cambiar carrera").click();
    await p.getByLabel("Carrera", { exact: true }).selectOption("Informática");
    await p.getByText("Guardar carrera").click();
    await p.locator(".profile-role").getByText("Informática").waitFor();
    await p.goto("https://localhost/aula");
    await p.waitForSelector("[data-subject]");
    assert.equal(await p.locator("[data-subject]").count(), 16);
    assert.equal(await p.locator("#aulaCourse").count(), 0);
    await p.evaluate(() => localStorage.removeItem("registroEscolar/test"));
    await p.evaluate(() => {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("registroEscolar/")) localStorage.removeItem(key);
      }
      localStorage["registroEscolar/test"] = JSON.stringify({rol:"estudiante",estado:"activo",curso:"Octavo",nombreCuenta:"María Andrade",correo:"first@example.org"});
      localStorage["registroEscolar/profesor"] = JSON.stringify({rol:"docente",estado:"pendiente",funcion:"Matemáticas",nombreCuenta:"Luis Torres",correo:"luis@example.org"});
    });
    await p.goto("https://localhost/aula");
    await p.waitForSelector("[data-subject]");
    assert.equal(await p.locator("[data-subject]").count(), 7);
    assert.equal(await p.locator("#aulaCourse").count(), 0);
    await p.goto("https://localhost/admin");
    const total = p.locator("#accountTotals strong").first();
    await p.getByText(/Una cuenta por registro escolar/).waitFor();
    assert.equal(await total.innerText(), "2");
    assert.equal(await p.innerText(".cv-visitors strong"),"1");
    await p.reload();
    await p.getByText(/Una cuenta por registro escolar/).waitFor();
    assert.equal(await total.innerText(), "2");
    assert.equal(await p.innerText(".cv-visitors strong"),"1");
    assert.equal(await p.locator("#myBadge,.cv-badge-editor").count(),0);
    assert.ok(await p.locator("#adminPanel").isVisible());
    for (const selector of ["#refreshRegistry","#openReview","#registryFilters button[type=reset]",".school-section--docente .school-details"]) {
      const [r,g,b] = await p.locator(selector).first().evaluate(el => getComputedStyle(el).backgroundColor.match(/\d+/g).map(Number));
      assert.ok(g > r && g > b, selector+" debe usar un fondo verde");
    }
    await p.getByRole("button", {name:/Solicitudes pendientes/}).click();
    await p.getByRole("button", {name:"Verificar docente"}).click();
    await p.getByText("No hay coincidencias.").waitFor();
    assert.equal(await p.locator("#accountTotals strong").last().innerText(), "0");
    await p.getByRole("button", {name:"Limpiar"}).click();
    await p.getByLabel("Correo electrónico").fill("luis@example.org");
    await p.getByRole("button", {name:"Buscar", exact:true}).click();
    await p.getByText("Docente verificado").waitFor();
    assert.equal(await p.locator(".school-account select").count(),0);
    assert.equal(await p.locator(".school-account").count(), 1);
    assert.equal(await total.innerText(), "2");
    assert.equal(await p.innerText(".cv-visitors strong"),"1");
    await p.evaluate(() => {
      localStorage.removeItem("registroEscolar/test");
      localStorage.removeItem("registroEscolar/profesor");
    });
    if (process.argv[2])
      for (let w of [360, 1280]) {
        await p.setViewportSize({ width: w, height: 800 });
        for (let f of fs
          .readdirSync("public")
          .filter((f) => f.endsWith("html"))) {
          await p.goto(
            "https://localhost/" +
              f +
              (f === "pagina.html" ? "?slug=test" : ""),
          );
          await recorded("page_view");
          const pageEvents = (await metrics()).filter(([name])=>name==="page_view");
          assert.equal(pageEvents.length, 1);
          const screen = f === "index.html" ? "inicio" : f.replace(".html","");
          assert.deepEqual(pageEvents[0][1], {
            send_to:"G-2KYCR9PLSK", seccion:screen, page_title:screen,
            page_location:"https://localhost/"+(screen==="inicio"?"":screen),page_referrer:""
          });
          if (f === "aula.html") await p.locator(".aula-summary .moneda").waitFor();
          if (f === "vivi.html") await p.locator("#vivi .avatar-vivi").waitFor();
          await p.evaluate(async () => {
            await Promise.all([...document.images].map((img) => {
              img.loading = "eager";
              return img.decode().catch(() => {});
            }));
          });
          let issues = await p.evaluate(() =>
            [
              document.body.scrollWidth > innerWidth ? "overflow" : "",
              ...Array.from(document.images)
                .filter((i) => !i.naturalWidth)
                .map((i) => i.src),
              ...Array.from(document.querySelectorAll('a[href="#main"]'))
                .filter((i) => !document.querySelector("#main"))
                .map((i) => "main"),
            ].filter(Boolean),
          );
          if (issues.length) errors.push([w, f, issues]);
          await p.evaluate(()=>document.documentElement.classList.add("noche"));
          assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth), "Desborde nocturno "+f+" "+w);
          if(f==="compromiso.html"){
            assert.notEqual(await p.locator("#pledgeForm").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(255, 255, 255)");
          }
        }
      }
    await p.setViewportSize({ width: 360, height: 800 });
    await p.goto("https://localhost/?onboard");
    await p.click(".cv-avatar-link");
    assert.equal(await p.locator(".cv-identity .cv-admin-badge").count(),0);
    assert.ok(await p.locator(".cv-identity a[href='/admin']").isVisible());
    assert.equal(await p.locator(".cv-choice").count(),0);
    await p.goto("https://localhost/?onboard&staff");
    await p.getByText("¿Eres docente o eres estudiante?").waitFor();
    await p.keyboard.press("Escape");
    assert.equal(await p.locator("dialog[open]").count(), 1);
    assert.equal(await p.locator(".cv-choice .btn").isDisabled(), true);
    assert.equal(await p.locator(".visual-edit-toggle").count(), 0);
    await p.getByText("Docente", { exact: true }).click();
    await p.evaluate(() => (window.failSave = true));
    await p.click(".cv-choice .btn");
    await p.getByText(/No se pudo guardar. Revisa/).waitFor();
    await p.evaluate(() => (window.failSave = false));
    await p.click(".cv-choice .btn");
    await p.getByLabel("Asignatura o función en la institución").fill("Docente de Inglés");
    await p.getByRole("button", { name: "Registrarse" }).click();
    await p.waitForSelector(".cv-avatar-link");
    await p.reload();
    await p.waitForSelector(".cv-avatar-link");
    assert.equal(await p.locator("dialog[open]").count(), 0);
    await p.click("#hamb");
    await p.click(".cv-profile-link");
    await p.getByText("María Andrade", { exact: true }).waitFor();
    await p.locator(".cv-identity img").waitFor();
    await p.getByText("Docente", { exact: true }).waitFor();
    assert.equal(await p.getByText("Cambiar tipo de perfil").count(), 0);
    assert.equal(await p.locator(".profile-shortcuts, .profile-settings").count(),0);
    await p.locator(".racha").waitFor();
    await p.click(".cv-dismiss");
    await p.click("#hamb");
    await p.click(".cv-menu-actions .nav-login");
    await p.waitForSelector(".nav-auth .nav-login");
    assert.equal(await p.locator(".cv-profile").count(), 0);
    await p.evaluate(() => {
      window.changeUser({
        uid: "another",
        email: "other@example.org",
        emailVerified: true,
        providerData: [{ providerId: "google.com" }],
        getIdToken: async () => true,
      });
    });
    await p.getByText("Estudiante", { exact: true }).click();
    await p.click(".cv-choice .btn");
    await p.getByLabel("Curso", {exact:true}).selectOption("Tercero de Bachillerato");
    await p.getByLabel("Paralelo",{exact:true}).selectOption("B");
    await p.getByLabel("Carrera de bachillerato", { exact: true }).selectOption("Informática");
    await p.getByRole("button", { name: "Guardar registro" }).click();
    await p.waitForSelector(".cv-avatar-link");
    assert.equal(
      await p
        .locator(".visual-edit-toggle,.edit-page,[data-admin-link]")
        .count(),
      0,
    );
    assert.deepEqual(
      await p.evaluate(() => JSON.parse(localStorage["perfiles/another"])),
      { rol: "estudiante" },
    );
    assert.equal(await p.evaluate(() => JSON.parse(localStorage["registroEscolar/another"]).especialidad), "Informática");
    const { subjects: catalog, questionsForCourse } = await import("../public/js/aula-catalogo.mjs");
    const exercises = new Map(catalog.flatMap((subject) => subject[4]).map((item) => [item[0], item]));
    const exerciseId = () => p.locator(".aula-exercise").getAttribute("data-exercise");
    async function answerExercise(right = true) {
      const [,, solution, options] = exercises.get(await exerciseId());
      if (options === "number") {
        await p.getByLabel("Respuesta numérica").fill(right ? solution : "-999");
      } else if (Array.isArray(options[0])) {
        const order = right ? solution.split("|") : options.map(([value]) => value).fill(options[0][0]);
        for (const [index, value] of order.entries()) await p.getByLabel("Frase " + (index + 1)).selectOption(value);
      } else {
        await p.getByRole("radio", { name: right ? solution : options[0], exact: true }).check();
      }
      await p.getByRole("button", { name: "Comprobar respuesta" }).click();
    }
    await p.goto("https://localhost/aula");
    await p.getByRole("button", { name: /Inglés/ }).click();
    const firstRound = [];
    await answerExercise(false);
    await p.getByText("Todavía no.", { exact: false }).waitFor();
    for (const credits of [5, 10, 15]) {
      firstRound.push(await exerciseId());
      await answerExercise();
      await p.getByText("Saldo actualizado: " + credits + " Puntos Viva.", { exact: false }).waitFor();
      if (credits !== 15) await p.getByRole("button", { name: "Siguiente" }).click();
    }
    assert.equal(new Set(firstRound).size, 3);
    assert.equal(await p.evaluate(()=>window.mockReads["rankingViva/test"]),1);
    assert.equal(await p.evaluate(()=>localStorage["viva/test/preferencias/ranking"]),"false");
    await p.getByRole("button", { name: "Colección de títulos" }).click();
    await p.getByRole("button", { name: "Canjear", exact: true }).click();
    await p.locator(".aula-titles .equipped").getByText("Explorador").waitFor();
    assert.equal(await p.locator("#aulaNotice").innerText(),"");
    await p.reload();
    await p.locator(".aula-summary").getByText("Explorador").waitFor();
    assert.equal(await p.locator(".aula-summary strong").first().innerText(), "10");
    await p.getByRole("button", { name: /Inglés/ }).click();
    assert.match(await p.locator(".aula-subject-label").innerText(), /Intermedio/);
    assert.equal(firstRound.includes(await exerciseId()), false);
    await p.goto("https://localhost/aula?guest");
    const basic = ["matematicas", "ingles", "lengua", "naturales", "sociales", "arte", "fisica-ed"];
    const allSubjects = catalog.map(([id]) => id);
    assert.equal(allSubjects.length, 16);
    for (const course of ["octavo", "noveno", "decimo", "primero-bgu", "segundo-bgu", "tercero-bgu", "octavo"]) {
      await p.selectOption("#aulaCourse", course);
      const ids = await p.locator("[data-subject]").evaluateAll(nodes => nodes.map(n => n.dataset.subject));
      assert.deepEqual(ids, course.endsWith("-bgu") ? allSubjects : basic);
      const bank = catalog.flatMap(subject => {
        const questions = questionsForCourse(subject, course);
        assert.equal(questions.length > 0, ids.includes(subject[0]));
        return questions;
      });
      assert.equal(new Set(bank.map(([id]) => id)).size, bank.length);
      assert.ok((await p.locator(".aula-summary > div:nth-child(3) strong").innerText()).endsWith(" / " + bank.length));
    }
    await p.getByRole("button", { name: /Inglés/ }).click();
    const previousExercise = await exerciseId();
    await p.getByRole("button", { name: "Nueva ronda" }).click();
    assert.notEqual(await exerciseId(), previousExercise);
    await answerExercise();
    await p.locator(".aula-correct").waitFor();
    const visitMarkers = () => p.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith("visitasUnicas/")));
    const visits = await visitMarkers();
    assert.equal(visits.length,1);
    // Reintentar si el servidor guardó la visita pero se perdió la confirmación.
    await p.evaluate(key => localStorage.setItem("cv-visita-v1",key.split("/")[1]),visits[0]);
    await p.goto("https://localhost/aula");
    await p.waitForFunction(()=>localStorage["cv-visita-v1"]==="ok");
    assert.deepEqual(await visitMarkers(),visits);
    await p.getByRole("button", { name: /Inglés/ }).click();
    for (const lives of [1, 0]) {
      await answerExercise(false);
      await p.getByText("Vidas restantes: " + lives + ".", { exact: false }).waitFor();
    }
    await p.getByText("Pausa de práctica.", { exact: false }).waitFor();
    assert.equal(await p.getByRole("button", { name: "Comprobar respuesta" }).isDisabled(), true);
    const readLives = () => p.evaluate(()=>JSON.parse(localStorage["progresoAula/test"]));
    const exhausted = await readLives();
    assert.equal(exhausted.vidas,0);
    await p.evaluate(start=>{
      window.originalClock=Date.now;
      Date.now=()=>start + 12*3600000 - 1;
      document.dispatchEvent(new Event("visibilitychange"));
    },exhausted.pausaDesde);
    assert.equal(await p.innerText(".aula-lives strong"),"0 / 3");
    await p.evaluate(()=>{
      const end = Date.now()+1;
      Date.now=()=>end;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await p.waitForFunction(()=>JSON.parse(localStorage["progresoAula/test"]).vidas===3);
    assert.equal(await p.innerText("#aulaPause"),"");
    assert.equal(await p.innerText(".aula-lives strong"),"3 / 3");
    assert.equal((await readLives()).saldo,exhausted.saldo);
    assert.ok(await p.isEnabled("#aulaAnswer button[type=submit]"));
    await answerExercise(false);
    await p.getByText("Vidas restantes: 2.", {exact:false}).waitFor();
    for(const [vidas,delay] of [[2,13],[1,12],[0,13],[1,null]]) {
      await p.evaluate(([vidas,delay])=>{
        const key="progresoAula/test";
        localStorage[key]=JSON.stringify({...JSON.parse(localStorage[key]),vidas,
          pausaDesde:delay?(window.originalClock||Date.now)()-delay*3600000:null});
      },[vidas,delay]);
      await p.reload();
      await p.waitForFunction(()=>JSON.parse(localStorage["progresoAula/test"]).vidas===3);
      assert.equal((await readLives()).pausaDesde,null);
      assert.equal(await p.innerText(".aula-lives strong"),"3 / 3");
    }
    await p.setViewportSize({ width: 1280, height: 800 });
    for (const path of ["/", "/admin"]) {
      await p.evaluate((tipo)=>localStorage["distintivos/normal"]=JSON.stringify({tipo}),path==="/"?"creador":"administrador");
      await p.goto("https://localhost" + path + "?guest");
      await p.getByRole("button", { name: "Iniciar sesión" }).waitFor();
      assert.equal(await p.locator(".visual-edit-toggle").count(), 0);
      await p.evaluate(() =>
        window.changeUser({ uid: "anon", isAnonymous: true }),
      );
      assert.equal(await p.innerText(".nav-login"), "Iniciar sesión con Google");
      await p.evaluate(() =>
        window.changeUser({
          uid: "normal",
          email: "visitor@example.org",
          emailVerified: true,
          providerData: [{ providerId: "google.com" }],
          getIdToken: async () => true,
        }),
      );
      assert.equal(await p.innerText(".nav-login"), "Cerrar sesión");
      assert.equal(await p.locator("#siteNav .cv-admin-badge").count(),0);
      await p.click(".cv-avatar-link");
      assert.equal(await p.textContent(".cv-identity .cv-admin-badge"),path==="/"?"Creador":"Administrador");
      await p.click(".cv-dismiss");
      assert.equal(await p.locator(".visual-edit-toggle").count(), 0);
      assert.equal(
        await p.locator(".edit-page,[data-admin-link],.gjs-shell").count(),
        0,
      );
      if (path === "/admin")
        assert.equal(await p.locator("#adminPanel").isVisible(), false);
      for (const email of ["first@example.org", "second@example.org"]) {
        await p.evaluate(
          (email) =>
            window.changeUser({
              uid: email,
              email,
              emailVerified: true,
              providerData: [{ providerId: "google.com" }],
              getIdToken: async () => { throw new Error("Sin red"); },
            }),
          email,
        );
        if (path === "/admin") {
          await p.waitForSelector("#adminPanel");
          assert.equal(await p.locator('#adminPanel a[href="/edicion"]').count(), 0);
          assert.equal(await p.locator('#siteNav a[href="/edicion"]').count(), 1);
        } else {
          await p.locator('[data-admin-link]').first().waitFor({state:"attached"});
          assert.equal(await p.locator(".edit-page").count(),0);
        }
        await p.evaluate(() => window.logout());
        assert.equal(
          await p
            .locator(
              ".edit-page,[data-admin-link],.gjs-shell,.visual-edit-toggle",
            )
            .count(),
          0,
        );
        if (path === "/admin")
          assert.equal(await p.locator("#adminPanel").isVisible(), false);
      }
      await p.evaluate(async () => {
        let finish;
        window.pendingProfileRead = new Promise((resolve) => (finish = resolve));
        const stale = window.changeUser({
          uid: "test",
          providerData: [{ providerId: "google.com" }],
        });
        await window.logout();
        finish();
        window.pendingProfileRead = null;
        await stale;
      });
      assert.equal(await p.innerText(".nav-login"), "Iniciar sesión con Google");
      assert.equal(await p.locator(".visual-edit-toggle").count(), 0);
    }
    await p.goto("https://localhost/?editar=1&guest");
    await p.waitForSelector(".nav-login:enabled");
    assert.equal(
      await p.locator(".gjs-shell, .visual-edit-toggle, .edit-page").count(),
      0,
    );
    await p.goto("https://localhost/?editar=1");
    await p.locator("[data-admin-link]").first().waitFor({state:"attached"});
    assert.equal(await p.locator(".edit-page,.gjs-shell").count(),0);
    await p.goto("https://localhost/compromiso");
    await p.fill("#commitments [name=texto]", "Borrador privado");
    await p.evaluate(() => window.logout());
    assert.equal(await p.inputValue("#commitments [name=texto]"), "");
    await p.reload();
    await p.goto("https://localhost/edicion?guest");
    await p.locator("[data-panel-denied]").waitFor();
    assert.equal(await p.isVisible("#pageForm"),false);
    await p.goto("https://localhost/edicion");
    await p.locator("#pageTitle").pressSequentially("Mi página");
    assert.equal(await p.textContent("#pageSlug"), "/pagina?slug=mi-pagina");
    const png = await p.locator(".brand img").first().screenshot();
    await p
      .locator(".cv-upload input")
      .first()
      .setInputFiles({ name: "test.png", mimeType: "image/png", buffer: png });
    await p.waitForFunction(() =>
      document.querySelector("#pageImage").value.includes("media.svg#cv-"),
    );
    await p.fill("#alt","Portada escolar");
    await p.fill("#video","https://youtu.be/abcdefghijk");
    await p.click("#savePage");
    await p.click("#publish");
    await p.locator("#pageStatus a").waitFor();
    for(const key of ["categoria-mi-pagina","valores"]){
      await p.selectOption("#destination",key);
      await p.fill("#pageTitle","Lectura de prueba");
      await p.fill("#copy","Material adicional");
      await p.click("#savePage");
      await p.click("#publish");
      await p.locator("#pageStatus a").waitFor();
    }
    await p.goto("https://localhost/valores?guest");
    await p.getByText("Material adicional").waitFor();
    await p.goto("https://localhost/pagina?slug=mi-pagina");
    await p.getByText("Material adicional").waitFor();
    await p.locator('main iframe[src*="abcdefghijk"]').waitFor({state:"attached"});
    assert.equal(await p.textContent("main h1"), "Mi página");
    await p.locator('#siteNav a[href="/pagina?slug=mi-pagina"][aria-current="page"]').waitFor({state:"attached"});
    await p.waitForFunction(() =>
      document
        .querySelector("main img")
        ?.currentSrc.startsWith("data:image/webp"),
    );
    await p.goto("https://localhost/pagina?slug=no-existe");
    await p.getByRole("heading",{name:"Categoría no disponible"}).waitFor();
    await p.locator('main a[href="/#temas"]').click();
    await p.waitForURL("https://localhost/#temas");
    await p.goto("https://localhost/");
    assert.equal(await p.locator("#chatLaunch,#chatPanel").count(), 0);
    await p.locator(".site-card").getByText("Mi página").waitFor();
    await p.fill(".topic-search input","Mi página");
    assert.equal(await p.locator(".site-card:visible").count(),1);
    await p.evaluate(()=>{localStorage.removeItem("paginas/mi-pagina");sessionStorage.removeItem("cv-publico-v1:categorias")});
    await p.evaluate(() => localStorage["viva/test/temas"] = JSON.stringify({ valores: true }));
    for (const width of [1280, 360]) {
      await p.setViewportSize({ width, height: 800 });
      await p.goto("https://localhost/");
      await p.locator("[data-admin-link]").first().waitFor({state:"attached"});
      assert.ok((await p.locator("main section").count()) >= 3);
      await p.click("#hamb");
      await p.waitForSelector("#siteNav.open");
      await p.keyboard.press("Tab");
      assert.equal(await p.locator("#siteNav :focus").count(), 1);
      await p.keyboard.press("Escape");
      assert.equal(await p.locator("#hamb:focus").count(), 1);
      await p.click(".topic-controls button:text-is('Pendientes')");
      assert.equal(await p.locator(".site-card:visible").count(), 12);
      await p.evaluate(() => window.remoteUpdate("viva/test/temas", { valores: true, areas: true }));
      assert.equal(await p.locator(".site-card:visible").count(), 11);
      await p.evaluate(() => window.remoteUpdate("viva/test/temas", { valores: true }));
      await p.fill(".topic-search input", "fenomeno");
      assert.equal(await p.locator(".site-card:visible").count(), 1);
      await p.fill(".topic-search input", "xyzxyz");
      await p.click(".topic-results button");
      assert.equal(await p.locator(".site-card:visible").count(), 14);
      await p.click(".topic-controls button:text-is('Cultura')");
      assert.equal(await p.locator(".site-card:visible").count(), 2);
      await p.click(".topic-controls button:text-is('Todos')");
      await p.evaluate(() => window.logout());
      assert.equal(await p.locator(".topic-done").count(), 0);
      assert.equal(await p.locator(".visual-edit-toggle").count(), 0);
      assert.equal(await p.innerText(".nav-login"), "Iniciar sesión con Google");
      assert.equal(await p.locator(".site-card:visible").count(), 14);
      assert.ok((await p.locator("main .icon-card use").count()) > 0);
      console.log(width, "OK");
    }
    await p.evaluate(() => {
      localStorage["registroEscolar/test"] = JSON.stringify({rol:"estudiante",estado:"activo",curso:"Octavo"});
      localStorage["distintivos/test"] = JSON.stringify({tipo:"creador"});
      localStorage["autoresAportes/test"] = JSON.stringify({nombre:"Autor invitado",email:"first@example.org",estado:"aprobado"});
    });
    await p.goto("https://localhost/aportes");
    await p.getByText("+ Agregar aporte").click();
    const signature = p.locator("#nuevoAporte .cv-author-name");
    assert.equal(await signature.locator("strong").innerText(),"Autor invitado");
    const badgeBox = await signature.getByRole("img",{name:"Creador"}).boundingBox();
    const nameBox = await signature.locator("strong").boundingBox();
    assert.ok(badgeBox.x >= nameBox.x + nameBox.width && Math.abs(badgeBox.y-nameBox.y)<8);
    await p.evaluate(() => {
      localStorage.removeItem("autoresAportes/test");
      localStorage.removeItem("distintivos/test");
    });
    await p.evaluate(() => {
      localStorage["perfiles/test"] = JSON.stringify({ rol: "docente" });
      localStorage["registroEscolar/test"] = JSON.stringify({
        rol: "docente", estado: "aprobado", nombre: "María Andrade", funcion: "Biología",
      });
    });
    await p.goto("https://localhost/aportes");
    assert.equal(await p.locator("#revision").count(),0);
    await p.getByText("+ Agregar aporte").click();
    await p.getByLabel("Título del aporte").fill("Guía de biodiversidad");
    await p.getByLabel("Descripción o material escrito").fill("Observa las especies de tu comunidad.");
    await p.locator('input[name="imagen"]').setInputFiles({
      name: "especies.png", mimeType: "image/png", buffer: png,
    });
    await p.getByLabel("Descripción de la imagen").fill("Imagen del material");
    await p.getByLabel("Enlace de YouTube").fill("https://example.org/biologia.mp4");
    await p.getByLabel("Enlace HTTPS a un documento u otro recurso").fill("https://example.org/guia.pdf");
    await p.getByRole("button", { name: "Enviar a revisión" }).click();
    await p.getByText("Pega el enlace de un video de YouTube.").waitFor();
    await p.getByLabel("Enlace de YouTube").fill("https://youtu.be/EiKEpstqGuw?si=example");
    await p.getByRole("button", { name: "Enviar a revisión" }).click();
    await p.getByText("Aporte enviado a revisión.").waitFor();
    await p.getByText("Tus aportes y su estado",{exact:true}).click();
    const ownContribution = p.locator(".cv-author-history li").filter({hasText:"Guía de biodiversidad"});
    await ownContribution.getByText("En revisión",{exact:true}).waitFor();

    assert.equal(await p.locator(".cv-aporte-grid article").count(), 0);
    assert.equal(await p.locator("#revision").count(), 0);
    await p.goto("https://localhost/admin#revision");
    await p.getByRole("button", { name: "Publicar aporte" }).click();
    await p.getByText("Aporte publicado.").waitFor();
    await p.goto("https://localhost/aportes?guest");
    const publication = p.locator(".cv-aporte-grid article");
    await publication.getByText("Guía de biodiversidad").waitFor();
    assert.equal(await publication.locator(".cv-aporte-author strong").innerText(), "María Andrade");
    assert.equal(await publication.locator(".cv-aporte-author div span").innerText(), "Biología");
    assert.equal(await publication.locator(".cv-admin-badge").count(),0);
    assert.ok((await publication.locator(".cv-subject use").getAttribute("href")).endsWith("#leaf"));
    assert.equal(await publication.locator(".cv-avatar img").getAttribute("src"), "https://lh3.googleusercontent.com/mock-photo");
    assert.match(await publication.getByAltText("Imagen del material").getAttribute("src"), /^data:image\/webp;base64,/);
    assert.equal(await publication.locator("iframe").getAttribute("src"), "https://www.youtube-nocookie.com/embed/EiKEpstqGuw");
    assert.equal(await publication.getByRole("link", { name: "Abrir recurso en example.org" }).getAttribute("href"), "https://example.org/guia.pdf");
    assert.equal(await p.getByRole("button", { name: "Enviar a revisión" }).count(), 0);
    await p.evaluate(()=>{
      for(const distintivo of ["administrador","creador"]) {
        localStorage["aportesEducativos/"+distintivo] = JSON.stringify({
          nombre: "Autor de prueba",estado:"aprobado",titulo:"Material",distintivo,
          funcion: distintivo==="creador"?"":"Docente de Informática",
        });
      }
    });
    await p.reload();
    await p.locator(".cv-aporte-author [data-distintivo=administrador]").waitFor();
    for (const badge of await publication.locator(".cv-admin-badge").all()) {
      const circle = await badge.boundingBox();
      const icon = await badge.locator("svg").boundingBox();
      for (const [axis,size] of [["x","width"],["y","height"]]) {
        assert.ok(Math.abs(circle[axis]+circle[size]/2-icon[axis]-icon[size]/2)<0.1);
      }
    }
    const adminPost = publication.filter({hasText:"Administrador"});
    assert.ok((await adminPost.locator(".cv-subject use").getAttribute("href")).endsWith("#computing"));
    const creatorPost = publication.filter({hasText:"Creador"});
    assert.equal(await creatorPost.locator(".cv-aporte-author strong").innerText(),"Autor de prueba");
    assert.equal(await creatorPost.locator(".cv-subject").count(),0);
    await p.evaluate(()=>{
      for(const key of ["administrador","creador"]) localStorage.removeItem("aportesEducativos/"+key);
    });
    const gardenDaylight = new Date();
    gardenDaylight.setUTCHours(17,0,0,0);
    await p.clock.setFixedTime(gardenDaylight);
    await p.setViewportSize({width:360,height:800});
    await p.goto("https://localhost/aula");
    await p.locator(".aula-summary").waitFor();
    await p.evaluate(()=>{localStorage["progresoAula/test"]=JSON.stringify({saldo:30,resueltos:[],rango:0,titulo:0,ejercicio:"",respuesta:""})});
    await p.reload();
    await p.click('[data-view="jardin"]');
    await recorded("abrir_jardin");
    assert.equal(await p.evaluate(()=>localStorage.getItem("viva/test/jardin")),null);
    assert.equal(await p.locator('.aula-summary strong').first().innerText(),"30");
    await p.locator('.finca button').click();
    await p.click('[data-go=".garden-market"]');
    await p.click('[data-buy="azada"]');
    await p.waitForSelector('[data-tool="surco"]:visible');
    assert.equal(await p.locator(".garden-links button").count(),5);
    await p.click('[data-tool="surco"]');
    await p.click('[data-cell="0"]');
    await p.click('[data-bag]');
    await p.click('[data-tool="brote"]');
    await p.click('[data-cell="0"]');
    await p.click('[data-tool="agua"]');
    await p.click('[data-cell="0"]');
    await p.click('[data-cell="0"]');
    await p.locator('[data-cell="0"][aria-label*="flor"]').waitFor();
    await p.click('[data-go=".garden-market"]');
    await recorded("abrir_tienda");
    assert.equal((await metrics()).filter(([name])=>name==="abrir_tienda").length,1);
    await p.click('[data-buy="manzano"]');
    await p.waitForSelector('[data-tool="surco"]:visible');
    await p.click('[data-tool="surco"]');await p.click('[data-cell="1"]');
    await p.click('[data-go=".pack"]');
    await p.click('[data-shelf="compras"]');await p.click('[data-tool="manzano"]');await p.click('[data-cell="1"]');
    assert.equal(await p.locator('.aula-summary strong').first().innerText(),'0');
    assert.equal(await p.locator('[data-view="dia"],[data-view="historia"]').count(),0);
    await p.click('[data-tool="cosecha"]');
    await p.click('[data-cell="0"]');
    await p.click('[data-cell="1"]');
    await p.locator('.butterfly').waitFor();
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage["viva/test/jardin"]).cesta),2);
    await p.reload();
    await p.click('[data-view="jardin"]');
    await p.locator('.butterfly').waitFor();
    await p.evaluate(() => {
      const butterfly = document.querySelector(".butterfly i");
      window.flight = butterfly.getAnimations()[0];
      window.wing = butterfly.getAnimations({subtree:true}).find(a=>a.animationName==="alas");
      window.flightStart = window.flight.currentTime;
    });
    await p.click("[data-sell]");
    await p.getByText("🪙 4 fichas").waitFor();
    assert.equal(await p.locator("[data-cell]").count(),12);
    await p.click('[data-go=".pack"]');
    await p.click('[data-shelf="compras"]');await p.click('[data-tool="manzano"]');await p.click('[data-cell="1"]');
    await p.click('[data-tool="cosecha"]');await p.click('[data-cell="1"]');
    await p.click("[data-sell]");
    await p.click("[data-expand]");
    await p.waitForFunction(()=>document.querySelectorAll("[data-cell]").length===16);
    assert.equal(await p.locator('.aula-summary strong').first().innerText(),'0');
    assert.ok(await p.evaluate(() => {
      const animations = document.querySelector(".butterfly i").getAnimations({subtree:true});
      return animations.includes(window.flight) && animations.includes(window.wing)
        && window.flight.currentTime > window.flightStart;
    }));
    await p.click("[data-screen]");
    await p.locator('[data-screen][aria-pressed=true]').waitFor();
    await p.click("[data-screen]");
    await p.evaluate(()=>localStorage["viva/test/jardin"]=JSON.stringify({cesta:60,vendidas:60,ampliacion:5,0:"fuente"}));
    await p.reload();
    await p.click('[data-view="jardin"]');
    await p.click("[data-expand]");
    await p.locator('[data-cell="35"]').waitFor();
    await p.click('[data-batch="till"]');
    await p.click('[data-bag]');
    await p.click('[data-tool="lavanda1"]');
    await p.click('[data-batch="plant"]');
    await p.click('[data-cell="0"]');
    const adelantarReloj = ms => p.evaluate(ms => {
      const now = Date.now;
      Date.now = () => now() + ms;
    },ms);
    assert.ok(await p.isDisabled("[data-rain]"));
    await p.click('[data-cell="0"]');
    assert.equal((await p.evaluate(()=>JSON.parse(localStorage["viva/test/jardin"])))[1],"lavanda2");
    await adelantarReloj(15000);
    await p.click("[data-rain]");
    assert.equal(await p.locator('[data-cell][aria-label*="Lavanda"]').count(),35);
    await p.click('[data-batch="pick"]');
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"]).cesta===95);
    assert.equal(await p.locator('[data-cell="0"] .chorro').count(),1);
    await p.evaluate(()=>localStorage["viva/test/jardin"]=JSON.stringify({0:"flor",1:"flor",cesta:120,vendidas:120,ampliacion:9}));
    await p.reload();
    await p.click('[data-view="jardin"]');
    await p.locator('[data-cell="47"]').waitFor();
    await p.click('[data-go=".seed-book"]');
    assert.ok(await p.locator(".valley").isVisible());
    await p.locator('dialog[open] .seed-book').waitFor();
    await p.keyboard.press("Escape");
    await p.click('[data-go=".delivery"]');
    await p.click('[data-deliver]');
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"]).pedidos===1);
    await p.click("[data-close]");
    await p.click('[data-go=".garden-market"]');
    await p.selectOption(".garden-market select","frutas");
    assert.equal(await p.locator("[data-buy]:visible").count(),6);
    const { climaJardin } = await import("../public/js/jardin-clima.mjs");
    const noon = gardenDaylight.getTime();
    const morningRain = climaJardin(noon - 8 * 3600000).next;
    const shower = climaJardin(noon).next;
    const followUpShower = climaJardin(noon + 86400000).next;
    const followUpRain = climaJardin(noon + 86400000 - 8 * 3600000).next;
    await p.clock.setFixedTime(new Date(morningRain.start - 60000));
    await p.evaluate(()=>localStorage["viva/test/jardin"]=JSON.stringify({0:"brote",cesta:12,vendidas:12,climaEn:Date.now()-86400000}));
    await p.reload();
    await p.click('[data-view="jardin"]');
    const readGarden = () => p.evaluate(()=>JSON.parse(localStorage["viva/test/jardin"]));
    assert.equal(await p.locator("[data-day]").count(),0);
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"]).dia===1);
    assert.equal((await readGarden())[0],"brote");
    await p.locator(".garden-links + .garden-weather[data-sky='3']").waitFor();
    await p.clock.setFixedTime(new Date(morningRain.start + 1000));
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"])[0]==="regado");
    const recordedRain = (await readGarden()).lluviaEn;
    const checkRain = name => p.waitForFunction(name=>{
      const playing=window.Howler._howls.filter(h=>h.playing());
      return name ? playing.length===1 && playing[0]._src.endsWith(name+".mp3") && playing[0].loop() : !playing.length;
    },name);
    await checkRain("suave");
    await p.evaluate(()=>document.documentElement.classList.add("sin-jardin"));
    await checkRain(null);
    await p.evaluate(()=>document.documentElement.classList.remove("sin-jardin"));
    await checkRain("suave");
    await p.click('[data-view="materias"]');
    await checkRain(null);
    await p.click('[data-view="jardin"]');
    await checkRain("suave");
    assert.equal((await readGarden()).dia,1);
    await p.reload();
    await p.click('[data-view="jardin"]');
    await p.locator(".garden-weather[data-sky='1']").waitFor();
    await checkRain("suave");
    assert.equal((await readGarden()).lluviaEn,recordedRain);
    assert.equal((await readGarden())[0],"regado");
    await p.clock.setFixedTime(new Date(shower.start + 1000));
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"])[0]==="barro");
    await p.locator(".garden-weather[data-sky='2']").waitFor();
    await checkRain("fuerte");
    await p.evaluate(()=>{window.aguacero = Howler._howls.find(h=>h.playing())});
    await p.click('[data-tool="surco"]');
    await p.click('[data-cell="0"]');
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"])[0]==="surco");
    assert.equal((await readGarden()).dia,1);
    assert.ok(await p.locator(".garden-weather [data-weather-risk]").isHidden());
    assert.ok(await p.evaluate(()=>window.aguacero.playing()));
    await p.click('[data-go=".garden-market"]');
    await p.click('[data-shop-tab="upgrades"]');
    await p.click("[data-cover]");
    assert.ok((await readGarden()).cubierta);
    await p.getByText("🪙 0 fichas").waitFor();
    await p.clock.setFixedTime(new Date(shower.end + 1000));
    await p.locator(".garden-weather[data-sky='3']").waitFor();
    await p.waitForFunction(()=>!Howler._howls.some(h=>h.playing() && h._src.includes("/lluvia/")));
    await p.clock.setFixedTime(new Date(shower.end + 6 * 60000));
    await p.locator(".garden-weather[data-sky='0']").waitFor();
    await p.reload();
    await p.click('[data-view="jardin"]');
    await p.click('[data-bag]');
    await p.click('[data-tool="brote"]');
    await p.click('[data-cell="0"]');
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"])[0]==="brote");
    await p.clock.setFixedTime(new Date(followUpRain.start + 1000));
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"])[0]==="regado");
    await p.clock.setFixedTime(new Date(followUpShower.start + 1000));
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"])[0]==="flor");
    await p.clock.setFixedTime(new Date(noon + 86400000));
    // El modo multiuso no requiere cambiar de herramienta entre acciones.
    await p.evaluate(()=>localStorage["viva/test/jardin"]=JSON.stringify({cesta:60,pedidos:5,vendidas:60,0:"fuente"}));
    await p.reload();
    await p.click('[data-view="jardin"]');
    for (let step=0;step<5;step++) await p.click('[data-cell="1"]');
    assert.equal((await readGarden()).cesta,61);
    await p.click('[data-go=".workshop"]');
    await p.click('[data-track="ramo"]');
    for (const id of [6,7,8]) for(let n=0;n<4;n++) await p.click('[data-cell="'+id+'"]');
    assert.equal(await p.locator(".ingredient").count(),3);
    assert.ok(await p.isDisabled('[data-batch="pick"]'));
    await p.click('[data-cell="7"]');
    assert.equal((await readGarden())[7],"flor");
    await p.click('[data-go=".workshop"]');
    await p.click('[data-craft="ramo"]');
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"]).taller?.ramo===1);
    assert.equal((await readGarden()).vendidas,63);
    await p.click("[data-close]");
    await p.click('[data-go=".garden-market"]');
    await p.click('[data-shop-tab="upgrades"]');
    await p.click('[data-upgrade="compost"]');
    await p.click('[data-upgrade="bomba"]');
    await p.click("[data-close]");
    for(const [i,name] of ["uva","zanahoria","sandia"].entries()){
      await p.click('[data-tool="surco"]');
      await p.click('[data-cell="'+(i+2)+'"]');
    await p.click('[data-bag]');
      await p.click('[data-tool="'+name+'1"]');
      await p.click('[data-cell="'+(i+2)+'"]');
      await p.waitForFunction(({i,name})=>JSON.parse(localStorage["viva/test/jardin"])[i+2]===name+"2",{i,name});
    }
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"]).climaEn);
    await adelantarReloj(86400000);
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"])[2]==="uva");
    await p.reload();
    await p.click('[data-view="jardin"]');
    await p.locator('[data-cell="0"] .chorro').waitFor();
    assert.equal((await readGarden()).taller.ramo,1);
    await p.evaluate(()=>localStorage["viva/test/jardin"]=JSON.stringify({0:"brote",1:"fuente"}));
    await p.reload();
    await p.click('[data-view="jardin"]');
    const installedFountain = await p.waitForSelector('[data-cell="1"] .chorro');
    await adelantarReloj(61000);
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"])[0]==="regado");
    assert.equal((await readGarden())[1],"fuente");
    assert.ok(await installedFountain.evaluate(node=>node.isConnected));
    await adelantarReloj(61000);
    await p.waitForFunction(()=>JSON.parse(localStorage["viva/test/jardin"])[0]==="flor");
    await p.evaluate(()=>{
      const d=Math.floor((Date.now()-18000000)/86400000);
      localStorage["rankingViva/vecino"]=JSON.stringify({nombre:"Andrea Méndez",foto:"https://lh3.googleusercontent.com/mock-photo",semana:d-(d+3)%7,semanal:55,total:380,racha:8,vigencia:d,titulo:3,insignias:127});
    });
    for(const view of ['retos','ranking'])await p.click('[data-view="'+view+'"]');
    await p.click(".rank-face img");
    await p.waitForSelector(".rank-card[open]");
    await p.waitForSelector(".rank-card .rank-cover[style]");
    const bounds=await p.locator(".rank-card").boundingBox();
    assert.ok(bounds.x>=16 && bounds.y>=24);
    assert.ok((await p.innerText(".rank-card")).includes("Andrea Méndez"));
    assert.ok(!(await p.innerText(".rank-card")).includes("@"));
    assert.equal(await p.locator(".rank-collection li").count(),7);
    assert.ok((await p.innerText(".rank-stats")).includes("8"));
    await p.click('[data-vote="1"]');
    await p.waitForSelector('[data-vote="1"][aria-pressed=true]');
    await p.click('[data-vote="-1"]');
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage["rankingViva/vecino/social/total"])),{likes:0,dislikes:1});
    await p.keyboard.press("Escape");
    await p.click(".rank-tabs button:last-child");
    await p.click(".rank-face");
    await p.waitForSelector('[data-vote="-1"][aria-pressed=true]');
    assert.ok(await p.isDisabled('[data-vote="-1"]'));
    await p.click('[data-vote="1"]');
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage["rankingViva/vecino/social/total"])),{likes:1,dislikes:0});
    await p.click('.rank-cover button');
    await p.click('#hamb');await p.click('.cv-config');
    assert.equal(await p.locator(".preferencias select").count(), 0);
    await p.getByLabel("Modo oscuro").check();await p.getByText("Listo",{exact:true}).click();
    await p.click(".cv-avatar-link");await p.locator(".racha").waitFor();
    assert.equal(await p.locator("html.noche").count(),1);
    assert.equal(await p.evaluate(()=>localStorage["viva/test/preferencias/noche"]),"true");
    await p.evaluate(()=>window.remoteUpdate("viva/test/preferencias/noche",false));
    assert.equal(await p.locator("html.noche").count(),0);
    await p.goto("https://localhost/admin");
    await p.waitForSelector("#adminPanel");
    assert.equal(await p.locator("#registryFilters select,#adminPanel summary").count(),0);
    await p.click("#openInbox");
    await p.getByText("Todavía no hay sugerencias.").waitFor();
    await p.click("#openReview");
    assert.equal(await p.isVisible("#sugerenciasAdmin"),false);
    await p.click("#openChannels");
    await p.locator("#social-admin [name=nombre]").waitFor();
    assert.equal(await p.locator("#social-admin .network-form input").count(),2);
    assert.equal(await p.locator("#social-admin textarea, #social-admin [type=file]").count(),0);
    await p.fill("#social-admin [name=correo]","first@example.org");
    await p.getByLabel("Nombre a mostrar").fill("Equipo Cultura Viva");
    await p.locator('.channel-preview img[src="/assets/redes/correo.svg"]').waitFor();
    await p.getByRole("button",{name:"YouTube",exact:true}).click();
    await p.fill("#social-admin [name=youtube]","https://www.youtube.com/@ejemplo");
    await p.getByLabel("Nombre a mostrar").fill("Canal escolar");
    await p.getByRole("button",{name:"Facebook",exact:true}).click();
    await p.fill("#social-admin [name=facebook]","https://www.facebook.com/cultura");
    await p.getByLabel("Nombre a mostrar").fill("Comunidad escolar");
    await p.getByRole("button",{name:"Guardar cambios"}).click();
    await p.getByText("Canales actualizados en Contacto.").waitFor();
    const official = await p.evaluate(()=>JSON.parse(localStorage["canales/oficiales"]));
    assert.deepEqual(official.facebook,{url:"https://www.facebook.com/cultura",nombre:"Comunidad escolar"});
    await p.keyboard.press("Escape");
    assert.equal(await p.isVisible("#social-admin"),false);
    await p.goto("https://localhost/contacto");
    await p.locator('#channels a[href*="@ejemplo"]').getByText("Canal escolar").waitFor();
    await p.locator('#channels a[href*="/cultura"] img[src="/assets/redes/facebook.svg"]').waitFor();
    await p.locator('#channels a[href^="mailto:"] img[src="/assets/redes/correo.svg"]').waitFor();
    await p.goto("https://localhost/buzon");
    await p.selectOption("#buzon select","Error");
    await p.fill("#buzon textarea","No carga el material");
    await p.click("#buzon button");
    await p.getByText(/Gracias por tu sugerencia/).waitFor();
    await p.reload();
    await p.waitForFunction(()=>document.querySelector("#buzon textarea")?.value==="No carga el material");
    assert.equal(await p.inputValue("#buzon select"),"Error");
    await p.goto('https://localhost/bienestar');
    assert.equal(await p.locator('iframe[src*="mT8qVzEhiEA"]').count(),1);
    assert.equal(await p.locator('#vivi').count(),0);
    assert.equal(await p.locator('main a[href="/vivi"], #chat-vivi').count(),0);
    await p.locator('#hamb').click();
    await p.locator('#siteNav a[href="/vivi"] img[src="/assets/vivi.svg"]').waitFor();
    await p.locator('#siteNav a[href^="/estilo"] use[href$="#sparkles"]').waitFor();
    await p.locator('#siteNav a[href="/vivi"]').click();
    await p.waitForURL('https://localhost/vivi');
    await p.locator('#vivi img.avatar-vivi[src="/assets/vivi.svg"]').waitFor();
    assert.equal(await p.locator('.quick-links').count(),0);
    assert.equal(await p.locator('#vivi input[type=checkbox]').count(),0);
    await p.locator('#hamb').click();
    await p.locator('#siteNav a[href="/vivi"]').waitFor();
    await p.locator('#hamb').click();
    const requests = [];
    let release;
    const waitForReply = new Promise(resolve => { release = resolve; });
    await p.route("https://api.groq.com/**", async r=>{
      await waitForReply;
      requests.push(r.request().postDataJSON().messages);
      return r.fulfill({json:{choices:[{message:{content:requests.length===1?"Ganas **5 puntos**.":"Necesitas **15 Puntos Viva**."}}]},headers:{"Access-Control-Allow-Origin":"*"}});
    });
    await p.evaluate(()=>window.remoteUpdate("accesoVivi",{primary:"test"}));
    const speaker=p.locator("#vivi .altavoz");
    assert.equal(await speaker.getAttribute("aria-pressed"),"false");
    assert.ok(await speaker.evaluate(el=>el.nextElementSibling.matches(".limpiar")));
    await p.evaluate(()=>{
      const start=AudioBufferSourceNode.prototype.start;
      localStorage["cv-voz-ritmo"]="0.85";
      window.voiceBuffers=[];
      AudioBufferSourceNode.prototype.start=function(...args){
        window.voiceRate = this.playbackRate.value;
        window.voiceBuffers.push(this.buffer.getChannelData(0).some(x=>Math.abs(x)>.01));
        return start.apply(this,args);
      };
    });
    await p.fill("#vivi textarea", "a".repeat(899));
    assert.equal(await p.innerText("#vivi-restantes"), "Queda 1 carácter");
    await p.fill("#vivi textarea", "");
    assert.ok(await p.isHidden("#vivi-restantes"));
    await speaker.click();
    await p.waitForFunction(()=>window.voiceBuffers[0]);
    const factor = await p.evaluate(()=>({feliz:1.06,triste:.94,curiosa:1.03}[document.querySelector(".rostro").dataset.mood] || 1));
    assert.ok(Math.abs(await p.evaluate(()=>window.voiceRate) - 1.15 * factor) < .001);
    await p.locator("#vivi .sugeridas button").first().click();
    await p.locator(".rostro.thinking[data-mood=curiosa]").waitFor();
    await p.locator('.vivi-typing').waitFor();
    assert.equal(await p.locator('.vivi-typing span').count(),3);
    assert.equal(await p.locator('#vivi label').isVisible(),false);
    release();
    await p.locator('.charla strong').waitFor();
    assert.equal(await p.locator('.vivi-typing').count(),0);
    await p.waitForFunction(()=>window.voiceBuffers[1]);
    await speaker.click();
    assert.equal(await speaker.getAttribute("aria-pressed"),"false");
    assert.equal(await p.locator(".altavoz.speaking").count(),0);
    assert.equal(requests[0].at(-1).content,"¿Cómo gano puntos?");
    for(const width of [360,1280]){
      await p.setViewportSize({width,height:720});
      const mine=await p.locator('.charla .propio').first().boundingBox();
      const vivi=await p.locator('.charla p').first().boundingBox();
      assert.ok(mine.x>vivi.x);
      assert.ok(await p.locator('#vivi textarea').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
    }
    assert.doesNotMatch(await p.locator("main").innerText(),/Google|Firebase|Firestore|OpenRouter|Groq/i);
    await p.locator("#vivi textarea").fill("¿Qué necesito para comprar mi terreno?");
    await p.getByRole("button",{name:"Enviar",exact:true}).click();
    await p.locator(".charla strong").filter({hasText:"15 Puntos Viva"}).last().waitFor();
    assert.equal(requests[1].at(-2).content,"Ganas **5 puntos**.");
    assert.equal(await p.evaluate(()=>window.voiceBuffers.length),2);
    assert.ok(!await p.evaluate(()=>localStorage["consultasVivi/test"]));
    await p.reload();
    await p.locator(".charla strong").filter({hasText:"15 Puntos Viva"}).waitFor();
    await p.getByRole("button",{name:"Borrar conversación"}).click();
    assert.equal(await p.locator(".charla p").count(),0);
    await p.reload();
    await p.locator("#vivi textarea").waitFor();
    assert.equal(await p.locator(".charla .propio").count(),0);
    await speaker.click();
    await p.waitForFunction(()=>localStorage["viva/test/preferencias/altavoz"]==="true");
    await p.reload();
    await p.waitForSelector('#vivi .altavoz[aria-pressed="true"]');
    await speaker.click();
    await p.reload();
    await p.waitForSelector('#vivi .altavoz[aria-pressed="false"]');
    await p.goto("https://localhost/estilo");
    await p.waitForFunction(()=>localStorage["viva/test/temas/estilo"]==="true");
    assert.equal(await p.getByText("Marcar tema como revisado").count(),0);
    assert.equal(await p.locator("main textarea").count(),0);
    await p.goto("https://localhost/compromiso?guest");
    await p.getByText("Inicia sesión para publicar").waitFor();
    assert.equal(await p.locator("#pledgeForm").isVisible(),false);
    await p.goto("https://localhost/valores?guest");
    await p.locator("#siteNav a[href='/vivi']").waitFor({state:"attached"});
    assert.equal(await p.evaluate(()=>window.mockReads["siteConfig/global"]||0),0);
    assert.equal(await p.evaluate(()=>window.mockReads.paginas||0),0);
    await p.reload();
    await p.locator("#siteNav a[href='/vivi']").waitFor({state:"attached"});
    assert.equal(await p.evaluate(()=>Object.keys(window.mockReads).filter(x=>x.startsWith("ediciones/")).length),0);
    // Las preferencias del visitante sobreviven a la recarga.
    await p.setViewportSize({ width: 360, height: 720 });
    const openPrefs = async () => {
      await p.click("#hamb");
      await p.click(".cv-config");
    };
    await openPrefs();
    await p.locator('.preferencias [value="sistema"]').check();
    await p.emulateMedia({ colorScheme: "dark" });
    await p.waitForSelector("html.noche");
    await p.locator("#tab-vista").press("ArrowRight");
    assert.equal(await p.getAttribute("#tab-lectura", "aria-selected"), "true");
    await p.locator('[name=tamano][value=grande]').check();
    await p.locator('[data-key=lectura-amplia]').check();
    await p.click("#tab-sonido");
    await p.locator("#pref-volume").press("End");
    await p.locator("#pref-volume").press("ArrowLeft");
    await p.click("#tab-navegar");
    await p.locator("[data-key=barra-lectura]").check();
    await p.locator("[data-key=subir-inicio]").check();
    await p.click(".pref-bottom [data-close]");
    await p.reload();
    await p.waitForSelector("html.noche.letra-grande.lectura-amplia[data-volumen='95']");
    await p.evaluate(() => window.scrollTo({ top: 1800, behavior: "instant" }));
    await p.waitForSelector(".reading-track");
    await p.click(".back-up");
    await p.waitForFunction(() => scrollY === 0);
    await openPrefs();
    await p.click(".pref-reset");
    await p.keyboard.press("Escape");
    await p.click(".pref-reset");
    await p.click("[data-reset]");
    assert.equal(await p.locator("html.noche,html.letra-grande,html.barra-lectura").count(), 0);
    await p.keyboard.press("Escape");
    await p.waitForSelector("#hamb:focus");
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
