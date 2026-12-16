import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
const questions=[];
for(const [group,file] of [["modules-1-4","questions-modules-1-4.json"],["modules-5-6","questions.json"],["modules-7-9","questions-modules-7-9.json"]]){
 const bank=JSON.parse(readFileSync(new URL("../src/lib/recall-lab/"+file,import.meta.url),"utf8"));
 for(const q of bank){
  if(!Array.isArray(q.options)||!Array.isArray(q.correct)||!q.correct.length||q.correct.some(i=>!Number.isInteger(i)||i<0||i>=q.options.length))throw Error("Invalid question "+group+":"+q.id);
  const item={key:group+":"+q.id,group,topic:q.topic,prompt:q.prompt,options:q.options,correct:q.correct};
  for(const k of ["rows","ordered","exhibit","image","activity"])if(q[k]!=null)item[k]=q[k];
  questions.push(item);
 }
}
if(new Set(questions.map(q=>q.key)).size!==questions.length)throw Error("Duplicate question key");
const json=JSON.stringify(questions),version=createHash("sha256").update(json).digest("hex").slice(0,16);
const literal=s=>"'"+s.replaceAll("'","''")+"'";
const sql="begin;\nupdate ranked_private.banks set active=false where active;\ninsert into ranked_private.banks(version,questions,active) values("+literal(version)+","+literal(json)+"::jsonb,true) on conflict(version) do update set active=true;\ncommit;\n";
writeFileSync(process.argv[2]||"ranked-bank.sql",sql);
console.log(version,questions.length,"questions");
