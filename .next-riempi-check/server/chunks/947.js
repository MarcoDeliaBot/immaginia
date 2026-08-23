"use strict";exports.id=947,exports.ids=[947,2261,7208],exports.modules={1294:(a,b,c)=>{c.d(b,{A9:()=>k,bj:()=>j,j_:()=>i,kp:()=>h,nt:()=>l,tz:()=>f});var d=c(49396),e=c(94963);let f=0x200000000,g=a=>"number"==typeof a&&Number.isFinite(a)&&a>0?Math.floor(a):0,h=a=>f+g(a?.pro)*(0,d.h9)("pro")+g(a?.ultra)*(0,d.h9)("ultra"),i=a=>h(a)-f,j=a=>.015*Math.max(0,g(a)/1e9-10),k=2e4,l=a=>(a=>k+g(a?.pro)*e.jA.pro.aiMese+g(a?.ultra)*e.jA.ultra.aiMese)(a)-k},15290:(a,b,c)=>{c.d(b,{$3:()=>o,Fe:()=>l,HY:()=>s,L4:()=>i,OG:()=>n,On:()=>w,TQ:()=>r,VM:()=>h,Wm:()=>e,b7:()=>f,de:()=>u,e_:()=>k,pq:()=>m,q$:()=>q,tO:()=>d,uV:()=>v,un:()=>g,xU:()=>p,z1:()=>t});let d={BYTE_GLOBALE:0x200000000,CLASS_A_UTENTI:7e5,CLASS_A_TOTALE:9e5,CLASS_B_UTENTI:7e6,CLASS_B_TOTALE:9e6};d.CLASS_A_TOTALE,d.CLASS_A_UTENTI,d.CLASS_B_TOTALE,d.CLASS_B_UTENTI;let e=a=>"sistema"===a?d.CLASS_A_TOTALE:d.CLASS_A_UTENTI,f=a=>"sistema"===a?d.CLASS_B_TOTALE:d.CLASS_B_UTENTI,g=a=>Math.max(0,Math.floor(a)),h=a=>{if(a.scrittureBloccate)return{ok:!1,motivo:"bloccato"};if(!(a.utente.byteConfermati+a.utente.bytePrenotati+a.delta<=a.quotaUtente))return{ok:!1,motivo:"utente"};let b="pro"===a.pianoRichiedente||"ultra"===a.pianoRichiedente,c=a.globale.byteConfermati+a.globale.bytePrenotati+a.delta;return!b&&c>a.capacitaTotale?{ok:!1,motivo:"globale"}:a.classAUsate+1>e(a.chi)?{ok:!1,motivo:"classA"}:{ok:!0}},i=a=>{if(a.inviata)return"ambiguo";let b=String(j(a.errore)??"").toLowerCase();return b.includes("credential")||b.includes("not configured")||b.includes("non configurato")||b.includes("enotfound")||b.includes("validation")?"annullato":"ambiguo"},j=a=>a instanceof Error?`${a.name} ${a.message}`:String(a??""),k=a=>a.r2Raggiungibile?a.trovato?null===a.trovato.sha256?{azione:"lascia-ambigua",motivo:"oggetto senza checksum: non decidibile"}:a.trovato.sha256===a.sha256Atteso&&a.trovato.peso===a.pesoAtteso?{azione:"conferma"}:{azione:"allarme",motivo:`contenuto diverso da quello atteso (peso ${a.trovato.peso} vs ${a.pesoAtteso})`}:{azione:"lascia-ambigua",motivo:"oggetto non trovato: l'assenza non prova che il PUT non arrivera'"}:{azione:"lascia-ambigua",motivo:"R2 non raggiungibile"},l=8,m=(a,b)=>{if(a>=l)return null;let c=Math.min(1440,15*2**a);return new Date(b.getTime()+6e4*c)},n=a=>{let b=f("sistema")-a.classBUsate;return Math.max(0,Math.min(a.candidate,a.massimoPerCorsa,b))},o=200;class p extends Error{constructor(a,b){super(a,b),this.name="ContabilitaRotta"}}let q=a=>a.reduce((a,b)=>b.conteggiato?a+Math.max(0,b.peso):a,0),r=(a,b,c)=>`thumbs/${a}/${b}.${c}`,s=(a,b,c)=>`assets/${a}/${b}.${c}`,t=(a,b,c)=>`uploads/${a}/${b}.${c}`,u=(a,b)=>`fit-box/${a}/${b}.png`,v=(a,b,c)=>`generate/${a}/${b}.${c}`,w=a=>{let b=a.getUTCFullYear(),c=a.getUTCMonth(),d=new Date(Date.UTC(b,16>a.getUTCDate()?c-1:c,1));return`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}`}},17208:(a,b,c)=>{c.d(b,{Gf:()=>d,h3:()=>i,statoAbbonamento:()=>h,t_:()=>g,we:()=>e});let d=864e5,e=3,f=new Set(["past_due","unpaid","incomplete"]),g=a=>"string"==typeof a&&f.has(a),h=(a,b=Date.now())=>{if(!a?.priceId||!a.currentPeriodEnd)return"scaduto";if(g(a.status)){let c=a.updatedAt?.getTime();return void 0===c?"scaduto":b-c<2592e5?"in-ritardo":"scaduto"}return a.currentPeriodEnd.getTime()+d>b?"attivo":"scaduto"},i=a=>({stato:a,active:"attivo"===a,puoAprire:"scaduto"!==a,puoCreare:"attivo"===a})},22261:(a,b,c)=>{c.d(b,{getDbTx:()=>y});var d=c(96944),e=c(23173),f=c(75010),g=c(36220),h=c(80814),i=c(67857),j=c(59017),k=c(56131),l=c(76232),m=c(83062);class n extends l.XO{constructor(a,b,c,e,f,g,h,i,j,k,l){super({sql:b,params:c},f,g,h),this.client=a,this.params=c,this.logger=e,this.fields=i,this._isResponseInArrayMode=k,this.customResultMapper=l,this.rawQueryConfig={name:j,text:b,types:{getTypeParser:(a,b)=>a===d.gK.builtins.TIMESTAMPTZ||a===d.gK.builtins.TIMESTAMP||a===d.gK.builtins.DATE||a===d.gK.builtins.INTERVAL||1231===a||1115===a||1185===a||1187===a||1182===a?a=>a:d.gK.getTypeParser(a,b)}},this.queryConfig={name:j,text:b,rowMode:"array",types:{getTypeParser:(a,b)=>a===d.gK.builtins.TIMESTAMPTZ||a===d.gK.builtins.TIMESTAMP||a===d.gK.builtins.DATE||a===d.gK.builtins.INTERVAL||1231===a||1115===a||1185===a||1187===a||1182===a?a=>a:d.gK.getTypeParser(a,b)}}}static [e.i]="NeonPreparedQuery";rawQueryConfig;queryConfig;async execute(a={}){let b=(0,m.Ct)(this.params,a);this.logger.logQuery(this.rawQueryConfig.text,b);let{fields:c,client:d,rawQueryConfig:e,queryConfig:f,joinsNotNullableMap:g,customResultMapper:h}=this;if(!c&&!h)return await this.queryWithCache(e.text,b,async()=>await d.query(e,b));let i=await this.queryWithCache(f.text,b,async()=>await d.query(f,b));return h?h(i.rows):i.rows.map(a=>(0,j.a6)(c,a,g))}all(a={}){let b=(0,m.Ct)(this.params,a);return this.logger.logQuery(this.rawQueryConfig.text,b),this.queryWithCache(this.rawQueryConfig.text,b,async()=>await this.client.query(this.rawQueryConfig,b)).then(a=>a.rows)}values(a={}){let b=(0,m.Ct)(this.params,a);return this.logger.logQuery(this.rawQueryConfig.text,b),this.queryWithCache(this.queryConfig.text,b,async()=>await this.client.query(this.queryConfig,b)).then(a=>a.rows)}isResponseInArrayMode(){return this._isResponseInArrayMode}}class o extends l.uC{constructor(a,b,c,d={}){super(b),this.client=a,this.schema=c,this.options=d,this.logger=d.logger??new f.Pv,this.cache=d.cache??new k.Th}static [e.i]="NeonSession";logger;cache;prepareQuery(a,b,c,d,e,f,g){return new n(this.client,a.sql,a.params,this.logger,this.cache,f,g,b,c,d,e)}async query(a,b){return this.logger.logQuery(a,b),await this.client.query({rowMode:"array",text:a,values:b})}async queryObjects(a,b){return this.client.query(a,b)}async count(a){return Number((await this.execute(a)).rows[0].count)}async transaction(a,b={}){let c=this.client instanceof d.bC?new o(await this.client.connect(),this.dialect,this.schema,this.options):this,e=new p(this.dialect,c,this.schema);await e.execute((0,m.ll)`begin ${e.getTransactionConfigSQL(b)}`);try{let b=await a(e);return await e.execute((0,m.ll)`commit`),b}catch(a){throw await e.execute((0,m.ll)`rollback`),a}finally{this.client instanceof d.bC&&c.client.release()}}}class p extends l.yK{static [e.i]="NeonTransaction";async transaction(a){let b=`sp${this.nestedIndex+1}`,c=new p(this.dialect,this.session,this.schema,this.nestedIndex+1);await c.execute(m.ll.raw(`savepoint ${b}`));try{let d=await a(c);return await c.execute(m.ll.raw(`release savepoint ${b}`)),d}catch(a){throw await c.execute(m.ll.raw(`rollback to savepoint ${b}`)),a}}}class q{constructor(a,b,c={}){this.client=a,this.dialect=b,this.options=c}static [e.i]="NeonDriver";createSession(a){return new o(this.client,this.dialect,a,{logger:this.options.logger,cache:this.options.cache})}}class r extends g.p{static [e.i]="NeonServerlessDatabase"}function s(a,b={}){let c,d,e=new h.s({casing:b.casing});if(!0===b.logger?c=new f.w:!1!==b.logger&&(c=b.logger),b.schema){let a=(0,i._k)(b.schema,i.DZ);d={fullSchema:b.schema,schema:a.tables,tableNamesMap:a.tableNamesMap}}let g=new q(a,e,{logger:c,cache:b.cache}).createSession(d),j=new r(e,g,d);return j.$client=a,j.$cache=b.cache,j.$cache&&(j.$cache.invalidate=b.cache?.onMutate),j}function t(...a){if("string"==typeof a[0])return s(new d.bC({connectionString:a[0]}),a[1]);if((0,j.Lq)(a[0])){let{connection:b,client:c,ws:e,...f}=a[0];return(e&&(d.Vz.webSocketConstructor=e),c)?s(c,f):s(new d.bC("string"==typeof b?{connectionString:b}:b),f)}return s(a[0],a[1])}(t||(t={})).mock=function(a){return s({},a)};var u=c(14213);let v=null,w=null,x=async()=>{if(d.Vz.webSocketConstructor)return;if("function"==typeof globalThis.WebSocket){d.Vz.webSocketConstructor=globalThis.WebSocket;return}let a=await import("ws");d.Vz.webSocketConstructor=a.default},y=async()=>w||(await x(),v=new d.bC({connectionString:(0,u.z)(process.env.DATABASE_URL)}),w=t(v))},49396:(a,b,c)=>{c.d(b,{MB:()=>d,eo:()=>f,h9:()=>e});let d=1048576,e=a=>"ultra"===a?0x1900000000:"pro"===a?0x640000000:524288e3,f=(a,b)=>{let c=Number.isFinite(a)?Math.max(0,a):0,d=Number.isFinite(b)&&b>0?b:524288e3,e=Math.min(100,Math.round(c/d*100));return{usato:c,totale:d,perc:e,quasiPieno:e>=80,pieno:c>=d}}},50947:(a,b,c)=>{c.d(b,{Fk:()=>n,Lo:()=>m,Ls:()=>x,NL:()=>w,Y2:()=>z,_D:()=>r,annulla:()=>s,d0:()=>u,prenotaLettura:()=>H,pt:()=>p,scriviSonda:()=>y});var d=c(77598),e=c(83062),f=c(14213),g=c(22261),h=c(94957),i=c(54194),j=c(1294),k=c(87368),l=c(15290);class m extends Error{constructor(a,b,c,d){super(b),this.motivo=a,this.usato=c,this.quota=d,this.name="StorageBloccato"}}let n=a=>(0,d.createHash)("sha256").update(a).digest("hex"),o=()=>(0,l.On)(new Date),p=async()=>{await f.db.execute((0,e.ll)`
    UPDATE "storage_budget"
       SET "class_a_periodo" = 0, "class_b_periodo" = 0, "periodo" = ${o()}
     WHERE "id" = 'globale' AND "periodo" <> ${o()}
  `)},q=async a=>{let b=(0,l.un)(a.peso);return(await (0,g.getDbTx)()).transaction(async c=>{let d=(0,i.R)(await c.execute((0,e.ll)`
        SELECT "byte_confermati","byte_prenotati","class_a_periodo","periodo","scritture_bloccate"
          FROM "storage_budget" WHERE "id" = 'globale'
          FOR UPDATE
      `))[0];if(!d)throw new m("bloccato","Il tetto dello storage non e' inizializzato.");let f=Number(d.class_a_periodo??0);String(d.periodo??"")!==o()&&(await c.execute((0,e.ll)`
        UPDATE "storage_budget"
           SET "class_a_periodo" = 0, "class_b_periodo" = 0, "periodo" = ${o()}
         WHERE "id" = 'globale'
      `),f=0),await c.execute((0,e.ll)`
      INSERT INTO "storage_utente" ("user_id") VALUES (${a.userId})
      ON CONFLICT ("user_id") DO NOTHING
    `);let g=(0,i.R)(await c.execute((0,e.ll)`
        SELECT "byte_confermati","byte_prenotati" FROM "storage_utente"
         WHERE "user_id" = ${a.userId} FOR UPDATE
      `))[0],h=(0,l.VM)({scrittureBloccate:!!(d.scritture_bloccate??!0),globale:{byteConfermati:Number(d.byte_confermati??0),bytePrenotati:Number(d.byte_prenotati??0)},utente:{byteConfermati:Number(g?.byte_confermati??0),bytePrenotati:Number(g?.byte_prenotati??0)},quotaUtente:a.quotaUtente,capacitaTotale:(0,j.kp)(await (0,k.kN)()),pianoRichiedente:a.piano??"gratis",delta:b,classAUsate:f,chi:a.chi});if(!h.ok){let b=Number(g?.byte_confermati??0)+Number(g?.byte_prenotati??0);throw new m(h.motivo,"utente"===h.motivo?"Hai finito lo spazio del tuo piano.":"bloccato"===h.motivo?"I caricamenti sono sospesi per manutenzione: riprova piu' tardi.":"globale"===h.motivo?"Lo spazio condiviso del piano gratuito e' pieno in questo momento.":"Troppe scritture in questo momento: riprova fra qualche minuto.",b,a.quotaUtente)}await c.execute((0,e.ll)`
      UPDATE "storage_budget"
         SET "byte_prenotati" = "byte_prenotati" + ${b},
             "class_a_periodo" = "class_a_periodo" + 1
       WHERE "id" = 'globale'
    `),await c.execute((0,e.ll)`
      UPDATE "storage_utente" SET "byte_prenotati" = "byte_prenotati" + ${b}
       WHERE "user_id" = ${a.userId}
    `);let n=(0,i.R)(await c.execute((0,e.ll)`
        INSERT INTO "storage_reservation"
          ("chiave","user_id","peso_atteso","peso_precedente","delta_prenotato",
           "sha256_atteso","stato","scade_il")
        VALUES (${a.chiave}, ${a.userId}, ${a.peso}, 0, ${b},
                ${a.sha256}, 'prenotato', now() + interval '15 minutes')
        RETURNING "id"
      `))[0],p=String(n?.id??"");if(!p)throw Error("prenotazione senza id");return{id:p,chiave:a.chiave,userId:a.userId,pesoAtteso:a.peso,delta:b,sha256:a.sha256}})},r=async(a,b)=>{let c=await (0,g.getDbTx)();await c.transaction(async c=>{await c.execute((0,e.ll)`SELECT 1 FROM "storage_budget" WHERE "id" = 'globale' FOR UPDATE`);let d=(0,i.R)(await c.execute((0,e.ll)`
        SELECT "chiave","user_id","peso_atteso","delta_prenotato","sha256_atteso","stato"
          FROM "storage_reservation" WHERE "id" = ${a}::uuid FOR UPDATE
      `))[0];if(!d||"prenotato"!==d.stato&&"ambiguo"!==d.stato)return;let f=String(d.chiave),g=String(d.user_id),h=Number(d.peso_atteso),j=Number(d.delta_prenotato);await c.execute((0,e.ll)`SELECT 1 FROM "storage_utente" WHERE "user_id" = ${g} FOR UPDATE`);let k=(0,i.R)(await c.execute((0,e.ll)`SELECT "userId" FROM "user_file" WHERE "chiave" = ${f} FOR UPDATE`))[0];if(k&&String(k.userId)!==g)throw new m("contatore",`Conflitto di proprieta' sulla chiave ${f}: appartiene a un altro utente.`);await c.execute((0,e.ll)`
      UPDATE "storage_reservation" SET "stato" = 'confermato' WHERE "id" = ${a}::uuid
    `),await c.execute((0,e.ll)`
      INSERT INTO "user_file"
        ("chiave","userId","peso","etag","sha256","conteggiato_nel_budget")
      VALUES (${f}, ${g}, ${h}, ${b}, ${String(d.sha256_atteso)}, true)
      ON CONFLICT ("chiave") DO UPDATE
         SET "peso" = EXCLUDED."peso", "etag" = EXCLUDED."etag",
             "sha256" = EXCLUDED."sha256", "conteggiato_nel_budget" = true
       WHERE "user_file"."userId" = EXCLUDED."userId"
    `),await c.execute((0,e.ll)`
      UPDATE "storage_budget"
         SET "byte_prenotati" = "byte_prenotati" - ${j},
             "byte_confermati" = "byte_confermati" + ${h}
       WHERE "id" = 'globale'
    `),await c.execute((0,e.ll)`
      UPDATE "storage_utente"
         SET "byte_prenotati" = "byte_prenotati" - ${j},
             "byte_confermati" = "byte_confermati" + ${h}
       WHERE "user_id" = ${g}
    `)})},s=async a=>{let b=await (0,g.getDbTx)();await b.transaction(async b=>{await b.execute((0,e.ll)`SELECT 1 FROM "storage_budget" WHERE "id" = 'globale' FOR UPDATE`);let c=(0,i.R)(await b.execute((0,e.ll)`
        SELECT "user_id","delta_prenotato" FROM "storage_reservation"
         WHERE "id" = ${a}::uuid
           AND "stato" IN ('prenotato','ambiguo') AND "inviata_il" IS NULL
         FOR UPDATE
      `))[0];if(!c)return;let d=String(c.user_id),f=Number(c.delta_prenotato);await b.execute((0,e.ll)`SELECT 1 FROM "storage_utente" WHERE "user_id" = ${d} FOR UPDATE`),await b.execute((0,e.ll)`
      UPDATE "storage_reservation" SET "stato" = 'annullato' WHERE "id" = ${a}::uuid
    `),await b.execute((0,e.ll)`
      UPDATE "storage_budget" SET "byte_prenotati" = "byte_prenotati" - ${f} WHERE "id" = 'globale'
    `),await b.execute((0,e.ll)`
      UPDATE "storage_utente" SET "byte_prenotati" = "byte_prenotati" - ${f}
       WHERE "user_id" = ${d}
    `)})},t=async a=>{let b=await (0,g.getDbTx)();await b.execute((0,e.ll)`
    UPDATE "storage_reservation" SET "stato" = 'ambiguo'
     WHERE "id" = ${a}::uuid AND "stato" = 'prenotato'
  `)},u=async a=>(await (0,g.getDbTx)()).transaction(async b=>{await b.execute((0,e.ll)`SELECT 1 FROM "storage_budget" WHERE "id" = 'globale' FOR UPDATE`);let c=(0,i.R)(await b.execute((0,e.ll)`
        SELECT "userId","peso","conteggiato_nel_budget" FROM "user_file"
         WHERE "chiave" = ${a} FOR UPDATE
      `))[0];if(!c)return!1;let d=String(c.userId);await b.execute((0,e.ll)`SELECT 1 FROM "storage_utente" WHERE "user_id" = ${d} FOR UPDATE`);let f=(0,i.R)(await b.execute((0,e.ll)`
        DELETE FROM "user_file" WHERE "chiave" = ${a}
        RETURNING "peso","conteggiato_nel_budget"
      `));if(!f.length)return!1;let g=(0,l.q$)(f.map(a=>({peso:Number(a.peso??0),conteggiato:!!a.conteggiato_nel_budget})));if(0===g)return!0;try{await b.execute((0,e.ll)`
        UPDATE "storage_budget" SET "byte_confermati" = "byte_confermati" - ${g}
         WHERE "id" = 'globale'
      `),await b.execute((0,e.ll)`
        UPDATE "storage_utente" SET "byte_confermati" = "byte_confermati" - ${g}
         WHERE "user_id" = ${d}
      `)}catch(b){throw new l.xU(`Cancellando ${a} il contatore andrebbe sotto zero (-${g}): la contabilita' e' rotta e serve una riconciliazione.`,{cause:b})}return!0}),v=async a=>{let b=(0,i.R)(await f.db.execute((0,e.ll)`
      SELECT "id","user_id","peso_atteso","delta_prenotato","sha256_atteso"
        FROM "storage_reservation"
       WHERE "chiave" = ${a.chiave} AND "stato" IN ('prenotato','ambiguo')
       LIMIT 1
    `))[0];if(b){if(String(b.user_id)!==a.userId)throw new m("contatore","Quella chiave appartiene a un altro utente.");if(String(b.sha256_atteso)!==a.sha256)throw new m("contatore","Su quella chiave c'e' una scrittura in sospeso con un contenuto diverso.");return{id:String(b.id),chiave:a.chiave,userId:a.userId,pesoAtteso:Number(b.peso_atteso),delta:Number(b.delta_prenotato),sha256:a.sha256}}try{return await q(a)}catch(b){if(b instanceof m)throw b;let a=b instanceof Error?b.message.toLowerCase():"";if(a.includes("una_prenotazione_viva_per_chiave")||a.includes("duplicate key"))throw new m("contatore","Un'altra scrittura sullo stesso file e' in corso: riprova fra qualche secondo.");throw b}},w=async a=>{try{let b=(0,i.R)(await f.db.execute((0,e.ll)`
        SELECT "chiave" FROM "user_file"
         WHERE "chiave" LIKE ${`${a.prefisso}%`}
           AND "chiave" <> ${a.chiaveDaTenere}
           AND "userId" = ${a.userId}
         LIMIT 200
      `));if(!b.length)return 0;let c=(0,h.getStorage)(),d=0;for(let a of b){let b=String(a.chiave);try{await c.delete(b),await u(b),d+=1}catch{}}return d}catch(a){return console.error("[tieniSoloUltima] pulizia fallita:",a instanceof Error?a.message:a),0}},x=async a=>{let b=n(a.dati),c=a.chi??"utente";if(!(0,h.getStorage)().isConfigured())throw new m("contatore","Lo spazio non e' configurato: nessuna scrittura.");let d=(0,i.R)(await f.db.execute((0,e.ll)`
      SELECT "userId","peso" FROM "user_file" WHERE "chiave" = ${a.chiave}
    `))[0];if(d){if(String(d.userId)!==a.userId)throw new m("contatore","Quella chiave appartiene a un altro utente.");return{url:(0,h.getStorage)().publicUrl(a.chiave),chiave:a.chiave,saltato:!0}}let g=await v({chiave:a.chiave,userId:a.userId,peso:a.dati.byteLength,sha256:b,quotaUtente:a.quotaUtente,piano:a.piano,chi:c}),j=!1;try{await f.db.execute((0,e.ll)`
      UPDATE "storage_reservation" SET "inviata_il" = now() WHERE "id" = ${g.id}::uuid
    `),j=!0;let c=await (0,h.getStorage)().put(a.chiave,a.dati,{contentType:a.contentType,cacheControl:"public, max-age=31536000, immutable",metadata:{sha256:b}});return await r(g.id,c.etag??null),{url:c.url,chiave:a.chiave,saltato:!1}}catch(a){throw"annullato"===(0,l.L4)({inviata:j,errore:a})?await s(g.id):await t(g.id),a}},y=async(a,b,c="text/plain")=>{let d=await f.db.execute((0,e.ll)`
    UPDATE "storage_budget"
       SET "class_a_periodo" = "class_a_periodo" + 1
     WHERE "id" = 'globale'
       AND "scritture_bloccate" = false
       AND "class_a_periodo" + 1 <= ${(0,l.Wm)("sistema")}
    RETURNING "scritture_bloccate"
  `);if(0===(0,i.R)(d).length)throw new m("bloccato","Le scritture sono chiuse (o il budget e' esaurito): la sonda non ha scritto.");await (0,h.getStorage)().put(a,b,{contentType:c,cacheControl:"no-store"})},z=async(a="sistema")=>{await p();let b=await f.db.execute((0,e.ll)`
    UPDATE "storage_budget"
       SET "class_a_periodo" = "class_a_periodo" + 1
     WHERE "id" = 'globale' AND "class_a_periodo" + 1 <= ${(0,l.Wm)(a)}
    RETURNING "id"
  `);if(0===(0,i.R)(b).length)throw new m("classA","Gli elenchi sono temporaneamente sospesi.")},A=[5,20,100],B=0,C=0,D="",E=0,F="classB",G=0,H=async(a="utente")=>{let b,c=o();if(D!==c&&(C=0,B=0,G=0,D=c),C>0){C-=1;return}if(Date.now()<E)throw new m(F,"classB"===F?"Le letture sono temporaneamente sospese.":"Il contatore delle letture non risponde: riprova fra pochi secondi.");let d=A[Math.min(B,A.length-1)];try{await p(),b=(0,i.R)(await f.db.execute((0,e.ll)`
        UPDATE "storage_budget"
           SET "class_b_periodo" = "class_b_periodo" + ${d}
         WHERE "id" = 'globale'
           AND "class_b_periodo" + ${d} <= ${(0,l.b7)(a)}
        RETURNING "id"
      `))}catch(a){if(G>0){G-=1;return}throw E=Date.now()+2e3,F="contatore-irraggiungibile",new m("contatore-irraggiungibile",`Il contatore delle letture non risponde: ${a instanceof Error?a.message.slice(0,120):"errore"}`)}if(0===b.length)throw E=Date.now()+6e4,F="classB",new m("classB","Le letture sono temporaneamente sospese.");let g=Math.min(Math.max(1,Math.floor(d/5)),20-G);G+=g,C=d-1-g,B+=1}},54194:(a,b,c)=>{c.d(b,{R:()=>d});let d=a=>Array.isArray(a)?a:a?.rows??[]},87368:(a,b,c)=>{c.d(b,{Om:()=>j,kN:()=>l});var d=c(83062),e=c(14213),f=c(54194),g=c(84876),h=c(17208);let i=null,j=()=>{i=null},k=async a=>{let b=await e.db.execute((0,d.ll)`
    SELECT DISTINCT ON ("userId")
           "userId", "priceId", "status", "currentPeriodEnd", "updatedAt"
      FROM "subscription"
     ORDER BY "userId", "updatedAt" DESC NULLS LAST
  `);return((a,b,c)=>{let d=new Map;for(let b of a){if(!b?.userId)continue;let a=d.get(b.userId),c=b.updatedAt?.getTime()??0,e=a?.updatedAt?.getTime()??-1;(!a||c>=e)&&d.set(b.userId,b)}let e=0,f=0;for(let a of d.values()){if("attivo"!==(0,h.statoAbbonamento)({priceId:a.priceId,currentPeriodEnd:a.currentPeriodEnd,status:a.status,updatedAt:a.updatedAt},c))continue;let d=(0,g.OI)(b,a.priceId);"ultra"===d?f+=1:"pro"===d&&(e+=1)}return{pro:e,ultra:f}})((0,f.R)(b).map(a=>({userId:String(a.userId??""),priceId:a.priceId?String(a.priceId):null,status:a.status?String(a.status):null,currentPeriodEnd:a.currentPeriodEnd?new Date(String(a.currentPeriodEnd)):null,updatedAt:a.updatedAt?new Date(String(a.updatedAt)):null})),process.env,a)},l=async(a=Date.now())=>{if(i&&a-i.quando<3e4)return i.dati;try{let b=await k(a);return i={quando:a,dati:b},b}catch(a){return console.error("[capacita] conteggio abbonati fallito, resto al bacino gratuito",a),{pro:0,ultra:0}}}}};