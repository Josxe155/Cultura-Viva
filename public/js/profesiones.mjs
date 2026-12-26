const staffIcons = [
  [/\b(?:vicerrector\w*|subdirector\w*)\b/, "users"],
  [/\b(?:rector\w*|director\w*|autoridad\w*)\b/, "authority"],
  [/\b(?:inspector\w*|prefect\w*)\b/, "shield"],
  [/\b(?:coordinador\w*|coordinacion)\b/, "layout"],
  [/\b(?:secretari\w*|administrativ\w*)\b/, "text-lines"],
  [/\b(?:dece|psicolog\w*|orientador\w*|bienestar|consejer\w*|enfermer\w*)\b/, "heart-pulse"],
  [/\b(?:informatica|computacion|tecnologia|programacion|sistemas|tic[s]?|software|robotica|redes)\b/, "computing"],
  [/\b(?:mecanica|automotriz|mecatronica|industrial|soldadura)\b/, "mechanics"],
  [/\b(?:educacion fisica|deport\w*|entrenador\w*|cultura fisica)\b/, "sport"],
  [/\b(?:ciencias naturales|ciencias(?!\s+\w)|naturales|biologia|medio ambiente|ambiental|ecologia|agropecuari\w*|agricultura|agronom\w*|cc\.?\s*nn)\b/, "leaf"],
  [/\b(?:sociales|geografia|historia|cc\.?\s*ss)\b/, "globe"],
  [/\b(?:ciudadania|civica|derecho|filosofia|etica)\b/, "scale"],
  [/\b(?:quimica|laboratorio)\b/, "chemistry"],
  [/\b(?:fisica|electricidad|electronica)\b/, "zap"],
  [/\b(?:contabilidad|contable|contador\w*|auditoria|finanzas|economia)\b/, "accounting"],
  [/\b(?:matematic\w*|algebra|geometria|calculo|estadistica)\b/, "math"],
  [/\b(?:ingles|idiomas|frances|lengua extranjera)\b/, "globe"],
  [/\b(?:lengua|literatura|lectura|espanol|bibliotec\w*)\b/, "book-open"],
  [/\b(?:musica|instrumental|canto)\b/, "music"],
  [/\b(?:arte\w*|artistica|dibujo|eca|pintura|diseno)\b/, "palette"],
  [/\b(?:emprendimiento|gestion|administracion|comercio)\b/, "layout"],
  [/\b(?:gastronomia|cocina|alimentacion)\b/, "utensils"],
  [/\b(?:religion|valores|convivencia|tutoria)\b/, "heart-handshake"],
];

export function staffIcon(value) {
  const text = (value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return staffIcons.find(([match]) => match.test(text))?.[1] || "teacher";
}

export function styleStaffIcon(element, icon, subject) {
  element.dataset.staff = icon;
  const name = subject.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const science = icon === "leaf" && /\b(?:ciencias naturales|naturales|cc\.?\s*nn|ciencias$)\b/.test(name.trim());
  if (science || (icon === "math" && /\bmatematicas?\b/.test(name))) {
    element.classList.add("cv-subject-tint");
  }
}
