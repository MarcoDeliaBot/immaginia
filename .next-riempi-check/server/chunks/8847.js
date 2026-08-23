"use strict";exports.id=8847,exports.ids=[8847],exports.modules={39389:(a,b,c)=>{c.d(b,{BS:()=>e,XY:()=>d});let d=60,e=new Date("2026-08-07T00:00:00.000Z")},98847:(a,b,c)=>{c.d(b,{analizzaCestino:()=>j});var d=c(83062),e=c(14213),f=c(39389),g=c(99389),h=c(54194);let i=["board_card","design_like","project_member","project_note","project_review_state","project_share_link","project_version","public_design","review_comment"],j=async()=>{let a={ok:!0,avvisoDal:f.BS.toISOString().slice(0,10),giorni:f.XY,nelCestino:0,scaduti:0,prossimaScadenza:null,righe:[],file:{quanti:0,byte:0}};try{let b=g.Wq,c=await e.db.execute((0,d.ll)`
      SELECT
        count(*) FILTER (WHERE "deletedAt" IS NOT NULL) AS "nel_cestino",
        count(*) FILTER (WHERE "deletedAt" IS NOT NULL AND ${b} <= now()) AS "scaduti",
        min(${b}) FILTER (WHERE "deletedAt" IS NOT NULL) AS "prossima"
      FROM "project"
    `),f=(0,h.R)(c)[0]??{};if(a.nelCestino=Number(f.nel_cestino??0),a.scaduti=Number(f.scaduti??0),a.prossimaScadenza=f.prossima?new Date(String(f.prossima)).toISOString():null,0===a.scaduti)return a;let j=g.eE;for(let b of i){let c=await e.db.execute((0,d.ll)`
        SELECT count(*) AS "n" FROM ${d.ll.raw(`"${b}"`)}
        WHERE "projectId" IN (${j})
      `),f=Number((0,h.R)(c)[0]?.n??0);f>0&&a.righe.push({tabella:b,quante:f})}let k=(0,d.ll)`
      SELECT "id" FROM "public_design" WHERE "projectId" IN (${j})
    `;for(let[b,c]of[["design_comment","designId"],["collection_item","designId"]]){let f=await e.db.execute((0,d.ll)`
        SELECT count(*) AS "n" FROM ${d.ll.raw(`"${b}"`)}
        WHERE ${d.ll.raw(`"${c}"`)} IN (${k})
      `),g=Number((0,h.R)(f)[0]?.n??0);g>0&&a.righe.push({tabella:b,quante:g})}let l=await e.db.execute((0,d.ll)`
      SELECT count(*) AS "n" FROM "comment_report"
      WHERE "commentId" IN (
        SELECT "id" FROM "design_comment" WHERE "designId" IN (${k})
      )
    `),m=Number((0,h.R)(l)[0]?.n??0);m>0&&a.righe.push({tabella:"comment_report",quante:m});let n=await e.db.execute((0,d.ll)`
      SELECT count(*) AS "n", COALESCE(sum("peso"), 0)::bigint AS "byte"
      FROM "user_file"
      WHERE EXISTS (
        SELECT 1 FROM "project" p
        WHERE p."id" IN (${g.eE})
          AND ("user_file"."chiave" LIKE 'thumbs/' || p."id" || '%'
            OR "user_file"."chiave" LIKE 'assets/' || p."id" || '/%')
      )
    `),o=(0,h.R)(n)[0]??{};return a.file={quanti:Number(o.n??0),byte:Number(o.byte??0)},a}catch(b){return{...a,ok:!1,errore:b instanceof Error?b.message.slice(0,200):"errore sconosciuto"}}}},99389:(a,b,c)=>{c.d(b,{Wq:()=>f,eE:()=>h,tP:()=>g});var d=c(83062),e=c(39389);let f=(0,d.ll)`(GREATEST("deletedAt", ${e.BS.toISOString()}::timestamp) + ${d.ll.raw(`INTERVAL '${e.XY} days'`)})`,g=(0,d.ll)`(
  "in_distruzione_dal" IS NULL
  OR "in_distruzione_dal" < now() - ${d.ll.raw("INTERVAL '15 minutes'")}
)`,h=(0,d.ll)`
  SELECT "id" FROM "project"
  WHERE "deletedAt" IS NOT NULL AND ${f} <= now()
    AND ${g}
`}};