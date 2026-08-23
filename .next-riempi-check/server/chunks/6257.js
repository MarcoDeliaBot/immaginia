"use strict";exports.id=6257,exports.ids=[6257],exports.modules={46257:(a,b,c)=>{c.d(b,{GA:()=>z,KR:()=>C,Lk:()=>x,T_:()=>A,VK:()=>w,Yt:()=>y,jw:()=>v,x7:()=>B});var d=c(83062),e=c(14213);let f=!1,g=null,h=!1,i=null,j=!1,k=null,l=!1,m=null,n=!1,o=null,p=!1,q=null,r=!1,s=null,t=!1,u=null,v=async()=>{if(!f){if(g)return g;g=(async()=>{await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "ticket" (
        "id" text PRIMARY KEY, "userId" text, "email" text,
        "subject" text NOT NULL, "category" text NOT NULL DEFAULT 'altro',
        "status" text NOT NULL DEFAULT 'aperto',
        "priority" text NOT NULL DEFAULT 'media', "assigneeId" text,
        "source" text NOT NULL DEFAULT 'supporto', "refId" text,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "ticket_message" (
        "id" text PRIMARY KEY, "ticketId" text NOT NULL, "authorId" text,
        "fromAdmin" boolean NOT NULL DEFAULT false, "text" text NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "ticket_user_idx" ON "ticket" ("userId", "updatedAt")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "ticket_queue_idx" ON "ticket" ("status", "priority", "updatedAt")`),await e.db.execute((0,d.ll)`CREATE UNIQUE INDEX IF NOT EXISTS "ticket_source_unique" ON "ticket" ("source", "refId")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "ticket_message_idx" ON "ticket_message" ("ticketId", "createdAt")`),await e.db.execute((0,d.ll)`ALTER TABLE "ticket" ADD COLUMN IF NOT EXISTS "roadmapPublic" boolean NOT NULL DEFAULT false`),await e.db.execute((0,d.ll)`ALTER TABLE "ticket" ADD COLUMN IF NOT EXISTS "roadmapStatus" text`),await e.db.execute((0,d.ll)`ALTER TABLE "ticket" ADD COLUMN IF NOT EXISTS "roadmapTitolo" text`),await e.db.execute((0,d.ll)`ALTER TABLE "ticket_message" ADD COLUMN IF NOT EXISTS "bozza" boolean NOT NULL DEFAULT false`),await e.db.execute((0,d.ll)`ALTER TABLE "ticket_message" ADD COLUMN IF NOT EXISTS "bozzaDi" text`),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "ticket_event" (
        "seq" bigserial PRIMARY KEY,
        "ticketId" text NOT NULL,
        "tipo" text NOT NULL,
        "actorId" text,
        "motivo" text,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`
      ALTER TABLE "ticket_event" ADD COLUMN IF NOT EXISTS "seq" bigserial
    `),await e.db.execute((0,d.ll)`
      CREATE INDEX IF NOT EXISTS "ticket_event_ticket_idx"
        ON "ticket_event" ("ticketId", "seq")
    `),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "ticket_feedback" (
        "ticketId" text PRIMARY KEY,
        "userId" text NOT NULL,
        "voto" text,
        "commento" text,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`
      CREATE INDEX IF NOT EXISTS "ticket_feedback_user_idx"
        ON "ticket_feedback" ("userId", "createdAt")
    `),f=!0})();try{await g}finally{g=null}}},w=async()=>{if(!h){if(i)return i;i=(async()=>{await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "project_share_link" (
        "id" text PRIMARY KEY, "projectId" text NOT NULL, "userId" text NOT NULL,
        "tokenHash" text NOT NULL UNIQUE, "role" text NOT NULL DEFAULT 'commenter',
        "expiresAt" timestamp NOT NULL, "revokedAt" timestamp,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "project_share_project_idx" ON "project_share_link" ("projectId", "createdAt")`),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "review_comment" (
        "id" text PRIMARY KEY, "projectId" text NOT NULL, "shareId" text NOT NULL,
        "authorId" text, "guestName" text, "text" text NOT NULL,
        "x" integer, "y" integer, "pageId" text, "elementId" text,
        "status" text NOT NULL DEFAULT 'open',
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "review_comment_project_idx" ON "review_comment" ("projectId", "createdAt")`),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "project_review_state" (
        "projectId" text PRIMARY KEY, "status" text NOT NULL DEFAULT 'draft',
        "actorName" text, "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "project_version" (
        "id" text PRIMARY KEY, "projectId" text NOT NULL, "userId" text NOT NULL,
        "name" text NOT NULL, "json" text NOT NULL, "width" integer NOT NULL,
        "height" integer NOT NULL, "thumbnailUrl" text,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "project_version_idx" ON "project_version" ("projectId", "createdAt")`),h=!0})();try{await i}finally{i=null}}},x=async()=>{if(!j){if(k)return k;k=(async()=>{await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "user_safety" (
        "id" text PRIMARY KEY, "userId" text NOT NULL,
        "targetUserId" text NOT NULL, "kind" text NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE UNIQUE INDEX IF NOT EXISTS "user_safety_unique" ON "user_safety" ("userId", "targetUserId", "kind")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "user_safety_target_idx" ON "user_safety" ("targetUserId", "kind")`),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "social_report" (
        "id" text PRIMARY KEY, "reporterId" text NOT NULL,
        "targetType" text NOT NULL, "targetId" text NOT NULL,
        "reason" text NOT NULL, "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE UNIQUE INDEX IF NOT EXISTS "social_report_unique" ON "social_report" ("reporterId", "targetType", "targetId")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "social_report_target_idx" ON "social_report" ("targetType", "targetId")`),j=!0})();try{await k}finally{k=null}}},y=async()=>{if(!l){if(m)return m;m=(async()=>{await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "richiesta_contatto" (
        "id" text PRIMARY KEY,
        "mittenteId" text NOT NULL,
        "destinatarioId" text NOT NULL,
        "motivo" text NOT NULL,
        "messaggio" text NOT NULL,
        "stato" text NOT NULL DEFAULT 'in_attesa',
        "letta" boolean NOT NULL DEFAULT false,
        "impronta" text NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "richiesta_contatto_destinatario_idx" ON "richiesta_contatto" ("destinatarioId", "createdAt")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "richiesta_contatto_mittente_idx" ON "richiesta_contatto" ("mittenteId", "createdAt")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "richiesta_contatto_impronta_idx" ON "richiesta_contatto" ("mittenteId", "impronta")`),await e.db.execute((0,d.ll)`
      CREATE UNIQUE INDEX IF NOT EXISTS "richiesta_contatto_aperta_unica"
      ON "richiesta_contatto" ("mittenteId", "destinatarioId")
      WHERE "stato" = 'in_attesa'
    `),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "user_safety" (
        "id" text PRIMARY KEY, "userId" text NOT NULL,
        "targetUserId" text NOT NULL, "kind" text NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "preferenza_utente" (
        "userId" text NOT NULL,
        "chiave" text NOT NULL,
        "valore" text NOT NULL,
        "updatedAt" timestamp NOT NULL DEFAULT now(),
        PRIMARY KEY ("userId", "chiave")
      )
    `),l=!0})();try{await m}finally{m=null}}},z=async()=>{if(!n){if(o)return o;o=(async()=>{await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "api_token" (
        "id" text PRIMARY KEY, "userId" text NOT NULL,
        "name" text NOT NULL, "prefix" text NOT NULL,
        "tokenHash" text NOT NULL UNIQUE, "scopes" text NOT NULL,
        "expiresAt" timestamp NOT NULL, "lastUsedAt" timestamp,
        "revokedAt" timestamp, "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "api_token_user_idx" ON "api_token" ("userId", "createdAt")`),await e.db.execute((0,d.ll)`CREATE UNIQUE INDEX IF NOT EXISTS "api_token_hash_unique" ON "api_token" ("tokenHash")`),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "project_command_queue" (
        "id" text PRIMARY KEY, "projectId" text NOT NULL,
        "userId" text NOT NULL, "tokenId" text, "batch" text NOT NULL,
        "status" text NOT NULL DEFAULT 'pending', "result" text,
        "claimedBy" text, "attempts" integer NOT NULL DEFAULT 0,
        "claimedAt" timestamp, "completedAt" timestamp,
        "expiresAt" timestamp NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "project_command_pending_idx" ON "project_command_queue" ("userId", "projectId", "status", "createdAt")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "project_command_token_idx" ON "project_command_queue" ("tokenId", "createdAt")`),n=!0})();try{await o}finally{o=null}}},A=async()=>{if(!t){if(u)return u;u=(async()=>{await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "oauth_client" (
        "id" text PRIMARY KEY, "name" text NOT NULL, "secretHash" text,
        "redirectUris" text NOT NULL, "scopes" text NOT NULL,
        "tokenEndpointAuthMethod" text NOT NULL DEFAULT 'none',
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "lastUsedAt" timestamp
      )
    `),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "oauth_client_created_idx" ON "oauth_client" ("createdAt")`),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "oauth_code" (
        "id" text PRIMARY KEY, "codeHash" text NOT NULL,
        "clientId" text NOT NULL, "userId" text NOT NULL,
        "redirectUri" text NOT NULL, "scopes" text NOT NULL,
        "codeChallenge" text NOT NULL, "codeChallengeMethod" text NOT NULL,
        "resource" text, "expiresAt" timestamp NOT NULL,
        "usedAt" timestamp, "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE UNIQUE INDEX IF NOT EXISTS "oauth_code_hash_unique" ON "oauth_code" ("codeHash")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "oauth_code_expiry_idx" ON "oauth_code" ("expiresAt")`),await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "oauth_token" (
        "id" text PRIMARY KEY, "kind" text NOT NULL,
        "tokenHash" text NOT NULL, "clientId" text NOT NULL,
        "userId" text NOT NULL, "scopes" text NOT NULL, "resource" text,
        "codeId" text, "replacedBy" text,
        "expiresAt" timestamp NOT NULL, "revokedAt" timestamp,
        "lastUsedAt" timestamp,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE UNIQUE INDEX IF NOT EXISTS "oauth_token_hash_unique" ON "oauth_token" ("tokenHash")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "oauth_token_owner_idx" ON "oauth_token" ("userId", "clientId", "kind")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "oauth_token_code_idx" ON "oauth_token" ("codeId")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "oauth_token_expiry_idx" ON "oauth_token" ("expiresAt")`),t=!0})();try{await u}finally{u=null}}},B=async()=>{if(!r){if(s)return s;s=(async()=>{await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "product_event" (
        "id" text PRIMARY KEY, "userId" text, "anonymousId" text,
        "sessionId" text NOT NULL, "name" text NOT NULL,
        "entityType" text, "entityId" text, "source" text,
        "rankingVersion" text, "position" integer, "properties" text,
        "occurredAt" timestamp NOT NULL DEFAULT now()
      )
    `),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "product_event_name_time_idx" ON "product_event" ("name", "occurredAt")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "product_event_user_time_idx" ON "product_event" ("userId", "occurredAt")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "product_event_anon_time_idx" ON "product_event" ("anonymousId", "occurredAt")`),await e.db.execute((0,d.ll)`CREATE INDEX IF NOT EXISTS "product_event_entity_time_idx" ON "product_event" ("entityType", "entityId", "occurredAt")`),r=!0})();try{await s}finally{s=null}}},C=async()=>{if(!p){if(q)return q;q=(async()=>{await e.db.execute((0,d.ll)`
      CREATE TABLE IF NOT EXISTS "feed_scorsa" (
        "id" text PRIMARY KEY,
        "semePseudonimo" text NOT NULL,
        "sort" text NOT NULL,
        "limite" integer NOT NULL,
        "improntaFiltri" text NOT NULL,
        "epoca" integer NOT NULL,
        "versione" text NOT NULL,
        "istante" timestamp NOT NULL,
        "ordine" text NOT NULL,
        "creatoIl" timestamp NOT NULL DEFAULT now(),
        "scadeIl" timestamp NOT NULL
      )
    `),await e.db.execute((0,d.ll)`
      CREATE INDEX IF NOT EXISTS "feed_scorsa_scadenza_idx"
        ON "feed_scorsa" ("scadeIl")
    `),p=!0})();try{await q}finally{q=null}}}}};