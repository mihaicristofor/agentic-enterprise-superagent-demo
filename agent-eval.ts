import {KnowledgeIndex} from './agent-knowledge.ts';
export const benchmark=[
 {query:'hybrid semantic RAG query decomposition',expected:['K101','K103']},
 {query:'context capsule skill graph budget dependencies',expected:['K102','O01']},
 {query:'multi agent parallel worker delegation',expected:['O01','O02']},
 {query:'independent reviewer corrective repair feedback',expected:['O03','E01']},
 {query:'tenant isolation authorization identity',expected:['T01','T02']},
 {query:'idempotent asynchronous event retry',expected:['A01','A02','I02']},
 {query:'resource capacity critical path scenario',expected:['P01','P02','P03']},
 {query:'form widget localization and typed schema',expected:['C01','C02']},
 {query:'human approval immutable publish revision',expected:['R01','R02']},
 {query:'xylophonique plutonium quasar',expected:[]}
];
export async function evaluateRetrieval(index=new KnowledgeIndex()){
 const rows=[];for(const t of benchmark){const hits=await index.rank(t.query,5),ids=hits.map(x=>x.id),relevant=ids.filter(id=>t.expected.includes(id));rows.push({query:t.query,expected:t.expected,retrieved:ids,recall:t.expected.length?relevant.length/t.expected.length:ids.length?0:1,precision:ids.length?relevant.length/ids.length:t.expected.length?0:1,abstained:!ids.length})}
 return {fixture:true,k:5,queries:rows.length,macroRecall:rows.reduce((s,r)=>s+r.recall,0)/rows.length,macroPrecision:rows.reduce((s,r)=>s+r.precision,0)/rows.length,rows}
}
