import { auth, authErrorMessage, db, isAdmin, redirectResult, signInWithGoogle } from "/js/firebase-client.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const nav=document.querySelector("#siteNav");
const hamburger=document.querySelector("#hamb");
const academicLinks=[
 ["Invierno","/invierno.html","cloud-rain"],["Prevención adolescente","/embarazo.html","heart-pulse"],["Navidad","/navidad.html","gift"],["Pirotecnia","/pirotecnia.html","fire-off"],["Áreas públicas","/areas.html","school"]
];
const navIcons={"/":"home","/valores.html":"heart-handshake","/uniforme.html":"backpack","/festividades.html":"party","/reciclaje.html":"recycle","/convivencia.html":"users","/recursos.html":"book-open","/invierno.html":"cloud-rain","/embarazo.html":"heart-pulse","/navidad.html":"gift","/pirotecnia.html":"fire-off","/areas.html":"school","/contacto.html":"mail","/admin.html":"settings"};
function makeIcon(name,className="icon-svg"){
  const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");icon.classList.add(className);icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("aria-hidden","true");
  const use=document.createElementNS("http://www.w3.org/2000/svg","use");use.setAttribute("href",`/assets/icons.svg#${name}`);icon.appendChild(use);return icon;
}
function decorateNavigation(){
  nav?.querySelectorAll("a").forEach(link=>{
    if(link.dataset.iconDecorated)return;
    const label=link.textContent.trim();const iconName=navIcons[new URL(link.href,location.href).pathname]||"book-open";
    link.replaceChildren(makeIcon(iconName,"nav-icon"));const text=document.createElement("span");text.textContent=label;link.appendChild(text);link.dataset.iconDecorated="true";
  });
}
academicLinks.forEach(([label,href,icon])=>{if(nav&&!nav.querySelector(`a[href="${href}"]`)){const link=document.createElement("a");link.href=href;link.append(makeIcon(icon,"nav-icon"),document.createTextNode(label));nav.appendChild(link)}});
decorateNavigation();
const pictogramIcons=new Map([["🌳","leaf"],["🌧️","cloud-rain"],["🌦️","cloud-rain"],["⛰","mountain"],["⛰️","mountain"],["🏠","home"],["🏡","home"],["🩺","heart-pulse"],["📚","book-open"],["🤝","heart-handshake"],["🛡","shield"],["🛡️","shield"],["☎","phone"],["☎️","phone"],["🍲","utensils"],["🗑","trash"],["🗑️","trash"],["🎄","gift"],["🎁","gift"],["🚫","fire-off"],["🔥","fire-off"],["👂","ear"],["🐾","paw"],["🏫","school"],["🚧","barrier"],["🧹","broom"],["🌎","globe"],["⚡","zap"],["♟","backpack"],["♡","heart"],["✓","check"],["◇","diamond"],["♧","leaf"],["☼","sparkles"],["⚖","scale"],["♻","recycle"],["♻️","recycle"],["✦","sparkles"]]);
document.querySelectorAll(".icon,.icon-card").forEach(element=>{const symbol=pictogramIcons.get(element.textContent.trim());if(symbol)element.replaceChildren(makeIcon(symbol,"content-icon"))});
document.querySelectorAll(".eyebrow").forEach(element=>{
  const content=element.textContent.trim();const match=[...pictogramIcons].find(([glyph])=>content.startsWith(glyph));
  if(match){const text=document.createElement("span");text.textContent=content.slice(match[0].length).trim();element.replaceChildren(makeIcon(match[1],"eyebrow-icon"),text)}
});
const hamburgerUse=hamburger?.querySelector("use");
function setNavigationOpen(open){nav?.classList.toggle("open",open);hamburger?.setAttribute("aria-expanded",String(open));hamburgerUse?.setAttribute("href",`/assets/icons.svg#${open?"close":"menu"}`)}
if(hamburger&&nav)hamburger.addEventListener("click",()=>setNavigationOpen(!nav.classList.contains("open")));
if(nav)nav.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>nav.classList.remove("open")));
document.addEventListener("click",event=>{
  if(!nav?.classList.contains("open")||nav.contains(event.target)||hamburger?.contains(event.target))return;
  setNavigationOpen(false);
});
document.querySelectorAll("[data-year]").forEach(node=>node.textContent=new Date().getFullYear());

const headerActions=document.querySelector(".header-actions");
headerActions?.remove();

function showAuthError(error){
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
let editorInitialized=false;

async function renderAuth(user){
  if(!nav)return;
  nav.querySelectorAll(".nav-auth,.auth-error-menu").forEach(element=>element.remove());
  const account=document.createElement("div");account.className="nav-auth";
  if(user){
    let admin=false;try{admin=await isAdmin(user)}catch(error){console.warn("No se pudo consultar la lista privada de administradores:",error)}
    if(admin){const dashboard=document.createElement("a");dashboard.className="nav-admin";dashboard.href="/admin.html";dashboard.append(makeIcon("settings","nav-icon"),document.createTextNode("Administrar"));account.appendChild(dashboard)}
    const logout=document.createElement("button");logout.type="button";logout.className="nav-login";logout.append(makeIcon("logout","nav-icon"),document.createTextNode("Cerrar sesión"));logout.addEventListener("click",()=>signOut(auth));account.appendChild(logout);
  }else{
    const login=document.createElement("button");login.type="button";login.className="nav-login";login.append(makeIcon("login","nav-icon"),document.createTextNode("Iniciar sesión"));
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
    decorateNavigation();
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
  if(globalSnapshot.exists()){
    const config=globalSnapshot.data();
    if(safeImageUrl(config.logoUrl))document.querySelectorAll(".brand img").forEach(image=>image.src=config.logoUrl);
    if(safeImageUrl(config.faviconUrl)){let favicon=document.querySelector("link[rel='icon']");if(favicon)favicon.href=config.faviconUrl}
  }
  if(pageSnapshot.exists()&&typeof pageSnapshot.data().gjsHtml==="string"){
    const main=document.querySelector("main");if(main)main.innerHTML=pageSnapshot.data().gjsHtml;
    applyGrapesCss(pageId,pageSnapshot.data().gjsCss||"");
  }
  if(pageSnapshot.exists()&&!pageSnapshot.data().gjsHtml&&Array.isArray(pageSnapshot.data().bloques)){
    const destination=document.querySelector("main .section.wrap")||document.querySelector("main");
    pageSnapshot.data().bloques.forEach((block,index)=>{
      if(destination.querySelector(`[data-editor-block-index="${index}"]`))return;
      let element;
      if(block.tipo==="imagen"){element=document.createElement("img");element.src=block.url;element.alt=block.texto||"Imagen";element.className="dynamic-image"}
      else if(block.tipo==="tarjeta"){
        element=document.createElement("article");element.className="card editor-new-card editor-new-block";
        const title=document.createElement("h3");title.textContent=block.texto||"";
        const copy=document.createElement("p");copy.textContent=block.detalle||"";
        element.append(title,copy);
      }else{element=document.createElement(block.tag||"p");element.textContent=block.texto||"";element.className=block.clase||""}
      applyStyle(element,block.estilo);
      element.classList.add("editor-new-block");
      element.dataset.editorBlockIndex=String(index);
      if(destination&&element&&!element.isConnected)destination.appendChild(element);
    });
  }
  const hiddenKeys=pageSnapshot.exists()&&Array.isArray(pageSnapshot.data().ocultos)?pageSnapshot.data().ocultos:[];
  collectEditableElements();
  editorKeys.forEach(element=>{if(hiddenKeys.includes(element.dataset.cvEditKey))element.remove()});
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
  const toggle=document.createElement("button");toggle.type="button";toggle.className="visual-edit-toggle";toggle.appendChild(makeIcon("pencil","editor-fab-icon"));toggle.title="Abrir herramientas";toggle.setAttribute("aria-label","Abrir herramientas");document.body.appendChild(toggle);
  const panel=document.createElement("aside");panel.className="visual-editor";panel.hidden=true;panel.setAttribute("aria-label","Herramientas de edición");
  panel.innerHTML=`<div class="visual-editor-head"><strong>Herramientas</strong><button type="button" class="visual-editor-close" aria-label="Cerrar"><svg aria-hidden="true"><use href="/assets/icons.svg#close"></use></svg></button></div><div class="editor-tabs"><button type="button" class="active" data-tab="insertar">Insertar</button><button type="button" data-tab="diseno">Diseño</button></div><div class="editor-pane" data-pane="insertar"><div class="editor-tools"><button type="button" data-add="title"><svg aria-hidden="true"><use href="/assets/icons.svg#type"></use></svg><span>Título</span></button><button type="button" data-add="text"><svg aria-hidden="true"><use href="/assets/icons.svg#text-lines"></use></svg><span>Texto</span></button><button type="button" data-add="image"><svg aria-hidden="true"><use href="/assets/icons.svg#image"></use></svg><span>Imagen</span></button><button type="button" data-add="card"><svg aria-hidden="true"><use href="/assets/icons.svg#layout"></use></svg><span>Tarjeta</span></button></div><label>Contenido<textarea data-editor-text rows="3"></textarea></label><label>Imagen HTTPS<input data-editor-image type="url" placeholder="https://..."></label></div><div class="editor-pane" data-pane="diseno" hidden><div class="editor-controls"><label>Texto<input data-editor-color type="color" value="#203244"></label><label>Fondo<input data-editor-background type="color" value="#ffffff"></label></div><label>Tamaño<input data-editor-size type="range" min="10" max="64" value="18"></label></div><div class="editor-actions"><button type="button" class="btn" data-editor-save>Guardar cambios</button><button type="button" class="danger-button" data-editor-delete><svg aria-hidden="true"><use href="/assets/icons.svg#trash"></use></svg><span>Eliminar seleccionado</span></button><a class="auth-button" href="/admin.html">Administrar páginas</a></div><p class="status" data-editor-status aria-live="polite"></p>`;
  document.body.appendChild(panel);
  const textInput=panel.querySelector("[data-editor-text]"),imageInput=panel.querySelector("[data-editor-image]"),colorInput=panel.querySelector("[data-editor-color]"),backgroundInput=panel.querySelector("[data-editor-background]"),sizeInput=panel.querySelector("[data-editor-size]"),status=panel.querySelector("[data-editor-status]");
  let selected=null;
  const setEditing=value=>{editing=value;panel.hidden=!value;toggle.classList.toggle("active",value);toggle.title=value?"Cerrar herramientas":"Abrir herramientas";if(!value){document.querySelectorAll(".cv-selected").forEach(element=>element.classList.remove("cv-selected"));selected=null}};
  toggle.addEventListener("click",async()=>{if(editing){setEditing(false);return}try{await loadOverrides();setEditing(true)}catch(error){console.error(error);status.textContent="No se pudieron cargar los cambios guardados.";setEditing(true)}});panel.querySelector(".visual-editor-close").addEventListener("click",()=>setEditing(false));
  panel.querySelector("[data-editor-delete]").addEventListener("click",()=>{
    if(!selected){status.textContent="Selecciona primero un elemento.";return}
    selected.classList.remove("cv-selected");selected.remove();selected=null;textInput.value="";imageInput.value="";status.textContent="Elemento eliminado. Guarda los cambios para conservarlo.";
  });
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
    if(!editing||panel.contains(event.target)||toggle.contains(event.target)||event.target.closest("button,form,.nav-auth"))return;
    const target=event.target.closest("header .brand img,header .brand strong,footer .brand img,footer .brand strong,main h1,main h2,main h3,main p,main img,main a");
    if(!target)return;
    if(target.closest("a"))event.preventDefault();
    selected=target;
    document.querySelectorAll(".cv-selected").forEach(element=>element.classList.remove("cv-selected"));
    target.classList.add("cv-selected");
    textInput.value=target.tagName==="IMG"?"":target.textContent.trim();
    if(target.tagName==="IMG")imageInput.value=target.src;
    colorInput.value=colorAsHex(getComputedStyle(target).color,"#203244");
    backgroundInput.value=colorAsHex(getComputedStyle(target).backgroundColor,"#ffffff");
    sizeInput.value=String(Math.min(64,Math.max(10,parseInt(getComputedStyle(target).fontSize,10)||18)));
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
      const bloques=[...document.querySelectorAll(".editor-new-block")].map(element=>({
        tipo:element.tagName==="IMG"?"imagen":element.classList.contains("editor-new-card")?"tarjeta":"bloque",
        tag:element.tagName.toLowerCase(),
        texto:element.tagName==="IMG"?"":element.classList.contains("editor-new-card")?element.querySelector("h3")?.textContent.trim()||"":element.textContent.trim(),
        detalle:element.querySelector(".editor-new-card p")?.textContent.trim()||"",
        url:element.tagName==="IMG"?element.src:"",clase:element.className||"",
        estilo:{color:element.style.color?colorAsHex(element.style.color,""):"",backgroundColor:element.style.backgroundColor?colorAsHex(element.style.backgroundColor,""):"",fontSize:parseInt(element.style.fontSize,10)||0}
      }));
      const ocultos=[...new Set([...(pageOverrides.ocultos||[]),...editorKeys.filter(element=>!element.isConnected).map(element=>element.dataset.cvEditKey)])];
      const globalData={textos:{},imagenes:{},estilos:{}},pageData={textos:{},imagenes:{},estilos:{}};
      for(const name of ["textos","imagenes","estilos"]){
        const values=name==="textos"?textos:name==="imagenes"?imagenes:estilos;
        Object.entries(values).forEach(([key,value])=>(key.startsWith("header:")||key.startsWith("footer:")?globalData:pageData)[name][key]=value);
      }
      pageData.ocultos=ocultos;
      await Promise.all([
        setDoc(doc(db,"siteConfig","global"),{...globalData,actualizadoEn:serverTimestamp()},{merge:true}),
        setDoc(doc(db,"ediciones",pageId),{...pageData,bloques,ocultos,actualizadoEn:serverTimestamp()},{merge:true})
      ]);globalOverrides=globalData;pageOverrides=pageData;status.textContent="Cambios guardados.";
    }catch(error){console.error(error);status.textContent="No se pudo guardar."}
  });
}

let grapesLoadPromise;
function loadGrapesJS(){
  if(window.grapesjs)return Promise.resolve(window.grapesjs);
  if(grapesLoadPromise)return grapesLoadPromise;
  const version="0.22.13";
  grapesLoadPromise=new Promise((resolve,reject)=>{
    const stylesheet=document.createElement("link");stylesheet.rel="stylesheet";stylesheet.href=`https://cdn.jsdelivr.net/npm/grapesjs@${version}/dist/css/grapes.min.css`;document.head.appendChild(stylesheet);
    const script=document.createElement("script");script.src=`https://cdn.jsdelivr.net/npm/grapesjs@${version}/dist/grapes.min.js`;script.onload=()=>resolve(window.grapesjs);script.onerror=()=>reject(new Error("No se pudo cargar GrapesJS"));document.head.appendChild(script);
  });
  return grapesLoadPromise;
}

function buildEditor(){
  const main=document.querySelector("main");
  if(!main||main.querySelector("form"))return;
  const launcher=document.createElement("button");launcher.type="button";launcher.className="visual-edit-toggle";launcher.appendChild(makeIcon("pencil","editor-fab-icon"));launcher.title="Abrir editor visual";launcher.setAttribute("aria-label","Abrir editor visual");document.body.appendChild(launcher);
  const shell=document.createElement("section");shell.className="gjs-shell";shell.hidden=true;shell.setAttribute("aria-label","Editor visual GrapesJS");
  shell.innerHTML=`<header class="gjs-toolbar"><button type="button" class="gjs-close" aria-label="Cerrar editor"><svg><use href="/assets/icons.svg#close"></use></svg></button><strong>Editor visual</strong><div class="gjs-devices"><button type="button" data-device="Desktop">Escritorio</button><button type="button" data-device="Tablet">Tablet</button><button type="button" data-device="Mobile portrait">Móvil</button></div><button type="button" class="btn" data-gjs-save>Guardar</button></header><div class="gjs-workspace"><aside class="gjs-sidebar"><div class="editor-tabs"><button type="button" class="active" data-side-tab="blocks">Insertar</button><button type="button" data-side-tab="styles">Estilo</button><button type="button" data-side-tab="brand">Marca</button></div><div class="gjs-sidebar-section" data-side-panel="blocks"><div id="gjs-blocks"></div></div><div class="gjs-sidebar-section" data-side-panel="styles" hidden><div id="gjs-styles"></div></div><div class="gjs-sidebar-section" data-side-panel="brand" hidden><label>URL HTTPS del logo<input type="url" data-brand-logo placeholder="https://..." inputmode="url"></label><label>URL HTTPS del favicon<input type="url" data-brand-favicon placeholder="https://..." inputmode="url"></label><p class="gjs-hint">Spark no incluye almacenamiento de archivos; usa imágenes alojadas con una URL HTTPS.</p></div><p class="gjs-hint">Arrastra bloques al lienzo. Inserta imágenes pegando URL HTTPS; la carga de archivos está desactivada.</p></aside><div id="gjs-canvas"></div></div><p class="gjs-status" data-gjs-status role="status"></p>`;
  document.body.appendChild(shell);
  let editor=null;
  const status=shell.querySelector("[data-gjs-status]");
  let drag=null;
  try{const saved=JSON.parse(localStorage.getItem("cultura-viva-editor-position")||"null");if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){launcher.style.left=`${saved.x}px`;launcher.style.top=`${saved.y}px`;launcher.style.right="auto";launcher.style.bottom="auto"}}catch{}
  launcher.addEventListener("pointerdown",event=>{drag={x:event.clientX,y:event.clientY,left:launcher.getBoundingClientRect().left,top:launcher.getBoundingClientRect().top,moved:false};launcher.setPointerCapture(event.pointerId)});
  launcher.addEventListener("pointermove",event=>{
    if(!drag)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<7)return;
    drag.moved=true;const x=Math.max(0,Math.min(innerWidth-launcher.offsetWidth,drag.left+dx)),y=Math.max(0,Math.min(innerHeight-launcher.offsetHeight,drag.top+dy));
    launcher.style.left=`${x}px`;launcher.style.top=`${y}px`;launcher.style.right="auto";launcher.style.bottom="auto";
  });
  launcher.addEventListener("pointerup",()=>{if(!drag)return;if(drag.moved){try{localStorage.setItem("cultura-viva-editor-position",JSON.stringify({x:parseFloat(launcher.style.left),y:parseFloat(launcher.style.top)}))}catch{} }else openEditor();drag=null});
  launcher.addEventListener("pointercancel",()=>{drag=null});
  launcher.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openEditor()}});

  async function openEditor(){
    shell.hidden=false;document.body.classList.add("gjs-open");
    try{
      const grapes=await loadGrapesJS();
      if(!editor){
        const [snapshot,brandSnapshot]=await Promise.all([getDoc(doc(db,"ediciones",pageId)),getDoc(doc(db,"siteConfig","global"))]);const saved=snapshot.exists()?snapshot.data():{};const brand=brandSnapshot.exists()?brandSnapshot.data():{};
        shell.querySelector("[data-brand-logo]").value=brand.logoUrl||document.querySelector(".brand img")?.src||"";
        shell.querySelector("[data-brand-favicon]").value=brand.faviconUrl||document.querySelector("link[rel='icon']")?.href||"";
        editor=grapes.init({container:"#gjs-canvas",height:"100%",width:"auto",fromElement:false,storageManager:false,allowScripts:false,assetManager:{upload:false},components:saved.gjsHtml||main.innerHTML,style:saved.gjsCss||"",canvas:{styles:["/css/styles.css"]},blockManager:{appendTo:"#gjs-blocks"},styleManager:{appendTo:"#gjs-styles"},deviceManager:{devices:[{name:"Desktop",width:""},{name:"Tablet",width:"768px",widthMedia:"992px"},{name:"Mobile portrait",width:"375px",widthMedia:"575px"}]}});
        editor.BlockManager.add("cv-title",{label:"Título",category:"Contenido",content:"<h2>Nuevo título</h2>"});
        editor.BlockManager.add("cv-text",{label:"Texto",category:"Contenido",content:"<p>Escribe aquí tu texto.</p>"});
        editor.BlockManager.add("cv-image",{label:"Imagen",category:"Contenido",content:{type:"image"}});
        editor.BlockManager.add("cv-card",{label:"Tarjeta",category:"Diseño",content:"<article class=\"card\"><h3>Título de tarjeta</h3><p>Texto de la tarjeta.</p></article>"});
        editor.BlockManager.add("cv-columns",{label:"Dos columnas",category:"Diseño",content:"<section class=\"split\"><div><h2>Columna uno</h2><p>Contenido</p></div><div><h2>Columna dos</h2><p>Contenido</p></div></section>"});
      }
      requestAnimationFrame(()=>editor.refresh());
    }catch(error){console.error(error);status.textContent="No se pudo cargar el editor. Revisa la conexión e inténtalo otra vez."}
  }

  shell.querySelector(".gjs-close").addEventListener("click",()=>{shell.hidden=true;document.body.classList.remove("gjs-open")});
  shell.querySelectorAll("[data-device]").forEach(button=>button.addEventListener("click",()=>{editor?.setDevice(button.dataset.device);shell.querySelectorAll("[data-device]").forEach(item=>item.classList.toggle("active",item===button))}));
  shell.querySelectorAll("[data-side-tab]").forEach(button=>button.addEventListener("click",()=>{shell.querySelectorAll("[data-side-tab]").forEach(item=>item.classList.toggle("active",item===button));shell.querySelectorAll("[data-side-panel]").forEach(panel=>panel.hidden=panel.dataset.sidePanel!==button.dataset.sideTab)}));
  shell.querySelector("[data-gjs-save]").addEventListener("click",async()=>{
    if(!editor)return;
    const html=editor.getHtml(),css=editor.getCss();
    if(html.length>50000||css.length>30000){status.textContent="El diseño es demasiado grande; simplifícalo antes de guardar.";return}
    if(/<script\b|\son[a-z]+\s*=|src\s*=\s*["']data:/i.test(html)){status.textContent="El contenido incluye código o imágenes incrustadas. Usa bloques y URLs HTTPS.";return}
    const logoUrl=shell.querySelector("[data-brand-logo]").value.trim(),faviconUrl=shell.querySelector("[data-brand-favicon]").value.trim();
    if((logoUrl&&!safeImageUrl(logoUrl))||(faviconUrl&&!safeImageUrl(faviconUrl))){status.textContent="Logo y favicon deben usar URL HTTPS válida.";return}
    try{
      await Promise.all([
        setDoc(doc(db,"ediciones",pageId),{gjsHtml:html,gjsCss:css,actualizadoEn:serverTimestamp()},{merge:true}),
        setDoc(doc(db,"siteConfig","global"),{logoUrl,faviconUrl,actualizadoEn:serverTimestamp()},{merge:true})
      ]);
      main.innerHTML=html;applyGrapesCss(pageId,css);document.querySelectorAll(".brand img").forEach(image=>image.src=logoUrl);const favicon=document.querySelector("link[rel='icon']");if(favicon)favicon.href=faviconUrl;status.textContent="Diseño guardado.";
    }catch(error){console.error(error);status.textContent="No se pudo guardar en Firestore. Verifica las reglas."}
  });
}

function applyGrapesCss(id,css){
  const styleId=`gjs-style-${id}`;let style=document.getElementById(styleId);
  if(!style){style=document.createElement("style");style.id=styleId;document.head.appendChild(style)}
  style.textContent=css||"";
}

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
    await renderDynamicPage();await loadOverrides();await addManagedPages();collectEditableElements();
    if(!editorInitialized){buildEditor();editorInitialized=true}
  }else{
    await renderDynamicPage();await loadOverrides();await addManagedPages();collectEditableElements();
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
  chatPanel.setAttribute("role","dialog");chatPanel.setAttribute("aria-modal","false");
  chatLauncher.replaceChildren(makeIcon("sparkles","chat-launch-icon"),Object.assign(document.createElement("span"),{className:"chat-launch-text",textContent:"Pregunta a Cultura Viva"}));
  const chatTitle=chatPanel.querySelector(".chat-head strong");if(chatTitle)chatTitle.replaceChildren(makeIcon("sparkles","nav-icon"),document.createTextNode("Asistente de Cultura Viva"));
  const chatClose=document.querySelector("#chatClose");if(chatClose)chatClose.replaceChildren(makeIcon("close","nav-icon"));
  const welcome=chatPanel.querySelector(".bubble.bot");if(welcome)welcome.textContent="Hola, soy el asistente de la página. Puedo orientarte sobre los temas educativos publicados en Cultura Viva.";
  document.querySelectorAll(".chat-note").forEach(note=>note.remove());
  const minimizeTimer=setTimeout(()=>chatLauncher.classList.add("minimized"),5000);
  const setChatOpen=open=>{chatPanel.classList.toggle("open",open);if(open){clearTimeout(minimizeTimer);chatLauncher.classList.add("minimized");document.querySelector("#chatInput")?.focus()}};
  chatLauncher.addEventListener("click",()=>setChatOpen(!chatPanel.classList.contains("open")));
  chatClose?.addEventListener("click",()=>setChatOpen(false));
  document.addEventListener("click",event=>{if(chatPanel.classList.contains("open")&&!chatPanel.contains(event.target)&&!chatLauncher.contains(event.target))setChatOpen(false)});
  const form=document.querySelector("#chatForm"),input=document.querySelector("#chatInput"),messages=document.querySelector("#chatMessages");
  const knowledgePaths=["/","/valores.html","/uniforme.html","/festividades.html","/reciclaje.html","/convivencia.html","/recursos.html","/invierno.html","/embarazo.html","/navidad.html","/pirotecnia.html","/areas.html","/compromiso.html","/contacto.html"];
  let knowledgeCache;
  async function getPublicKnowledge(){
    if(knowledgeCache)return knowledgeCache;
    knowledgeCache=Promise.all(knowledgePaths.map(async path=>{
      try{const response=await fetch(path,{credentials:"same-origin"});if(!response.ok)return null;const parsed=new DOMParser().parseFromString(await response.text(),"text/html");const main=parsed.querySelector("main");return main?{title:parsed.title||path,path,text:main.innerText||main.textContent||""}:null}catch{return null}
    })).then(pages=>{
      const current=document.querySelector("main");if(current)pages.unshift({title:document.title,path:location.pathname,text:current.innerText||current.textContent||""});
      const seen=new Set();return pages.filter(page=>page&&!seen.has(page.path)&&(seen.add(page.path),true));
    });
    return knowledgeCache;
  }
  function answerFromPages(question,pages){
    const normalize=value=>value.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    const excluded=new Set(["para","como","donde","cuando","sobre","esta","este","quiero","puedes","pagina","cultura","viva"]);
    const words=[...new Set(normalize(question).match(/[a-z0-9]{4,}/g)||[])].filter(word=>!excluded.has(word));
    const results=[];
    pages.forEach(page=>{
      const sentences=page.text.split(/(?<=[.!?])\s+|\n+/).map(text=>text.trim()).filter(text=>text.length>35);
      const ranked=sentences.map(text=>({text,score:words.reduce((score,word)=>score+(normalize(text).includes(word)?1:0),0)})).filter(item=>item.score>0).sort((a,b)=>b.score-a.score).slice(0,2);
      if(ranked.length)results.push({title:page.title,sentences:ranked});
    });
    results.sort((a,b)=>b.sentences[0].score-a.sentences[0].score);
    if(!results.length)return "No encuentro una respuesta en el contenido público del sitio. Prueba con otros términos o revisa los apartados del menú.";
    return results.slice(0,2).map(result=>`${result.title}: ${result.sentences.map(item=>item.text).join(" ")}`).join("\n\n");
  }
  form?.addEventListener("submit",async event=>{
    event.preventDefault();const question=input.value.trim();if(!question)return;
    const userBubble=document.createElement("div");userBubble.className="bubble user";userBubble.textContent=question;messages.appendChild(userBubble);
    const answerBubble=document.createElement("div");answerBubble.className="bubble bot";answerBubble.textContent="Buscando en las páginas públicas…";messages.appendChild(answerBubble);
    input.value="";form.querySelector("button[type='submit']").disabled=true;
    try{answerBubble.textContent=answerFromPages(question,await getPublicKnowledge())}
    catch(error){console.error(error);answerBubble.textContent="No pude consultar las páginas. Inténtalo otra vez."}
    finally{form.querySelector("button[type='submit']").disabled=false;input.focus();messages.scrollTop=messages.scrollHeight}
  });
}
