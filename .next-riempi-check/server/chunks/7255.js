"use strict";exports.id=7255,exports.ids=[2416,7255],exports.modules={72416:(a,b,c)=>{c.d(b,{L:()=>d,normalizzaChiave:()=>e});let d=a=>a.esiste?a.risultato?"ripeti":"in-corso":"procedi",e=a=>{if("string"!=typeof a)return null;let b=a.trim();return!b||b.length>200?null:b}},87255:(a,b,c)=>{c.r(b),c.d(b,{liberaPrenotazione:()=>j,prenota:()=>h,registraRisultato:()=>i});var d=c(83062),e=c(14213),f=c(72416),g=c(54194);let h=async(a,b,c)=>{try{let h=await e.db.execute((0,d.ll)`
      INSERT INTO "mcp_idempotenza" ("userId", "chiave", "operazione")
      VALUES (${a}, ${b}, ${c})
      ON CONFLICT ("userId", "chiave") DO NOTHING
      RETURNING "chiave"
    `);if((0,g.R)(h).length>0)return{decisione:"procedi"};let i=await e.db.execute((0,d.ll)`
      SELECT "risultato" FROM "mcp_idempotenza"
      WHERE "userId" = ${a} AND "chiave" = ${b} LIMIT 1
    `),j=(0,g.R)(i)[0],k=j?.risultato?String(j.risultato):null,l=(0,f.L)({esiste:!0,risultato:k});if("ripeti"!==l)return{decisione:l};try{return{decisione:l,risultato:JSON.parse(k)}}catch{return{decisione:"procedi"}}}catch{return{decisione:"procedi"}}},i=async(a,b,c)=>{try{await e.db.execute((0,d.ll)`
      UPDATE "mcp_idempotenza" SET "risultato" = ${JSON.stringify(c)}
      WHERE "userId" = ${a} AND "chiave" = ${b}
    `)}catch{}},j=async(a,b)=>{try{await e.db.execute((0,d.ll)`
      DELETE FROM "mcp_idempotenza"
      WHERE "userId" = ${a} AND "chiave" = ${b}
    `)}catch{}}}};