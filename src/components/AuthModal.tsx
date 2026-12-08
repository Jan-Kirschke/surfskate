"use client";
import { useState } from "react";
import { Sheet } from "./Sheet";
import { t } from "@/lib/i18n";
import { signInMagicLink } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { Lang } from "@/lib/types";
export function AuthModal({lang,onClose}: {lang:Lang;onClose:()=>void}) {
  const c=t(lang),[email,setEmail]=useState(""),[nickname,setNickname]=useState(""),[sent,setSent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
  return <Sheet title={c.login} onClose={onClose}><p>{c.loginHint}</p>{!isSupabaseConfigured&&<p className="notice">{c.localMode}</p>}{sent?<p role="status" className="notice">{c.sent}</p>:<form className="stack" onSubmit={async e=>{e.preventDefault();setBusy(true);setError("");try{await signInMagicLink(email,nickname);setSent(true)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}}>
    <label>{c.nickname}<input required maxLength={24} autoComplete="nickname" value={nickname} onChange={e=>setNickname(e.target.value)}/></label>
    <label>{c.email}<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    {error&&<p role="alert" className="error">{error}</p>}<button className="primary" disabled={busy||!isSupabaseConfigured}>{busy?c.syncing:c.send}</button>
  </form>}</Sheet>;
}
