const o=require("./data/oportunidades.json"),e=require("./data/empresas.json"),t=require("./data/tareas.json"),c=require("./data/contactos.json");
console.log("opps",o.length,"emps",e.length,"tareas",t.length);
const by=(a,f)=>a.reduce((m,x)=>(m[f(x)]=(m[f(x)]||0)+1,m),{});
console.log(by(o,x=>x.estado),by(o,x=>x.fechaCreacion.slice(0,7)),by(o,x=>(x.fechaCierre||"").slice(0,7)+x.estado));
console.log(by(e,x=>x.fechaAlta.slice(0,7)),by(e,x=>x.estado));
console.log(by(o,x=>x.fuente),by(o,x=>x.motivoPerdida));
const g=o.filter(x=>x.estado!=="Abierta").slice(0,4).map(x=>JSON.stringify({e:x.etapa,h:x.historialEtapas,c:x.fechaCreacion,f:x.fechaCierre,m:x.motivoPerdida}));console.log(g.join("\n"));
console.log("emps sin contacto", e.filter(x=>!c.some(k=>k.empresaId===x.id)).length);
