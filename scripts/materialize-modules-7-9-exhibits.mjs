// Materialize source exhibits for local hosting. Fail rather than silently omit an exhibit.
import {mkdir,writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
const exhibits = [
  {
    "id": 7,
    "url": "https://itexamanswers.net/wp-content/uploads/2019/12/i207537v1n2_207537.png",
    "path": "/images/recall-lab/modules-7-9/q7.png"
  },
  {
    "id": 21,
    "url": "https://itexamanswers.net/wp-content/uploads/2019/12/i210917v1n1_Question-8.png",
    "path": "/images/recall-lab/modules-7-9/q21.png"
  },
  {
    "id": 22,
    "url": "https://itexamanswers.net/wp-content/uploads/2019/12/i222841v1n1_210900.png",
    "path": "/images/recall-lab/modules-7-9/q22.png"
  },
  {
    "id": 25,
    "url": "https://itexamanswers.net/wp-content/uploads/2019/12/i210893v1n1_210893.png",
    "path": "/images/recall-lab/modules-7-9/q25.png"
  },
  {
    "id": 27,
    "url": "https://itexamanswers.net/wp-content/uploads/2019/12/i216443v1n1_216443.png",
    "path": "/images/recall-lab/modules-7-9/q27.png"
  },
  {
    "id": 28,
    "url": "https://itexamanswers.net/wp-content/uploads/2019/12/i216427v1n1_216427v2.png",
    "path": "/images/recall-lab/modules-7-9/q28.png"
  },
  {
    "id": 29,
    "url": "https://itexamanswers.net/wp-content/uploads/2019/12/i223091v1n1_223091.png",
    "path": "/images/recall-lab/modules-7-9/q29.png"
  },
  {
    "id": 36,
    "url": "https://itexamanswers.net/wp-content/uploads/2019/12/2020-03-31_170332.jpg",
    "path": "/images/recall-lab/modules-7-9/q36.jpg"
  },
  {
    "id": 50,
    "url": "https://itexamanswers.net/wp-content/uploads/2019/12/CCNA-2-v7-Modules-7-9-Available-and-Reliable-Networks-Exam-Answers-50.png",
    "path": "/images/recall-lab/modules-7-9/q50.png"
  },
  {
    "id": 56,
    "url": "https://itexamanswers.net/wp-content/uploads/2019/12/download.png",
    "path": "/images/recall-lab/modules-7-9/q56.png"
  },
  {
    "id": 57,
    "url": "https://itexamanswers.net/wp-content/uploads/2016/02/i210895v1n1_210895.jpg",
    "path": "/images/recall-lab/modules-7-9/q57.jpg"
  }
];
for (const exhibit of exhibits) {
 const target = new URL('../public'+exhibit.path, import.meta.url);
 if (existsSync(target)) continue;
 const response = await fetch(exhibit.url, {signal: AbortSignal.timeout(30000)});
 if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error('Exhibit '+exhibit.id+' unavailable: '+response.status);
 await mkdir(new URL('.',target), {recursive:true});
 await writeFile(target, Buffer.from(await response.arrayBuffer()));
}
