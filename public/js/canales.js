import {db} from "/js/firebase-client.js?v=menu-editor1";
import {doc,getDoc,setDoc} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const channels = {
 correo:"Correo electrónico", youtube:"YouTube", facebook:"Facebook", instagram:"Instagram",
 tiktok:"TikTok", whatsapp:"WhatsApp", telegram:"Telegram", x:"X", threads:"Threads",
 linkedin:"LinkedIn", pinterest:"Pinterest", discord:"Discord", twitch:"Twitch",
 snapchat:"Snapchat", bluesky:"Bluesky", web:"Sitio web"
};
function address(key,value) {
 if (!value || typeof value!=="string") return "";
 if (key==="correo") return /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(value) ? "mailto:"+value : "";
 try {
   const url=new URL(value);
   return url.protocol==="https:" && !url.username && !url.password ? url.href : "";
 } catch {return "";}
}
export async function channelsView(root,admin=false,active=()=>true) {
 const ref=doc(db,"canales","oficiales");
 root.textContent="Cargando canales…";
 try {
   const data=(await getDoc(ref)).data() || {};
   if (!active()) return;
   const box=document.createElement(admin?"form":"div");
   box.className="channels";
   for (const [key,label] of Object.entries(channels)) {
     const value=data[key] || "";
     if (admin) {
       const row=document.createElement("label"), input=document.createElement("input");
       input.name=key;
       input.type=key==="correo"?"email":"url";
       input.placeholder=key==="correo"?"Correo del proyecto":"https://…";
       input.maxLength=key==="correo"?254:1024;
       input.value=value;
       input.oninput=()=>input.setCustomValidity("");
       row.append(label,input);box.append(row);
     } else {
       const href=address(key,value);
       if (!href) continue;
       const link=document.createElement("a");
       link.href=href;
       link.target="_blank"; link.rel="noopener noreferrer";
       const icon=document.createElement("b");
       icon.textContent=key==="correo"?"@":label.slice(0,2);
       icon.setAttribute("aria-hidden","true");
       link.append(icon,key==="correo"?value:label," ↗");box.append(link);
     }
   }
   if (admin) {
     const save=document.createElement("button"), status=document.createElement("p");
     save.className="btn";save.textContent="Guardar canales";status.setAttribute("role","status");
     box.append(save,status);
     box.onsubmit=async e=>{
       e.preventDefault();
       if(!active() || save.disabled)return;
       const values={};
       for(const key of Object.keys(channels)){
         const input=box.elements[key],value=input.value.trim();
         if(!value)continue;
         if(!address(key,value)){
           input.setCustomValidity(key==="correo"?"Revisa el correo.":"Usa una dirección HTTPS válida.");
           input.reportValidity();return;
         }
         values[key]=value;
       }
       save.disabled=true;status.textContent="Guardando…";
       try{await setDoc(ref,values);status.textContent="Canales actualizados en Contacto.";}
       catch{status.textContent="No se guardaron los cambios. Inténtalo otra vez.";}
       finally{save.disabled=false;}
     };
   } else if(!box.childElementCount) box.textContent="Próximamente encontrarás aquí el correo y las redes oficiales de Cultura Viva.";
   root.replaceChildren(box);
 } catch {if(active()) root.textContent="No se pudieron consultar los canales. Vuelve a intentarlo.";}
}
