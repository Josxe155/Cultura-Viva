// Solo datos públicos. Caduca en cinco minutos dentro de la misma pestaña.
const prefix = "cv-publico-v1:";
const ttl = 5 * 60 * 1000;

export function invalidar(key) {
  try {
    sessionStorage.removeItem(prefix + key);
  } catch {}
}

export async function publico(key, load, fresh = false) {
  if (!fresh) {
    try {
      const cached = JSON.parse(sessionStorage.getItem(prefix + key));
      const age = Date.now() - cached.time;
      if (age >= 0 && age < ttl) return cached.data;
    } catch {}
  }
  const data = await load();
  try {
    sessionStorage.setItem(
      prefix + key,
      JSON.stringify({ time: Date.now(), data }),
    );
  } catch {}
  return data;
}
