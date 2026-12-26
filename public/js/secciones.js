const pages = new Set("inicio aportes areas aula bienestar buzon compromiso contacto convivencia embarazo estilo festividades invierno navidad pagina pirotecnia reciclaje recursos uniforme valores vivi admin edicion".split(" "));
const sections = new Set("perfil configuracion materias titulos jardin ranking retos ejercicio cultivar pedidos album tienda".split(" "));
export const allowedPage = name => pages.has(name);
export const allowedSection = name => sections.has(name);
