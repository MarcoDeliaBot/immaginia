"use strict";exports.id=8450,exports.ids=[8450],exports.modules={28450:(a,b,c)=>{c.r(b),c.d(b,{ProgettoNonPreso:()=>n,TETTO_PER_CORSA:()=>j,distruggiProgetto:()=>p,potaCestino:()=>q});var d=c(83062),e=c(14213),f=c(99389),g=c(54194),h=c(50947),i=c(94957);let j=25,k=["board_card","design_like","project_member","project_note","project_review_state","project_share_link","project_version","public_design","review_comment"],l=async a=>{let b=await e.db.execute((0,d.ll)`
    SELECT "chiave", "peso" FROM "user_file"
    WHERE "chiave" LIKE ${`thumbs/${a}%`}
       OR "chiave" LIKE ${`assets/${a}/%`}
  `),c=(0,g.R)(b).map(a=>({chiave:String(a.chiave),peso:Number(a.peso??0)})),f=(0,i.getStorage)(),j=f.isConfigured();if(f.isConfigured())if(f.elenca)for(let b of[`thumbs/${a}`,`assets/${a}/`])try{let a=null;do{await (0,h.Y2)("sistema");let d=await f.elenca({prefisso:b,max:1e3,proseguiDa:a});for(let a of d.oggetti)c.some(b=>b.chiave===a.chiave)||c.push({chiave:a.chiave,peso:a.peso});a=d.proseguiDa}while(a)}catch(a){console.error("[cestino] elenco R2 fallito, NON cancello il progetto:",b,a),j=!1}else j=!1;if(!c.length)return{quanti:0,byte:0,chiavi:[],completo:j};let k=[],l=0;for(let a of c)try{await f.delete(a.chiave),k.push(a.chiave),l+=a.peso}catch{j=!1}return{quanti:k.length,byte:l,chiavi:k,completo:j}},m=async(a,b)=>{try{let{logActivity:d}=await Promise.all([c.e(3479),c.e(5853),c.e(2680),c.e(3587)]).then(c.bind(c,33587));await d(a,"cestino.pota",void 0,JSON.stringify({cancellati:b.cancellati,file:b.file.quanti,falliti:b.falliti.length,troncato:b.troncato}))}catch(a){console.error("[cestino] traccia non scritta",a)}};class n extends Error{constructor(a){super("ripristinato"===a?"Il progetto non e' piu' nel cestino: qualcuno l'ha ripristinato.":"Un'altra corsa sta gia' distruggendo questo progetto."),this.perche=a,this.name="ProgettoNonPreso"}}let o=async(a,b)=>{if((0,g.R)(await e.db.execute((0,d.ll)`
      UPDATE "project"
         SET "in_distruzione_dal" = now()
       WHERE "id" = ${a}
         AND ${f.tP}
         ${b?(0,d.ll)`AND "deletedAt" IS NOT NULL AND ${f.Wq} <= now()`:(0,d.ll)``}
      RETURNING "id"
    `)).length)return;let c=(0,g.R)(await e.db.execute((0,d.ll)`
      SELECT "in_distruzione_dal" IS NOT NULL AS "presa" FROM "project" WHERE "id" = ${a}
    `))[0];throw new n(c?.presa?"gia-in-corso":"ripristinato")},p=async(a,b={})=>{await o(a,b.pretendiScaduto??!1);let c=await l(a);if(!c.completo)throw 0===c.quanti&&await e.db.execute((0,d.ll)`UPDATE "project" SET "in_distruzione_dal" = NULL WHERE "id" = ${a}`).catch(()=>{}),Error("Lo spazio non ha confermato la cancellazione dei file: il progetto resta, si riprova alla corsa successiva.");let f=(0,d.ll)`SELECT "id" FROM "public_design" WHERE "projectId" = ${a}`,g=[e.db.execute((0,d.ll)`SELECT 1 FROM "storage_budget" WHERE "id" = 'globale' FOR UPDATE`),e.db.execute((0,d.ll)`
      DELETE FROM "comment_report" WHERE "commentId" IN (
        SELECT "id" FROM "design_comment" WHERE "designId" IN (${f})
      )
    `),e.db.execute((0,d.ll)`DELETE FROM "design_comment" WHERE "designId" IN (${f})`),e.db.execute((0,d.ll)`DELETE FROM "collection_item" WHERE "designId" IN (${f})`),...k.map(b=>e.db.execute((0,d.ll)`DELETE FROM ${d.ll.raw(`"${b}"`)} WHERE "projectId" = ${a}`)),...c.chiavi.length?[e.db.execute((0,d.ll)`
            WITH "tolte" AS (
              DELETE FROM "user_file" WHERE "chiave" IN (${d.ll.join(c.chiavi.map(a=>(0,d.ll)`${a}`),(0,d.ll)`, `)})
              RETURNING "userId", "peso", "conteggiato_nel_budget"
            ), "per_utente" AS (
              -- ⚠️ SOLO LE RIGHE CHE ERANO NEL CONTO.
              -- Una riga storica (conteggiato_nel_budget = false) i suoi
              -- byte nel contatore non li ha mai messi: toglierli
              -- ruberebbe quelli di qualcun altro. E' il difetto trovato
              -- da Marco l'8/8, ed e' il motivo per cui questa colonna
              -- esiste.
              SELECT "userId", SUM("peso")::bigint AS "quanto"
                FROM "tolte" WHERE "conteggiato_nel_budget" GROUP BY "userId"
            ), "giu_utente" AS (
              UPDATE "storage_utente" u
                 SET "byte_confermati" = u."byte_confermati" - p."quanto"
                FROM "per_utente" p
               WHERE u."user_id" = p."userId"
              RETURNING 1
            )
            -- ⚠️ Niente GREATEST: se il totale andasse sotto zero il
            -- vincolo di non negativita' annulla il lotto e l'errore si
            -- vede. Un totale smussato sembrerebbe corretto e non lo e'.
            UPDATE "storage_budget"
               SET "byte_confermati" =
                     "byte_confermati" - COALESCE((SELECT SUM("quanto") FROM "per_utente"), 0)
             WHERE "id" = 'globale'
          `)]:[],e.db.execute((0,d.ll)`DELETE FROM "project" WHERE "id" = ${a}`)];return await e.db.batch(g),{quanti:c.quanti,byte:c.byte}},q=async(a,b)=>{let c={ok:!0,cancellati:0,file:{quanti:0,byte:0},troncato:!1,falliti:[],saltati:[]};try{let h=await e.db.execute((0,d.ll)`
      SELECT s."id" FROM (${f.eE}) AS s
      ${b?(0,d.ll)`JOIN "project" p ON p."id" = s."id" AND p."userId" = ${b}`:(0,d.ll)``}
      LIMIT ${j+1}
    `),i=(0,g.R)(h).map(a=>String(a.id));c.troncato=i.length>j;let k=i.slice(0,j);if(!k.length)return await m(a,c),c;for(let a of k)try{let b=await p(a,{pretendiScaduto:!0});c.cancellati+=1,c.file.quanti+=b.quanti,c.file.byte+=b.byte}catch(b){if(b instanceof n){c.saltati.push(a);continue}console.error("[cestino] progetto non cancellato",a,b),c.falliti.push(a)}return c.ok=0===c.falliti.length,await m(a,c),c}catch(a){return{...c,ok:!1,errore:a instanceof Error?a.message.slice(0,200):"errore sconosciuto"}}}},39389:(a,b,c)=>{c.d(b,{BS:()=>e,XY:()=>d});let d=60,e=new Date("2026-08-07T00:00:00.000Z")},99389:(a,b,c)=>{c.d(b,{Wq:()=>f,eE:()=>h,tP:()=>g});var d=c(83062),e=c(39389);let f=(0,d.ll)`(GREATEST("deletedAt", ${e.BS.toISOString()}::timestamp) + ${d.ll.raw(`INTERVAL '${e.XY} days'`)})`,g=(0,d.ll)`(
  "in_distruzione_dal" IS NULL
  OR "in_distruzione_dal" < now() - ${d.ll.raw("INTERVAL '15 minutes'")}
)`,h=(0,d.ll)`
  SELECT "id" FROM "project"
  WHERE "deletedAt" IS NOT NULL AND ${f} <= now()
    AND ${g}
`}};