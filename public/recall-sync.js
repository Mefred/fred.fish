import {createClient} from "https://esm.sh/@supabase/supabase-js@2.89.0";
const client = globalThis.__recallSupabase ??= createClient("https://ftlrwltlfwvabpiijknj.supabase.co","sb_publishable_vwrl8iQSjW-3ynx-uTVf5Q_3KsYjyBO",{auth:{storageKey:"sb-ftlrwltlfwvabpiijknj-auth-token"}});
const keys=["ccna-recall-lab-modules-1-4-v1","ccna-recall-lab-modules-5-6-v1","ccna-recall-lab-modules-5-6-preferences-v1"];
const read=()=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));
const metaKey=id=>"recall-sync-"+id;
let busy=false;
async function run(){
 if(busy)return;busy=true;
 try{
 const {data:{session}}=await client.auth.getSession();if(!session)return;
 if(localStorage.getItem("recall-sync-owner")!==session.user.id)return;
 const key=metaKey(session.user.id),raw=localStorage.getItem(key);if(!raw)return;
 const meta=JSON.parse(raw);if(!meta.enabled||meta.conflict)return;
 const snapshot=read(),serialized=JSON.stringify(snapshot);
 if(serialized===meta.last){
 const {data:remote,error}=await client.from("study_sync").select("revision,snapshot").maybeSingle();if(error)throw error;
 if(!remote||remote.revision===meta.revision)return;
 if(localStorage.getItem(key)!==raw||JSON.stringify(read())!==serialized)return;
 // Do not overwrite storage while the study engine holds an older in-memory session.
 document.dispatchEvent(new CustomEvent("recall-sync-status",{detail:"New cloud progress available. Open Account to restore it before continuing."}));
 return;
 }
 const {data,error}=await client.rpc("push_study_sync",{expected_revision:meta.revision,payload:snapshot});
 if(error)throw error;
 if(localStorage.getItem(key)!==raw)return;
 if(data.conflict){meta.conflict=true;document.dispatchEvent(new CustomEvent("recall-sync-status",{detail:"Cloud conflict — open Account to resolve."}));}
 else{meta.revision=data.revision;meta.last=serialized;document.dispatchEvent(new CustomEvent("recall-sync-status",{detail:"Cloud progress saved."}));}
 localStorage.setItem(key,JSON.stringify(meta));
 }catch(e){document.dispatchEvent(new CustomEvent("recall-sync-status",{detail:"Cloud sync unavailable; local progress retained."}));}finally{busy=false;}
}
setInterval(run,15000);
window.addEventListener("online",run);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)run();});
run();
