// Each relink needs its matching glue: allocator changes move EM_ASM addresses.
import fs from 'node:fs';
import {patchJspiPthreadEntry} from '../../../scripts/patch_jspi_pthread_entry.ts';
import {patchNodePthreads} from '../../../scripts/node_pthread_support.mjs';
for(const variant of process.argv.slice(2)){
  const p=`/tmp/cpsat-ablation/${variant}/cp_sat_runtime_node.js`;
  fs.writeFileSync(p,patchNodePthreads(patchJspiPthreadEntry(fs.readFileSync(p,'utf8'))));
}
