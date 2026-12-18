export const skills=[
 {id:'architecture',version:'1.0.0',agent:'Architect',tags:['design','architecture','integration','workflow'],context:'Define boundaries, versioned contracts, security assumptions and failure paths before implementation.'},
 {id:'typescript',version:'1.0.0',agent:'Backend engineer',tags:['typescript','javascript','api','server','service','integration'],context:'Use typed contracts, validated input, bounded operations and explicit errors. Never execute arbitrary model output.'},
 {id:'sql-events',version:'1.0.0',agent:'Database engineer',tags:['sql','database','broker','event','retry','integration'],context:'Persist event and state atomically; use parameterized SQL, idempotency keys and bounded retry.'},
 {id:'ui-dsl',version:'1.0.0',agent:'Frontend engineer',tags:['widget','ui','dsl','dashboard','form'],context:'Parse form grammar, resolve schema symbols and render data safely. Use accessible UI controls.'},
 {id:'integration',version:'1.0.0',agent:'Integration engineer',tags:['crm','erp','api','mcp','integration','sync'],context:'Use explicit tool schemas, adapter interfaces, least privilege and read-back verification.'},
 {id:'planning',version:'1.0.0',agent:'Planning engineer',tags:['planning','forecast','resource','capacity','kpi','schedule'],context:'Respect dependencies, skill eligibility, resource capacity and reserve. Compare scenario metrics.'},
 {id:'evaluation',version:'1.0.0',agent:'QA critic',tags:['test','validation','audit','quality','approval','workflow'],context:'Check required artifacts, syntax, dependencies, exact approval and postcondition evidence.'}
] as const;
export type Skill=typeof skills[number];
export function retrieve(query:string,limit=7):Skill[]{
  const words=new Set(query.toLowerCase().match(/[a-z]+/g)??[]);
  return skills.map(s=>({s,score:s.tags.filter(t=>words.has(t)).length})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.s.id.localeCompare(b.s.id)).slice(0,limit).map(x=>x.s);
}
