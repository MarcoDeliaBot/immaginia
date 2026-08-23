"use strict";exports.id=4392,exports.ids=[1615,4392],exports.modules={31615:(a,b,c)=>{c.r(b),c.d(b,{NOME_VARIABILE_MODALITA:()=>e,diagnosiModalita:()=>h,modalitaVendite:()=>f,venditeAperteAlPubblico:()=>g});var d=c(94963);let e="MODALITA_VENDITE",f=(a=process.env)=>(0,d.ER)(a.MODALITA_VENDITE),g=(a=process.env)=>(0,d.nV)(f(a)),h=(a=process.env)=>({...(0,d.Hx)(a.MODALITA_VENDITE),grezzo:a.MODALITA_VENDITE??null})},44392:(a,b,c)=>{c.d(b,{statoAbbonamenti:()=>r});var d=c(83062),e=c(14213),f=c(54194),g=c(84876),h=c(94963),i=c(31615),j=c(1294),k=c(87368),l=c(99260);let m=["pro","ultra"].flatMap(a=>["mensile","annuale"].flatMap(b=>("pro"===a?["primi500","primoAnno","rinnovo"]:["primoAnno"]).map(c=>({piano:a,periodicita:b,fase:c})))),n=async()=>{try{let a=await e.db.execute((0,d.ll)`
      SELECT COALESCE("status", 'senza stato') AS "stato", COUNT(*)::int AS "quanti"
      FROM "subscription" GROUP BY 1 ORDER BY 2 DESC
    `);return(0,f.R)(a).map(a=>({stato:String(a.stato),quanti:Number(a.quanti??0)}))}catch{return[]}},o=async()=>{try{let a=await e.db.execute((0,d.ll)`
      SELECT "id",
             to_char("createdAt", 'YYYY-MM-DD HH24:MI') AS "quando",
             "email",
             "piano"
        FROM "consenso_ordine"
       WHERE "sessionId" IS NOT NULL
         AND "confermaInviata" IS NULL
       ORDER BY "createdAt" DESC
       LIMIT 50
    `);return(0,f.R)(a).map(a=>({id:String(a.id),quando:String(a.quando??""),email:a.email?String(a.email):null,piano:a.piano?String(a.piano):null}))}catch{return[]}},p=async()=>{try{let a=await e.db.execute((0,d.ll)`
      SELECT "byte_confermati", "byte_prenotati" FROM "storage_budget" WHERE "id" = 'globale'
    `),b=(0,f.R)(a)[0];if(!b)return null;return Number(b.byte_confermati??0)+Number(b.byte_prenotati??0)}catch{return null}},q=async()=>{try{(0,k.Om)();let[a,b]=await Promise.all([(0,k.kN)(),p()]),c=(0,j.kp)(a),d=b??0;return{byteOccupati:d,bacinoGratuito:j.tz,impegnataDagliAbbonati:(0,j.j_)(a),capacitaTotale:c,margine:c-d,abbonati:a,costoMensileDollari:(0,j.bj)(d),aiBase:j.A9,aiImpegnata:(0,j.nt)(a)}}catch{return null}},r=async()=>{let[a,b,c,d]=await Promise.all([n(),o(),q(),(0,l.IH)()]);return{venditeAccese:(0,i.venditeAperteAlPubblico)(),modalita:{...(0,i.diagnosiModalita)(),variabile:i.NOME_VARIABILE_MODALITA},perStato:a,totale:a.reduce((a,b)=>a+b.quanti,0),confermeMancanti:b,prezzi:((a=process.env)=>{let b=m.filter(b=>!(0,g.qZ)(a,b.piano,b.periodicita,b.fase)).map(a=>`${a.piano} \xb7 ${a.periodicita} \xb7 ${a.fase}`),c=h.lk.filter(b=>(a[b]??"").trim()).length;return{mancanti:b,duplicati:(0,g.Pd)(a),presenti:c,attese:h.lk.length}})(),capacita:c,recessi:d}}}};