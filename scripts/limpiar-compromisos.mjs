const root = "projects/cultura-viva-2026/databases/(default)/documents";
const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
const pageSize = 150;
const token = process.env.FIRESTORE_ACCESS_TOKEN;
const dryRun = process.argv.includes("--dry-run");

if (!token) throw new Error("Falta el acceso a Firestore.");

async function firestore(method, data) {
  const response = await fetch(`https://firestore.googleapis.com/v1/${root}:${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(40_000),
  });
  if (!response.ok) throw new Error(`Firestore ${method} falló (HTTP ${response.status}).`);
  return response.json();
}

const collections = [
  { id: "compromisosPublicos" },
  { id: "compromisosAutores" },
  { id: "compromisosEnvios", timestamp: "fecha" },
  { id: "entradas", parent: "compromisosPersonales" },
  { id: "usuarios", timestamp: "actualizadoEn", legacy: true },
];

function isCommitment(name, { id, parent }) {
  if (!name.startsWith(root + "/")) return false;
  const path = name.slice(root.length + 1).split("/");
  return parent
    ? path.length === 4 && path[0] === parent && path[2] === id
    : path.length === 2 && path[0] === id;
}

async function cleanup(collection) {
  const { id, parent, timestamp = "creadoEn", legacy } = collection;
  const structuredQuery = {
    from: [{ collectionId: id, allDescendants: Boolean(parent) }],
    select: { fields: [timestamp, ...(legacy ? ["compromiso"] : [])].map(fieldPath => ({ fieldPath })) },
    where: { fieldFilter: {
      field: { fieldPath: timestamp },
      op: "LESS_THAN_OR_EQUAL",
      value: { timestampValue: cutoff },
    } },
    orderBy: [timestamp, "__name__"].map(fieldPath => ({ field: { fieldPath }, direction: "ASCENDING" })),
    limit: pageSize,
  };

  let total = 0;
  while (true) {
    const rows = await firestore("runQuery", { structuredQuery });
    const docs = rows.flatMap(row => row.document ? [row.document] : []);
    const writes = docs.filter(doc =>
      isCommitment(doc.name, collection)
      && doc.updateTime
      && Date.parse(doc.fields[timestamp]?.timestampValue) <= Date.parse(cutoff)
      && (!legacy || typeof doc.fields.compromiso?.stringValue === "string")
    ).map(doc => {
      const currentDocument = { updateTime: doc.updateTime };
      return legacy
        ? { update: { name: doc.name }, updateMask: { fieldPaths: ["compromiso"] }, currentDocument }
        : { delete: doc.name, currentDocument };
    });
    if (dryRun) total += writes.length;
    else if (writes.length) {
      const { status } = await firestore("batchWrite", { writes });
      if (status?.length !== writes.length) throw new Error("Firestore devolvió un lote incompleto.");
      for (const result of status) {
        const code = result.code ?? 0;
        if (code === 0) total++;
        // Una edición o eliminación concurrente se vuelve a evaluar en la próxima ejecución.
        else if (code !== 5 && code !== 9) throw new Error(`Falló una operación de limpieza (código ${code}).`);
      }
    }
    if (docs.length < pageSize) break;
    const last = docs.at(-1);
    structuredQuery.startAt = {
      values: [last.fields[timestamp], { referenceValue: last.name }],
      before: false,
    };
  }
  console.log(`${id} · ${total} ${dryRun ? "vencidos" : "eliminados"}`);
}

for (const collection of collections) await cleanup(collection);
