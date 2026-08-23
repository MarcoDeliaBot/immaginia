"use strict";exports.id=2663,exports.ids=[2663],exports.modules={5381:(a,b,c)=>{c.d(b,{EM:()=>d,KA:()=>s,KY:()=>p,P$:()=>q,R3:()=>t,ZH:()=>g,kc:()=>e,mn:()=>o,s9:()=>r,xz:()=>j});let d={home:{label:"Homepage",path:"/"},modelli:{label:"Modelli",path:"/modelli"},prezzi:{label:"Prezzi",path:"/prezzi"},collage:{label:"Collage",path:"/collage"},diagrammi:{label:"Diagrammi",path:"/diagrammi"},"immaginia-vs-canva":{label:"Immaginia vs Canva",path:"/immaginia-vs-canva"},sottotitoli:{label:"Sottotitoli",path:"/sottotitoli"},"rimuovi-sfondo":{label:"Rimuovi sfondo",path:"/rimuovi-sfondo"},prova:{label:"Prova",path:"/prova"},beta:{label:"Beta",path:"/beta"},changelog:{label:"Novit\xe0",path:"/changelog"}},e=a=>Object.prototype.hasOwnProperty.call(d,a),f=["home"],g=a=>f.includes(a),h=[{id:"hero",label:"Apertura (titolo grande)"},{id:"gratis",label:"Le tre funzioni gratuite"},{id:"how",label:"Come funziona"},{id:"prezzi",label:"Gratis e Pro"},{id:"close",label:"Chiusura (invito finale)"}],i=[{id:"hero",label:"Apertura (titolo e sommario)"}],j={home:h,modelli:i,prezzi:i,collage:i,diagrammi:i,"immaginia-vs-canva":i,sottotitoli:i,"rimuovi-sfondo":i,prova:i,beta:i,changelog:i},k={accent:"#7C3AED",background:"#FFFFFF",radius:16,density:"normale"},l=/^#[0-9a-f]{6}$/i,m=(a,b)=>String(a??"").replace(/[\x00-\x1F\x7F]/g," ").replace(/\s+/g," ").trim().slice(0,b),n=(a,b)=>{let c=a??{};return{id:m(c.id,40)||`blocco-${b+1}`,heading:m(c.heading,120),body:m(c.body,600),ctaLabel:m(c.ctaLabel,40)||void 0,ctaHref:(a=>{let b=m(a,200);if(b&&!(!b.startsWith("/")||b.startsWith("//")))return b})(c.ctaHref),image:(a=>{let b=m(a,500);if(b&&(b.startsWith("/")&&!b.startsWith("//")||/^https:\/\/[^\s"']+$/i.test(b)))return b})(c.image),visible:!1!==c.visible}},o=(a,b)=>{let c=a??{},d=Array.isArray(c.blocks)?c.blocks:[],e=!b||g(b)?(a=>{let b=a??{},c=b.density;return{accent:l.test(String(b.accent))?String(b.accent):k.accent,background:l.test(String(b.background))?String(b.background):k.background,radius:((a,b,c,d)=>{let e=Number(a);return Number.isFinite(e)?Math.min(32,Math.max(0,Math.round(e))):d})(b.radius,0,0,k.radius),density:"compatta"===c||"ariosa"===c||"normale"===c?c:k.density}})(c.theme):void 0;return{blocks:d.slice(0,12).map(n),...e?{theme:e}:{},sections:((a,b)=>{if(!a||"object"!=typeof a)return;let c={};for(let d of b?j[b]??i:h){let b=a[d.id];if(!b||"object"!=typeof b)continue;let e=String(b.heading??"").slice(0,200).trim(),f=String(b.body??"").slice(0,900).trim();(e||f)&&(c[d.id]={heading:e,body:f})}return Object.keys(c).length?c:void 0})(c.sections,b)}},p=a=>!1!==a.visible&&!!((a.heading??"").trim()||(a.body??"").trim()),q="serve almeno una sezione visibile o una riscrittura",r=a=>a.blocks.some(p)||!!a.sections,s=(a,b)=>{if("string"!=typeof a||!a.trim())return null;try{let c=JSON.parse(a),d=o(c,b);return r(d)?d:null}catch{return null}},t=a=>{let b="compatta"===a.density?.9:"ariosa"===a.density?1.15:1;return{"--page-accent":a.accent,"--page-background":a.background,"--page-radius":`${a.radius}px`,"--page-scale":String(b)}}},92663:(a,b,c)=>{c.d(b,{tD:()=>n,pP:()=>m,nj:()=>l,i2:()=>o});var d=c(86776),e=c(14213),f=c(17344),g=c(83062),h=c(54194),i=c(5381);let j="contenuto-pagine",k=(({esegui:a,inTransazione:b,invalida:c,segnala:d=(a,b)=>console.error(a,b)})=>({async leggiPubblicato(b){try{let c=await a((0,g.ll)`
        SELECT "content" FROM "page_content"
        WHERE "page" = ${b}
        ORDER BY "createdAt" DESC, "id" DESC
        LIMIT 1
      `);return(0,i.KA)((0,h.R)(c)[0]?.content,b)}catch{return null}},async revisione(b){try{let c=await a((0,g.ll)`
        SELECT "id" FROM "page_content"
        WHERE "page" = ${b}
        ORDER BY "createdAt" DESC, "id" DESC
        LIMIT 1
      `),d=(0,h.R)(c)[0]?.id;return null==d?null:String(d)}catch{return null}},async leggiPerPannello(b){try{let c=await a((0,g.ll)`
        SELECT "id", "content" FROM "page_content"
        WHERE "page" = ${b}
        ORDER BY "createdAt" DESC, "id" DESC
        LIMIT 1
      `),d=(0,h.R)(c)[0];if(!d)return{content:null,revisione:null};return{content:(0,i.KA)(d.content,b),revisione:null==d.id?null:String(d.id)}}catch{return{content:null,revisione:null}}},async cronologia(b,c=10){try{let d=await a((0,g.ll)`
        SELECT "id", "page", "content", "authorId",
               to_char("createdAt", 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt"
        FROM "page_content"
        WHERE "page" = ${b}
        ORDER BY "createdAt" DESC
        LIMIT ${c}
      `);return(0,h.R)(d).flatMap(a=>{let c=(0,i.KA)(a.content,b);return c?[{id:String(a.id),page:b,content:c,authorId:a.authorId??null,createdAt:String(a.createdAt??"")}]:[]})}catch{return[]}},async salva({page:a,content:e,authorId:f,revisioneAttesa:j}){let k=(0,i.mn)(e,a);if(!(0,i.s9)(k))return{ok:!1,error:i.P$};let l=crypto.randomUUID();try{if(!await b(async b=>{await b((0,g.ll)`
          SELECT pg_advisory_xact_lock(hashtextextended(${`page-content:${a}`}, 0))
        `);let c=await b((0,g.ll)`
          INSERT INTO "page_content" ("id", "page", "content", "authorId")
          SELECT ${l}, ${a}, ${JSON.stringify(k)}, ${f}
          WHERE (
            SELECT "id" FROM "page_content"
            WHERE "page" = ${a}
            ORDER BY "createdAt" DESC, "id" DESC
            LIMIT 1
          ) IS NOT DISTINCT FROM ${j}
          RETURNING "id"
        `);return(0,h.R)(c).length>0}))return{ok:!1,error:"qualcun altro ha pubblicato nel frattempo: ricarica la pagina e riprova",conflitto:!0};try{c()}catch(a){d("[contenuto-pagine] pubblicato, ma la cache non si \xe8 invalidata: il sito pubblico resta indietro fino alla scadenza",a)}return{ok:!0,revisione:l}}catch{return{ok:!1,error:"non \xe8 stato possibile salvare: il database non ha risposto (tabella non migrata, o connessione non disponibile)"}}}}))({esegui:a=>e.db.execute(a),inTransazione:async a=>{let{getDbTx:b}=await c.e(2261).then(c.bind(c,22261));return(await b()).transaction(b=>a(a=>b.execute(a)))},invalida:()=>(0,d.revalidateTag)(j)}),l=(0,f.ev)("contenuto-pagina",k.leggiPubblicato,{tags:[j]});k.revisione;let m=k.leggiPerPannello,n=k.cronologia,o=k.salva}};