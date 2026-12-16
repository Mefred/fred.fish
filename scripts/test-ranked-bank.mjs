import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
const dir=mkdtempSync(join(tmpdir(),"ranked-bank-"));
try{
 const a=join(dir,"a.sql"),b=join(dir,"b.sql");
 for(const file of [a,b])execFileSync(process.execPath,["scripts/generate-ranked-bank.mjs",file]);
 const sql=readFileSync(a,"utf8");
 assert.equal(sql,readFileSync(b,"utf8"),"bank version must be deterministic");
 const match=sql.match(/values\('([a-f0-9]{16})','([\s\S]*)'::jsonb,true\)/);
 assert.ok(match,"expected versioned bank insert");
 const questions=JSON.parse(match[2].replaceAll("''","'"));
 assert.equal(new Set(questions.map(q=>q.key)).size,questions.length);
 assert.ok(questions.some(q=>q.rows));
 assert.ok(questions.some(q=>q.ordered));
 assert.ok(questions.some(q=>!q.rows&&q.correct.length>1));
 for(const q of questions){assert.ok(q.key.startsWith(q.group+":"));assert.ok(q.correct.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length));if(q.rows)assert.equal(q.rows.length,q.correct.length);}
 const availability=questions.filter(q=>q.group==="modules-7-9");
 assert.equal(availability.length,69);
 assert.deepEqual(availability.map(q=>Number(q.key.split(":")[1])),Array.from({length:69},(_,i)=>i+1));
 assert.equal(availability.filter(q=>q.image).length,11);
 for(const q of availability.filter(q=>q.image))assert.match(q.image,/^\/images\/recall-lab\/modules-7-9\/q\d+\.(png|jpg|webp)$/);
 console.log("Ranked bank checks passed:",questions.length);
}finally{rmSync(dir,{recursive:true,force:true});}
