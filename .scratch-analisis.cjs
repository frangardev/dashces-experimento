const o = require("./data/oportunidades.json"), e = require("./data/empresas.json"), t = require("./data/tareas.json");
console.log("opps", o.length, "emps", e.length, "tareas", t.length);
console.log(JSON.stringify(o.slice(0, 2), null, 1));
const c = (a, f) => a.reduce((m, x) => ((m[f(x)] = (m[f(x)] || 0) + 1), m), {});
console.log(c(o, (x) => x.etapa), c(o, (x) => x.fuente), c(o, (x) => x.fechaCreacion.slice(0, 7)),
  c(o, (x) => (x.fechaCierre || "-").slice(0, 7)), c(e, (x) => x.fechaAlta.slice(0, 7)), c(e, (x) => x.estado), c(o, (x) => x.motivoPerdida));
console.log(o.map((x) => x.estado + " " + x.etapa + " c" + x.fechaCreacion + " f" + x.fechaCierre + " | " + x.historialEtapas.map((h) => h.etapa.slice(0, 4) + h.desde.slice(2)).join(",")).join("\n"));
