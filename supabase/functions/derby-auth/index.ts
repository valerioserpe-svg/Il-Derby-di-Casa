import { createClient } from "npm:@supabase/supabase-js@2";
import { canCloseSupercoppa } from "./competition.ts";

const ROOM = "derby-casa-2627";
const SESSION_SECONDS = 12 * 60 * 60;
const PRODUCTION_ORIGIN = "https://valerioserpe-svg.github.io";
const TEST_ORIGIN = "https://il-derby-di-casa-test.netlify.app";
const corsHeaders = (origin: string | null) => ({
  // Consenti l'origine GitHub Pages e la Netlify di test; fail closed sugli altri domini.
  "Access-Control-Allow-Origin": origin === PRODUCTION_ORIGIN || origin === TEST_ORIGIN
      ? origin : PRODUCTION_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
type Participant = "v" | "c";
type Claims = { room: string; role: "player" | "admin"; participant: Participant | null; exp: number };
const reply = (data: unknown, status = 200, origin: string | null = null) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders(origin), "Content-Type": "application/json" } });
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
async function key(secret: string) { return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); }
async function sign(secret: string, role: "player" | "admin", participant: Participant | null) {
  const payload = b64(new TextEncoder().encode(JSON.stringify({ room: ROOM, role, participant, exp: Math.floor(Date.now()/1000)+SESSION_SECONDS })));
  const sig = await crypto.subtle.sign("HMAC", await key(secret), new TextEncoder().encode(payload));
  return payload + "." + b64(new Uint8Array(sig));
}
async function claims(token: string, secret: string): Promise<Claims | null> {
  try {
    const [payload, signature, extra] = token.split(".");
    if (!payload || !signature || extra) return null;
    if (!await crypto.subtle.verify("HMAC", await key(secret), unb64(signature), new TextEncoder().encode(payload))) return null;
    const p = JSON.parse(new TextDecoder().decode(unb64(payload)));
    if (p.room !== ROOM || !Number.isFinite(p.exp) || p.exp <= Date.now()/1000) return null;
    return { room: ROOM, role: p.role === "admin" ? "admin" : "player", participant: p.participant === "v" || p.participant === "c" ? p.participant : null, exp: p.exp };
  } catch { return null; }
}
const participant = (x: unknown): x is Participant => x === "v" || x === "c";
const validPick = (x: unknown) => x === "1" || x === "X" || x === "2";
const validScore = (x: unknown) => x !== "" && x !== null && x !== undefined && Number.isInteger(Number(x)) && Number(x) >= 0;
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? "") === JSON.stringify(b ?? "");
function kickoff(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const m = /(\d{1,2})\/(\d{1,2})\s+(\d{1,2})[:.](\d{2})/.exec(value);
  if (!m) return null;
  const [day, month, hour, minute] = m.slice(1).map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
  const year = month >= 7 ? 2026 : 2027;
  const wanted = Date.UTC(year, month-1, day, hour, minute);
  let candidate = wanted;
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone:"Europe/Rome", year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23" });
  for (let i=0;i<3;i++) {
    const p = Object.fromEntries(fmt.formatToParts(new Date(candidate)).filter(x=>x.type!=="literal").map(x=>[x.type,Number(x.value)]));
    candidate += wanted - Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute);
  }
  const p = Object.fromEntries(fmt.formatToParts(new Date(candidate)).filter(x=>x.type!=="literal").map(x=>[x.type,Number(x.value)]));
  return p.year===year && p.month===month && p.day===day && p.hour===hour && p.minute===minute ? candidate : null;
}
async function cas(db: any, current: any, data: any) {
  const { data: row, error } = await db.from("derby_state").update({ data, updated_at:new Date().toISOString() })
    .eq("room_code", ROOM).eq("updated_at", current.updated_at).select("updated_at").maybeSingle();
  if (error) throw error;
  return Boolean(row);
}
function matchById(data: any, id: unknown) {
  return Array.isArray(data?.md16) ? data.md16.find((m:any)=>String(m.id)===String(id)) : null;
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  const respond = (data: unknown, status = 200) => reply(data, status, origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers:corsHeaders(origin) });
  if (req.method !== "POST") return respond({ error:"Metodo non consentito" },405);
  try {
    const secret=Deno.env.get("DERBY_SESSION_SECRET"), url=Deno.env.get("SUPABASE_URL");
    // Prefer the managed Supabase secret-key dictionary; legacy fallback keeps older projects working.
    let service = "";
    try {
      const secretKeys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
      service = typeof secretKeys.default === "string" ? secretKeys.default : "";
    } catch { /* malformed key dictionary: try the legacy variable */ }
    service = service || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!secret || !url || !service) return respond({error:"Configurazione server incompleta"},500);
    const body=await req.json();
    if (body.action==="login") {
      const expected=Deno.env.get("DERBY_ACCESS_CODE");
      if (!expected) return respond({error:"Accesso condiviso non configurato"},503);
      if (typeof body.code!=="string" || body.code!==expected) return respond({error:"Codice di accesso non valido"},401);
      return respond({token:await sign(secret,"player",null),expires_in:SESSION_SECONDS});
    }
    if (body.action==="participant_login") {
      if (!participant(body.participant) || typeof body.code!=="string") return respond({error:"Credenziali non valide"},400);
      const env=body.participant==="v" ? "DERBY_VALERIO_CODE" : "DERBY_CLARISSA_CODE";
      const expected=Deno.env.get(env);
      if (!expected) return respond({error:"Accesso personale non configurato"},503);
      if (body.code!==expected) return respond({error:"Codice personale non valido"},401);
      return respond({token:await sign(secret,"player",body.participant),participant:body.participant,expires_in:SESSION_SECONDS});
    }
    if (body.action==="admin_login") {
      const expected=Deno.env.get("DERBY_ADMIN_CODE");
      if (!expected) return respond({error:"Accesso amministratore non configurato"},503);
      if (typeof body.code!=="string" || body.code!==expected) return respond({error:"Codice amministratore non valido"},401);
      return respond({token:await sign(secret,"admin",null),role:"admin",expires_in:SESSION_SECONDS});
    }
    const auth=req.headers.get("Authorization")||"";
    const token=auth.startsWith("Bearer ")?auth.slice(7):"";
    const who=await claims(token,secret);
    if (!who) return respond({error:"Sessione non valida o scaduta"},401);
    if (body.room_code!==ROOM) return respond({error:"Room non autorizzata"},403);
    const db=createClient(url,service,{auth:{persistSession:false}});
    if (body.action==="get") {
      const {data,error}=await db.from("derby_state").select("data,updated_at").eq("room_code",ROOM).maybeSingle();
      if(error) throw error;
      return respond({data});
    }
    if (body.action==="use_volante") {
      if (!participant(who.participant) || body.participant!==who.participant || !validPick(body.pick)) return respond({error:"Autenticazione personale o segno non valido"},403);
      const {data:current,error}=await db.from("derby_state").select("data,updated_at").eq("room_code",ROOM).maybeSingle();
      if(error) throw error;
      if(!current?.data) return respond({error:"Nessuna giornata attiva"},404);
      const state=structuredClone(current.data), match=matchById(state,body.match_id);
      if(!match) return respond({error:"Partita non trovata"},404);
      const start=kickoff(match.time);
      if(start===null || Date.now()<start || (validScore(match.rh)&&validScore(match.ra))) return respond({error:"Il bonus è disponibile soltanto durante una partita iniziata e non terminata"},423);
      const volante=state.volante?.day===state.md ? state.volante : {day:state.md,uses:{v:[],c:[]}};
      for(const p of ["v","c"]) if(!Array.isArray(volante.uses[p])) volante.uses[p]=[];
      const uses=volante.uses[who.participant];
      if(uses.length>=2 || uses.some((x:any)=>String(x.matchId)===String(match.id))) return respond({error:"Utilizzi esauriti o già usati su questa partita"},409);
      const entry={id:crypto.randomUUID(),matchId:match.id,pick:body.pick,usedAt:new Date().toISOString(),participant:who.participant};
      uses.push(entry); state.volante=volante;
      if(!await cas(db,current,state)) return respond({error:"Modifica simultanea: ricarica e riprova"},409);
      return respond({success:true,entry,remaining:2-uses.length});
    }
    if (body.action==="admin_correct") {
      if(who.role!=="admin") return respond({error:"Operazione riservata all'amministratore"},403);
      if(!participant(body.participant) || !body.patch || typeof body.patch!=="object" || Array.isArray(body.patch) || typeof body.reason!=="string" || body.reason.trim().length<5 || body.reason.length>500) return respond({error:"Dati della correzione non validi"},400);
      const prefix=body.participant, allowed=new Set([prefix+"h",prefix+"a",prefix+"Scorers"]), keys=Object.keys(body.patch);
      if(!keys.length || keys.some(k=>!allowed.has(k))) return respond({error:"Campi della correzione non validi"},400);
      for(const [k,v] of Object.entries(body.patch)) if(k.endsWith("Scorers") ? typeof v!=="string" || v.length>500 : v!=="" && (!Number.isInteger(Number(v)) || Number(v)<0 || Number(v)>30)) return respond({error:"Valore del pronostico non valido"},400);
      const {data:current,error}=await db.from("derby_state").select("data,updated_at").eq("room_code",ROOM).maybeSingle();
      if(error) throw error;
      if(!current?.data) return respond({error:"Archivio non disponibile"},404);
      const state=structuredClone(current.data), match=matchById(state,body.match_id);
      if(!match) return respond({error:"Partita non presente nella giornata attiva"},404);
      const previous:any={};
      for(const [k,v] of Object.entries(body.patch)){previous[k]=match[k]??"";match[k]=v;}
      const log=Array.isArray(state.adminCorrections)?state.adminCorrections:[];
      log.push({id:crypto.randomUUID(),day:state.md,matchId:match.id,participant:prefix,reason:body.reason.trim(),previous,next:body.patch,correctedAt:new Date().toISOString()});
      state.adminCorrections=log.slice(-500);
      if(!await cas(db,current,state)) return respond({error:"Modifica simultanea: ricarica e riprova"},409);
      return respond({success:true,correction:log[log.length-1]});
    }
    if (body.action==="close_competition") {
      if (who.role!=="player" || who.participant!==null || body.competition!=="supercoppa") return respond({error:"Operazione non autorizzata"},403);
      const {data:current,error}=await db.from("derby_state").select("data,updated_at").eq("room_code",ROOM).maybeSingle();
      if(error) throw error;
      if(!current?.data) return respond({error:"Archivio non disponibile"},404);
      const state=structuredClone(current.data);
      const cup=state.supercoppa;
      if(!cup || typeof cup!=="object") return respond({error:"Dati Supercoppa non disponibili"},409);
      if(cup.closedAt) return respond({success:true,alreadyClosed:true,closedAt:cup.closedAt,champion:cup.champion||"Lazio"});
      if (!canCloseSupercoppa(cup)) {
        return respond({error:"Prima della chiusura verifica e salva tutti e quattro i risultati reali: Inter 1–2 Lazio."},409);
      }
      cup.closedAt=new Date().toISOString();
      cup.champion="Lazio";
      if(!await cas(db,current,state)) return respond({error:"Dati aggiornati dall'altro dispositivo. Ricarica e riprova."},409);
      return respond({success:true,closedAt:cup.closedAt,champion:"Lazio"});
    }
    if (body.action==="save") {
      // Le sessioni individuali possono usare soltanto il bonus volante.
      // Solo la sessione condivisa già esistente può salvare l'intero stato.
      if (who.role!=="player" || who.participant!==null) return respond({error:"Questa sessione non può modificare l'intera stanza"},403);
      if(!body.data || typeof body.data!=="object" || Array.isArray(body.data)) return respond({error:"Dati non validi"},400);
      const {data:current,error}=await db.from("derby_state").select("data,updated_at").eq("room_code",ROOM).maybeSingle();
      if(error) throw error;
      if(!current?.data) {
        const {error:insertError}=await db.from("derby_state").insert({room_code:ROOM,data:body.data,updated_at:new Date().toISOString()});
        if(insertError) throw insertError;
        return respond({success:true,created:true});
      }
      const next=body.data;
      // Una competizione chiusa è immutabile anche per il salvataggio completo della stanza.
      if (current.data.supercoppa?.closedAt) {
        if (!same(current.data.supercoppa, next.supercoppa) || !same(current.data.supercoppaPrize, next.supercoppaPrize)) {
          return respond({error:"Supercoppa chiusa: risultati e pronostici non sono più modificabili."},423);
        }
        next.supercoppa=structuredClone(current.data.supercoppa);
        next.supercoppaPrize=current.data.supercoppaPrize;
      }
      next.volante=current.data.volante??null;
      next.adminCorrections=Array.isArray(current.data.adminCorrections)?current.data.adminCorrections:[];
      const old=Array.isArray(current.data.md16)?current.data.md16:[];
      const incoming=Array.isArray(next.md16)?next.md16:[];
      const byId=new Map(incoming.map((m:any)=>[String(m.id),m]));
      for(const m of old) {
        const start=kickoff(m.time);
        if(start===null || Date.now()<start || (validScore(m.rh)&&validScore(m.ra))) continue;
        const n:any=byId.get(String(m.id));
        if(!n) return respond({error:"Non puoi rimuovere una partita iniziata"},423);
        for(const f of ["time","home","away","vh","va","vScorers","ch","ca","cScorers"]) if(!same(m[f],n[f])) return respond({error:"Pronostici bloccati dopo il calcio d'inizio"},423);
      }
      if(!await cas(db,current,next)) return respond({error:"Dati aggiornati dall'altro dispositivo. Ricarica e riprova."},409);
      return respond({success:true});
    }
    return respond({error:"Azione non riconosciuta"},400);
  } catch(error) {
    console.error("derby-auth error",error);
    return respond({error:"Errore interno del server"},500);
  }
});