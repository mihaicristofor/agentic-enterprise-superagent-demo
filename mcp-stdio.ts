// Minimal, read-only legacy MCP 2025-11-25 stdio demonstration.
// Not a complete SDK implementation or a certified server.
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';
import {retrieve,skills} from './skill-registry.ts';
import {sampleForecast} from './planning.ts';
const tools=[
 {name:'list_skills',description:'List synthetic specialist skill metadata',inputSchema:{type:'object',properties:{},additionalProperties:false}},
 {name:'retrieve_context',description:'Retrieve relevant synthetic skill guidance',inputSchema:{type:'object',properties:{query:{type:'string',maxLength:2000}},required:['query'],additionalProperties:false}},
 {name:'forecast_capacity',description:'Return synthetic CPM and resource scheduling scenarios',inputSchema:{type:'object',properties:{},additionalProperties:false}}
];
export function handle(message:any):any{
 if(!message||message.jsonrpc!=='2.0'||typeof message.method!=='string')return {jsonrpc:'2.0',id:message?.id??null,error:{code:-32600,message:'Invalid request'}};
 if(!Object.hasOwn(message,'id'))return undefined;
 const reply=(result:unknown)=>({jsonrpc:'2.0',id:message.id,result});
 const error=(code:number,text:string)=>({jsonrpc:'2.0',id:message.id,error:{code,message:text}});
 if(message.method==='initialize')return reply({protocolVersion:'2025-11-25',capabilities:{tools:{}},serverInfo:{name:'enterprise-portfolio-readonly',version:'0.3.0'}});
 if(message.method==='ping')return reply({});
 if(message.method==='tools/list')return reply({tools});
 if(message.method!=='tools/call')return error(-32601,'Method not found');
 const name=message.params?.name,args=message.params?.arguments??{};
 if(!args||typeof args!=='object'||Array.isArray(args))return error(-32602,'Invalid arguments');
 const result=(value:unknown,isError=false)=>reply({content:[{type:'text',text:JSON.stringify(value)}],isError});
 if(name==='retrieve_context'&&typeof args.query==='string'&&args.query.length<=2000&&Object.keys(args).length===1)return result(retrieve(args.query));
 if(name==='list_skills'&&Object.keys(args).length===0)return result(skills);
 if(name==='forecast_capacity'&&Object.keys(args).length===0)return result(sampleForecast());
 return result({error:'Unknown tool or invalid arguments'},true);
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const rl=createInterface({input:process.stdin,crlfDelay:Infinity});
 rl.on('line',line=>{let response;try{response=line.length>16000?{jsonrpc:'2.0',id:null,error:{code:-32600,message:'Request too large'}}:handle(JSON.parse(line))}catch{response={jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}}}if(response)process.stdout.write(JSON.stringify(response)+'\n')});
}
