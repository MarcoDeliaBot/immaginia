"use strict";exports.id=908,exports.ids=[908],exports.modules={10908:(a,b,c)=>{c.r(b),c.d(b,{apriLeScritture:()=>k,chiudiLeScritture:()=>j,liberaMaiPartite:()=>l,ridichiaraOperazioni:()=>m,statoTetto:()=>i});var d=c(83062),e=c(14213),f=c(15290),g=c(54194);let h={scrittureBloccate:!0,byteConfermati:0,bytePrenotati:0,byteLiberi:0,byteTetto:f.tO.BYTE_GLOBALE,classAPeriodo:0,classBPeriodo:0,periodo:"",riconciliatoIl:null,prenotazioniVive:0,inQuarantena:0},i=async()=>{try{let a=(0,g.R)(await e.db.execute((0,d.ll)`
        SELECT "byte_confermati","byte_prenotati","class_a_periodo","class_b_periodo",
               "periodo","scritture_bloccate","riconciliato_il"
          FROM "storage_budget" WHERE "id" = 'globale'
      `))[0];if(!a)return{ok:!1,errore:"La riga del tetto non esiste: esegui la migrazione del database qui sopra.",...h};let b=(0,g.R)(await e.db.execute((0,d.ll)`
        SELECT count(*)::int AS n FROM "storage_reservation"
         WHERE "stato" IN ('prenotato','ambiguo')
      `))[0],c=(0,g.R)(await e.db.execute((0,d.ll)`
        SELECT count(*)::int AS n FROM "storage_reservation"
         WHERE "stato" IN ('prenotato','ambiguo')
           AND ("controlli" >= 8 OR "nota" LIKE 'ALLARME%')
      `))[0],i=Number(a.byte_confermati??0),j=Number(a.byte_prenotati??0);return{ok:!0,scrittureBloccate:!!(a.scritture_bloccate??!0),byteConfermati:i,bytePrenotati:j,byteLiberi:Math.max(0,f.tO.BYTE_GLOBALE-i-j),byteTetto:f.tO.BYTE_GLOBALE,classAPeriodo:Number(a.class_a_periodo??0),classBPeriodo:Number(a.class_b_periodo??0),periodo:String(a.periodo??""),riconciliatoIl:a.riconciliato_il?String(a.riconciliato_il):null,prenotazioniVive:Number(b?.n??0),inQuarantena:Number(c?.n??0)}}catch(a){return{ok:!1,errore:a instanceof Error?a.message.slice(0,200):"errore sconosciuto",...h}}},j=async()=>{try{return await e.db.execute((0,d.ll)`
      UPDATE "storage_budget" SET "scritture_bloccate" = true WHERE "id" = 'globale'
    `),{ok:!0,stato:await i()}}catch(a){return{ok:!1,errore:a instanceof Error?a.message.slice(0,200):"errore"}}},k=async a=>{if(!Number.isFinite(a)||a<0)return{ok:!1,errore:"Il numero di byte gia' occupati non e' valido."};if(a>0x280000000)return{ok:!1,errore:"Piu' di 10 GB dichiarati: e' oltre l'intera franchigia gratuita di R2. Controlla il numero prima di aprire."};let b=Math.floor(a);if(b>=f.tO.BYTE_GLOBALE)return{ok:!1,errore:`Dichiarati ${b} byte, ma il tetto e' ${f.tO.BYTE_GLOBALE}: aprire adesso rifiuterebbe ogni scrittura al primo tentativo. Serve prima liberare spazio.`};try{let a=(0,g.R)(await e.db.execute((0,d.ll)`
        SELECT count(*)::int AS n, COALESCE(SUM("delta_prenotato"), 0)::bigint AS byte
          FROM "storage_reservation" WHERE "stato" IN ('prenotato','ambiguo')
      `))[0],b=Number(a?.n??0);if(b>0)return{ok:!1,errore:`Ci sono ${b} prenotazioni ancora vive (${Number(a?.byte??0)} byte impegnati). Aprire adesso conterebbe due volte gli stessi byte, e il doppione si sedimenterebbe. Libera prima le prenotazioni mai partite, oppure aspetta che il raccoglitore risolva le altre.`}}catch(a){return{ok:!1,errore:`Non riesco a contare le prenotazioni vive: ${a instanceof Error?a.message.slice(0,120):"errore"}`}}try{let a=await e.db.execute((0,d.ll)`
      UPDATE "storage_budget"
         SET "scritture_bloccate" = false,
             "byte_confermati" = ${b},
             "riconciliato_il" = now()
       WHERE "id" = 'globale'
      RETURNING "id"
    `);if(0===(0,g.R)(a).length)return{ok:!1,errore:"La riga del tetto non esiste: esegui prima la migrazione del database."};return{ok:!0,stato:await i()}}catch(a){return{ok:!1,errore:a instanceof Error?a.message.slice(0,200):"errore"}}},l=async a=>{if(!Number.isFinite(a)||a<1||a>720)return{ok:!1,errore:"Le ore devono stare fra 1 e 720: sotto un'ora una scrittura puo' essere ancora in volo.",liberate:0,resistenti:0};try{let b=(0,g.R)(await e.db.execute((0,d.ll)`
        SELECT "id" FROM "storage_reservation"
         WHERE "stato" IN ('prenotato','ambiguo')
           AND "inviata_il" IS NULL
           AND "created_at" < now() - (${Math.floor(a)} * interval '1 hour')
         LIMIT 500
      `)),{annulla:f}=await Promise.resolve().then(c.bind(c,50947)),h=0;for(let a of b)try{await f(String(a.id)),h+=1}catch{}let j=(0,g.R)(await e.db.execute((0,d.ll)`
        SELECT count(*)::int AS n FROM "storage_reservation"
         WHERE "stato" IN ('prenotato','ambiguo')
           AND "inviata_il" IS NULL
           AND "created_at" < now() - (${Math.floor(a)} * interval '1 hour')
      `))[0];return{ok:!0,liberate:h,resistenti:Number(j?.n??0),stato:await i()}}catch(a){return{ok:!1,errore:a instanceof Error?a.message.slice(0,200):"errore",liberate:0,resistenti:0}}},m=async a=>{let{classA:b,classB:c}=a;if(!Number.isFinite(b)||!Number.isFinite(c)||b<0||c<0)return{ok:!1,errore:"I due numeri devono essere interi non negativi."};if(b>1e6||c>1e7)return{ok:!1,errore:`Oltre le soglie gratuite di R2 (${1e6.toLocaleString("it")} scritture, ${1e7.toLocaleString("it")} letture): controlla i numeri prima di scriverli.`};try{let a=await e.db.execute((0,d.ll)`
      UPDATE "storage_budget"
         SET "class_a_periodo" = ${Math.floor(b)},
             "class_b_periodo" = ${Math.floor(c)}
       WHERE "id" = 'globale'
      RETURNING "id"
    `);if(0===(0,g.R)(a).length)return{ok:!1,errore:"La riga del tetto non esiste: esegui prima la migrazione."};return{ok:!0,stato:await i()}}catch(a){return{ok:!1,errore:a instanceof Error?a.message.slice(0,200):"errore"}}}}};