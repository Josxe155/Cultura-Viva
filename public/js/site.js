import { auth, authErrorMessage, db, isAdmin, redirectResult, signInWithGoogle } from "/js/firebase-client.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const nav=document.querySelector("#siteNav");
const hamburger=document.querySelector("#hamb");
const academicLinks=[
 ["🌦 Invierno","/invierno.html"],["🧪 Prevención adolescente","/embarazo.html"],["🎄 Navidad","/navidad.html"],["🚫 Pirotecnia","/pirotecnia.html"],["🏫 Áreas públicas","/areas.html"]
];
academicLinks.forEach(([label,href])=>{if(nav&&!nav.querySelector(`a[href="${href}"]`)){const link=document.createElement("a");link.href=href;link.textContent=label;nav.appendChild(link)}});
if(hamburger&&nav)hamburger.addEventListener("click",()=>{const open=nav.classList.toggle("open");hamburger.setAttribute("aria-expanded",String(open))});
if(nav)nav.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>nav.classList.remove("open")));
document.addEventListener("click",event=>{
  if(!nav?.classList.contains("open")||nav.contains(event.target)||hamburger?.contains(event.target))return;
  nav.classList.remove("open");hamburger?.setAttribute("aria-expanded","false");
});
document.querySelectorAll("[data-year]").forEach(node=>node.textContent=new Date().getFullYear());

const headerActions=document.querySelector(".header-actions");
headerActions?.remove();

function showAuthError(error){
  if(!nav)return;
  let message=nav.querySelector("[data-auth-error]");
  if(!message){message=document.createElement("p");message.dataset.authError="true";message.className="auth-error-menu";message.setAttribute("role","alert");nav.appendChild(message)}
  message.textContent=authErrorMessage(error);
}
redirectResult.catch(showAuthError);
const pageSlug=new URLSearchParams(location.search).get("slug");
const isDynamicPage=location.pathname.endsWith("/pagina.html")&&!!pageSlug;
const pageId=isDynamicPage?`pagina-${pageSlug}`:`estatica-${location.pathname.replace(/[^a-zA-Z0-9-]/g,"-")||"inicio"}`;
let editing=false;
let selectedElement=null;
let pageOverrides={textos:{},imagenes:{},estilos:{}};
let globalOverrides={textos:{},imagenes:{},estilos:{}};
let editorKeys=[];

async function renderAuth(user){
  if(!nav)return;
  nav.querySelectorAll(".nav-auth,.auth-error-menu").forEach(element=>element.remove());
  const account=document.createElement("div");account.className="nav-auth";
  if(user){
    let admin=false;try{admin=await isAdmin(user)}catch(error){console.warn("No se pudo consultar la lista privada de administradores:",error)}
    if(admin){const dashboard=document.createElement("a");dashboard.className="nav-admin";dashboard.href="/admin.html";dashboard.textContent="⚙ Administrar";account.appendChild(dashboard)}
    const logout=document.createElement("button");logout.type="button";logout.className="nav-login";logout.textContent="Cerrar sesión";logout.addEventListener("click",()=>signOut(auth));account.appendChild(logout);
  }else{
    const login=document.createElement("button");login.type="button";login.className="nav-login";login.textContent="Iniciar sesión";
    login.addEventListener("click",async()=>{try{await signInWithGoogle()}catch(error){console.error(error);showAuthError(error)}});account.appendChild(login);
  }
  nav.appendChild(account);
}

async function recordVisit(user){
  const visitRef=doc(db,"visitas",user.uid);
  const snapshot=await getDoc(visitRef);
  const now=serverTimestamp();
  if(snapshot.exists())await setDoc(visitRef,{ultimaVisitaEn:now},{merge:true});
  else await setDoc(visitRef,{primeraVisitaEn:now,ultimaVisitaEn:now});
}

async function addManagedPages(){
  if(!nav)return;
  try{
    const pages=await getDocs(query(collection(db,"paginas"),where("publicada","==",true)));
    pages.forEach(snapshot=>{
      const page=snapshot.data();
      if([...nav.querySelectorAll("[data-managed-slug]")].some(link=>link.dataset.managedSlug===page.slug))return;
      const link=document.createElement("a");link.href=`/pagina.html?slug=${encodeURIComponent(page.slug)}`;link.textContent=page.titulo;link.dataset.managedSlug=page.slug;nav.appendChild(link);
    });
  }catch(error){console.warn("No se pudieron cargar las páginas adicionales:",error)}
}

function appendTextBlock(container,tag,text,className=""){
  const element=document.createElement(tag);element.textContent=text;if(className)element.className=className;container.appendChild(element);return element;
}

async function renderDynamicPage(){
  const main=document.querySelector("main");
  if(!main||!isDynamicPage)return;
  try{
    const snapshot=await getDoc(doc(db,"paginas",pageSlug));
    const admin=await isAdmin(auth.currentUser);
    if(!snapshot.exists()||(!snapshot.data().publicada&&!admin)){
      main.replaceChildren();appendTextBlock(main,"h1","Página no disponible","wrap");return;
    }
    const page=snapshot.data();document.title=`${page.titulo} | Cultura Viva`;
    main.replaceChildren();
    const hero=document.createElement("section");hero.className="page-hero";
    const wrap=document.createElement("div");wrap.className="wrap";
    appendTextBlock(wrap,"p","CULTURA VIVA","eyebrow");appendTextBlock(wrap,"h1",page.titulo);appendTextBlock(wrap,"p",page.descripcion||"");hero.appendChild(wrap);main.appendChild(hero);
    const content=document.createElement("section");content.className="section wrap dynamic-content";
    if(page.imagenUrl){const image=document.createElement("img");image.src=page.imagenUrl;image.alt=page.titulo;image.className="dynamic-image";content.appendChild(image)}
    (Array.isArray(page.bloques)?page.bloques:[]).forEach(block=>{
      if(block.tipo==="titulo")appendTextBlock(content,"h2",block.texto||"");
      else if(block.tipo==="imagen"&&safeImageUrl(block.url)){const image=document.createElement("img");image.src=block.url;image.alt=block.alt||"";image.className="dynamic-image";content.appendChild(image)}
      else appendTextBlock(content,"p",block.texto||"");
    });
    main.appendChild(content);
  }catch(error){console.error("No se pudo cargar la página:",error);}
}

function safeImageUrl(value){
  try{const url=new URL(value);return url.protocol==="https:"}catch{return false}
}

function zoneFor(element){
  if(element.closest(".header-actions,.visual-editor,#siteNav .managed-page-link"))return null;
  const root=element.closest("header,footer,main");
  if(!root)return null;
  const zone=root.tagName.toLowerCase()==="main"?"main":root.tagName.toLowerCase();
  const indexes=[];let current=element;
  while(current&&current!==root){
    const parent=current.parentElement;if(!parent)return null;
    indexes.unshift(Array.prototype.indexOf.call(parent.children,current));current=parent;
  }
  return {zone,key:`${zone}:${indexes.join(".")}`};
}

function collectEditableElements(){
  const candidates=document.querySelectorAll("header *,footer *,main *");
  editorKeys=[];
  candidates.forEach(element=>{
    const zone=zoneFor(element);if(!zone)return;
    const hasText=element.children.length===0&&element.textContent.trim()&&!/^(SCRIPT|STYLE|NOSCRIPT|INPUT|TEXTAREA|SELECT|BUTTON)$/.test(element.tagName);
    if(hasText||element.tagName==="IMG"){
      element.dataset.cvEditKey=zone.key;element.dataset.cvEditZone=zone.zone;
      editorKeys.push(element);
    }
  });
}

function overrideFor(element,key){return element.dataset.cvEditZone==="header"||element.dataset.cvEditZone==="footer"?globalOverrides[key]:pageOverrides[key]}
function mergedOverrides(name){return {...globalOverrides[name],...pageOverrides[name]}}

async function loadOverrides(){
  const [globalSnapshot,pageSnapshot]=await Promise.all([
    getDoc(doc(db,"siteConfig","global")),getDoc(doc(db,"ediciones",pageId))
  ]);
  if(globalSnapshot.exists())globalOverrides={...globalOverrides,...globalSnapshot.data()};
  if(pageSnapshot.exists())pageOverrides={...pageOverrides,...pageSnapshot.data()};
  if(pageSnapshot.exists()&&Array.isArray(pageSnapshot.data().bloques)){
    const destination=document.querySelector("main .section.wrap")||document.querySelector("main");
    pageSnapshot.data().bloques.forEach((block,index)=>{
      if(destination.querySelector(`[data-editor-block-index="${index}"]`))return;
      let element;
      if(block.tipo==="imagen"){element=document.createElement("img");element.src=block.url;element.alt=block.texto||"Imagen";element.className="dynamic-image"}
      else{element=document.createElement(block.tag||"p");element.textContent=block.texto||"";element.className=block.clase||""}
      element.dataset.editorBlockIndex=String(index);
      if(destination&&element&&!element.isConnected)destination.appendChild(element);
    });
  }
  collectEditableElements();
  const texts=mergedOverrides("textos"),images=mergedOverrides("imagenes"),styles=mergedOverrides("estilos");
  editorKeys.forEach(element=>{
    const key=element.dataset.cvEditKey;
    if(Object.hasOwn(texts,key))element.textContent=texts[key];
    if(element.tagName==="IMG"&&safeImageUrl(images[key]))element.src=images[key];
    applyStyle(element,styles[key]);
  });
}

function applyStyle(element,style={}){
  if(!style)return;
  if(/^#[0-9a-f]{6}$/i.test(style.color||""))element.style.color=style.color;
  if(/^#[0-9a-f]{6}$/i.test(style.backgroundColor||""))element.style.backgroundColor=style.backgroundColor;
  const size=Number(style.fontSize);if(Number.isFinite(size)&&size>=10&&size<=64)element.style.fontSize=`${size}px`;
}

function buildEditorLegacy(){
  const toggle=document.createElement("button");toggle.type="button";toggle.className="visual-edit-toggle";toggle.textContent="✎";toggle.title="Activar edición visual";toggle.setAttribute("aria-label","Activar edición visual");document.body.appendChild(toggle);
  const panel=document.createElement("aside");panel.className="visual-editor";panel.hidden=true;panel.setAttribute("aria-label","Editor visual de Cultura Viva");
  panel.innerHTML=`<div class="visual-editor-head"><strong>Edición visual</strong><button type="button" class="visual-editor-close" aria-label="Desactivar edición visual">×</button></div><p class="visual-editor-note">Selecciona texto o una imagen de la página para editarla.</p><label>Texto seleccionado<textarea data-editor-text rows="3"></textarea></label><label>URL de imagen<input data-editor-image type="url" placeholder="https://..." inputmode="url"></label><div class="editor-controls"><label>Texto<input data-editor-color type="color" value="#203244"></label><label>Fondo<input data-editor-background type="color" value="#ffffff"></label></div><label>Tamaño de texto<input data-editor-size type="range" min="10" max="64" value="18"></label><div class="editor-actions"><button type="button" class="btn" data-editor-save>Guardar</button><a class="auth-button" href="/admin.html">Gestionar páginas</a></div><p class="status" data-editor-status aria-live="polite"></p>`;
  document.body.appendChild(panel);
  const textInput=panel.querySelector("[data-editor-text]");
  const imageInput=panel.querySelector("[data-editor-image]");
  const colorInput=panel.querySelector("[data-editor-color]");
  const backgroundInput=panel.querySelector("[data-editor-background]");
  const sizeInput=panel.querySelector("[data-editor-size]");
  const setStatus=value=>{panel.querySelector("[data-editor-status]").textContent=value};
  const setEditing=value=>{
    editing=value;panel.hidden=!value;document.body.classList.toggle("visual-editing",value);toggle.classList.toggle("active",value);toggle.title=value?"Desactivar edición visual":"Activar edición visual";toggle.setAttribute("aria-label",toggle.title);
    editorKeys.forEach(element=>{if(element.dataset.cvTextEditable)element.contentEditable=String(value)});
    if(!value)editorKeys.forEach(element=>element.classList.remove("cv-selected"));
  };
  toggle.addEventListener("click",async()=>{
    if(editing){setEditing(false);return}
    try{await loadOverrides();editorKeys.forEach(element=>{if(element.tagName!=="IMG"&&element.children.length===0&&element.textContent.trim()){element.dataset.cvTextEditable="true";element.contentEditable="true"}});setEditing(true)}
    catch(error){console.error(error);setStatus("No se pudo abrir el editor. Revisa las reglas de Firestore.");panel.hidden=false}
  });
  panel.querySelector(".visual-editor-close").addEventListener("click",()=>setEditing(false));
  document.addEventListener("click",event=>{
    if(!editing||panel.contains(event.target)||toggle.contains(event.target))return;
    const image=event.target.closest("img[data-cv-edit-key]");
    const target=image||event.target.closest("[data-cv-edit-key]");
    if(!target)return;
    event.preventDefault();event.stopPropagation();selectedElement=target;
    editorKeys.forEach(element=>element.classList.toggle("cv-selected",element===target));
    textInput.value=target.tagName==="IMG"?"":target.textContent.trim();
    imageInput.value=target.tagName==="IMG"?target.src:"";
    colorInput.value=colorAsHex(getComputedStyle(target).color,"#203244");
    backgroundInput.value=colorAsHex(getComputedStyle(target).backgroundColor,"#ffffff");
    sizeInput.value=String(Math.min(64,Math.max(10,parseInt(getComputedStyle(target).fontSize,10)||18)));
  },true);
  textInput.addEventListener("input",()=>{if(selectedElement&&selectedElement.tagName!=="IMG")selectedElement.textContent=textInput.value});
  imageInput.addEventListener("change",()=>{
    if(!selectedElement||selectedElement.tagName!=="IMG")return;
    if(!safeImageUrl(imageInput.value)){setStatus("Usa una URL http o https válida.");return}
    selectedElement.src=imageInput.value;
  });
  const updateStyle=()=>{
    if(!selectedElement)return;
    selectedElement.style.color=colorInput.value;selectedElement.style.backgroundColor=backgroundInput.value;selectedElement.style.fontSize=`${sizeInput.value}px`;
  };
  [colorInput,backgroundInput,sizeInput].forEach(input=>input.addEventListener("input",updateStyle));
  panel.querySelector("[data-editor-save]").addEventListener("click",async()=>{
    try{
      const texts={...mergedOverrides("textos")},images={...mergedOverrides("imagenes")},styles={...mergedOverrides("estilos")};
      editorKeys.forEach(element=>{
        const key=element.dataset.cvEditKey;
        if(element.dataset.cvTextEditable)texts[key]=element.textContent;
        if(element.tagName==="IMG"&&safeImageUrl(element.src))images[key]=element.src;
        if(element.style.color||element.style.backgroundColor||element.style.fontSize)styles[key]={color:element.style.color?colorAsHex(element.style.color,""):"",backgroundColor:element.style.backgroundColor?colorAsHex(element.style.backgroundColor,""):"",fontSize:parseInt(element.style.fontSize,10)||0};
      });
      const globalData={textos:{},imagenes:{},estilos:{}};const pageData={textos:{},imagenes:{},estilos:{}};
      Object.entries(texts).forEach(([key,value])=>{(key.startsWith("header:")||key.startsWith("footer:")?globalData:pageData).textos[key]=value});
      for(const name of ["imagenes","estilos"]){
        Object.entries(name==="imagenes"?images:styles).forEach(([key,value])=>{(key.startsWith("header:")||key.startsWith("footer:")?globalData:pageData)[name][key]=value});
      }
      await Promise.all([
        setDoc(doc(db,"siteConfig","global"),{...globalData,actualizadoEn:serverTimestamp()},{merge:true}),
        setDoc(doc(db,"ediciones",pageId),{...pageData,actualizadoEn:serverTimestamp()},{merge:true})
      ]);
      globalOverrides=globalData;pageOverrides=pageData;setStatus("Cambios guardados en Firestore.");
    }catch(error){console.error(error);setStatus("No se guardó. Comprueba tu correo administrador y las reglas.")}
  });
}

function buildEditorCompact(){
  const toggle=document.createElement("button");toggle.type="button";toggle.className="visual-edit-toggle";toggle.textContent="✎";toggle.title="Abrir herramientas";toggle.setAttribute("aria-label","Abrir herramientas");document.body.appendChild(toggle);
  const panel=document.createElement("aside");panel.className="visual-editor";panel.hidden=true;panel.setAttribute("aria-label","Herramientas de edición");
  panel.innerHTML=`<div class="visual-editor-head"><strong>Herramientas</strong><button type="button" class="visual-editor-close" aria-label="Cerrar">×</button></div><div class="editor-tabs"><button type="button" class="active" data-tab="insertar">Insertar</button><button type="button" data-tab="diseno">Diseño</button></div><div class="editor-pane" data-pane="insertar"><div class="editor-tools"><button type="button" data-add="title">T Título</button><button type="button" data-add="text">¶ Texto</button><button type="button" data-add="image">▧ Imagen</button><button type="button" data-add="card">▤ Tarjeta</button></div><label>Contenido<textarea data-editor-text rows="3"></textarea></label><label>Imagen HTTPS<input data-editor-image type="url" placeholder="https://..."></label></div><div class="editor-pane" data-pane="diseno" hidden><div class="editor-controls"><label>Texto<input data-editor-color type="color" value="#203244"></label><label>Fondo<input data-editor-background type="color" value="#ffffff"></label></div><label>Tamaño<input data-editor-size type="range" min="10" max="64" value="18"></label></div><div class="editor-actions"><button type="button" class="btn" data-editor-save>Guardar cambios</button><a class="auth-button" href="/admin.html">Administrar páginas</a></div><p class="status" data-editor-status aria-live="polite"></p>`;
  document.body.appendChild(panel);
  const textInput=panel.querySelector("[data-editor-text]"),imageInput=panel.querySelector("[data-editor-image]"),colorInput=panel.querySelector("[data-editor-color]"),backgroundInput=panel.querySelector("[data-editor-background]"),sizeInput=panel.querySelector("[data-editor-size]"),status=panel.querySelector("[data-editor-status]");
  let selected=null;
  const setEditing=value=>{editing=value;panel.hidden=!value;toggle.classList.toggle("active",value);toggle.title=value?"Cerrar herramientas":"Abrir herramientas"};
  toggle.addEventListener("click",()=>setEditing(!editing));panel.querySelector(".visual-editor-close").addEventListener("click",()=>setEditing(false));
  panel.querySelectorAll("[data-tab]").forEach(tab=>tab.addEventListener("click",()=>{panel.querySelectorAll("[data-tab]").forEach(item=>item.classList.toggle("active",item===tab));panel.querySelectorAll("[data-pane]").forEach(pane=>pane.hidden=pane.dataset.pane!==tab.dataset.tab)}));
  panel.querySelectorAll("[data-add]").forEach(button=>button.addEventListener("click",()=>{
    const destination=document.querySelector("main .section.wrap")||document.querySelector("main")||document.body;
    let element;
    if(button.dataset.add==="title"){element=document.createElement("h2");element.textContent=textInput.value.trim()||"Nuevo título"}
    else if(button.dataset.add==="text"){element=document.createElement("p");element.textContent=textInput.value.trim()||"Nuevo texto"}
    else if(button.dataset.add==="image"){if(!safeImageUrl(imageInput.value)){status.textContent="Ingresa una URL HTTPS válida.";return}element=document.createElement("img");element.src=imageInput.value;element.alt=textInput.value.trim()||"Imagen añadida";element.className="dynamic-image"}
    else{element=document.createElement("article");element.className="card editor-new-card";const title=document.createElement("h3");title.textContent=textInput.value.trim()||"Nueva tarjeta";const copy=document.createElement("p");copy.textContent="Añade aquí el contenido educativo.";element.append(title,copy)}
    element.classList.add("editor-new-block","cv-selected");destination.appendChild(element);selected=element;status.textContent="Elemento añadido. Usa Guardar cambios.";
  }));
  textInput.addEventListener("input",()=>{if(selected&&selected.tagName!=="IMG")selected.textContent=textInput.value});
  imageInput.addEventListener("change",()=>{if(selected?.tagName=== "IMG"&&safeImageUrl(imageInput.value))selected.src=imageInput.value});
  document.addEventListener("click",event=>{
    if(!editing||panel.contains(event.target)||toggle.contains(event.target)||event.target.closest("header,footer,.header-actions,.nav-auth"))return;
    const target=event.target.closest("main h1,main h2,main h3,main p,main img,main article");
    if(!target)return;
    selected=target;
    document.querySelectorAll(".cv-selected").forEach(element=>element.classList.remove("cv-selected"));
    target.classList.add("cv-selected");
    textInput.value=target.tagName==="IMG"?"":target.textContent.trim();
    if(target.tagName==="IMG")imageInput.value=target.src;
  },true);
  const updateStyle=()=>{if(!selected)return;selected.style.color=colorInput.value;selected.style.backgroundColor=backgroundInput.value;selected.style.fontSize=`${sizeInput.value}px`};
  [colorInput,backgroundInput,sizeInput].forEach(input=>input.addEventListener("input",updateStyle));
  panel.querySelector("[data-editor-save]").addEventListener("click",async()=>{
    try{
      const textos={...mergedOverrides("textos")},imagenes={...mergedOverrides("imagenes")},estilos={...mergedOverrides("estilos")};
      if(selected?.dataset.cvEditKey){
        const key=selected.dataset.cvEditKey;
        if(selected.tagName!=="IMG")textos[key]=selected.textContent.trim();
        else if(safeImageUrl(selected.src))imagenes[key]=selected.src;
        estilos[key]={color:colorAsHex(selected.style.color,"#203244"),backgroundColor:colorAsHex(selected.style.backgroundColor,"#ffffff"),fontSize:parseInt(selected.style.fontSize,10)||18};
      }
      const bloques=[...document.querySelectorAll(".editor-new-block")].map(element=>({tipo:element.tagName=== "IMG"?"imagen":"bloque",tag:element.tagName.toLowerCase(),texto:element.tagName=== "IMG"?"":element.textContent.trim(),url:element.tagName=== "IMG"?element.src:"",clase:element.className||""}));
      await setDoc(doc(db,"ediciones",pageId),{textos,imagenes,estilos,bloques,actualizadoEn:serverTimestamp()},{merge:true});status.textContent="Cambios guardados.";
    }catch(error){console.error(error);status.textContent="No se pudo guardar."}
  });
}

function buildEditor(){ buildEditorCompact(); }

function colorAsHex(value,fallback){
  const match=value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);if(!match)return /^#[0-9a-f]{6}$/i.test(value)?value:fallback;
  return `#${match.slice(1,4).map(part=>Number(part).toString(16).padStart(2,"0")).join("")}`;
}

onAuthStateChanged(auth,async user=>{
  await renderAuth(user);
  if(user){
    try{await recordVisit(user)}catch(error){console.warn("No se pudo registrar la visita:",error)}
  }
  let admin=false;
  try{admin=await isAdmin(user)}catch(error){console.warn("No se pudo validar la lista privada de administradores:",error)}
  if(admin){
    await renderDynamicPage();await addManagedPages();collectEditableElements();buildEditor();
  }else{
    await renderDynamicPage();await addManagedPages();collectEditableElements();
  }
});

const pledgeForm=document.querySelector("#pledgeForm");
if(pledgeForm){
  const status=document.querySelector("#pledgeStatus");
  pledgeForm.addEventListener("submit",async event=>{
    event.preventDefault();const user=auth.currentUser;
    if(!user){status.textContent="Inicia sesión con Google para guardar tu compromiso.";status.className="status error";return}
    const submit=pledgeForm.querySelector("button[type='submit']");submit.disabled=true;
    try{
      await setDoc(doc(db,"usuarios",user.uid),{nombre:document.querySelector("#pledgeName").value.trim(),compromiso:document.querySelector("#pledgeText").value.trim(),actualizadoEn:serverTimestamp()},{merge:true});
      status.textContent="Tu compromiso quedó guardado.";status.className="status success";
    }catch(error){console.error(error);status.textContent="No se pudo guardar el compromiso.";status.className="status error"}
    finally{submit.disabled=false}
  });
}

const chatPanel=document.querySelector("#chatPanel"),chatLauncher=document.querySelector("#chatLaunch");
if(chatPanel&&chatLauncher){
  chatLauncher.addEventListener("click",()=>chatPanel.classList.toggle("open"));
  document.querySelector("#chatClose")?.addEventListener("click",()=>chatPanel.classList.remove("open"));
  document.addEventListener("click",event=>{
    if(!chatPanel.classList.contains("open")||chatPanel.contains(event.target)||chatLauncher.contains(event.target))return;
    chatPanel.classList.remove("open");
  });
  const form=document.querySelector("#chatForm"),input=document.querySelector("#chatInput"),messages=document.querySelector("#chatMessages");
  form?.addEventListener("submit",event=>{event.preventDefault();const bubble=document.createElement("div");bubble.className="bubble bot";bubble.textContent="El asistente automático no está disponible en el plan gratuito actual. Consulta las secciones educativas del sitio.";messages.appendChild(bubble);input.value=""});
}
