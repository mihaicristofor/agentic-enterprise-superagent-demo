// Generic, original schema and UI contract evaluator. No vendor DSL compatibility.
import {DomainError} from './store.ts';
type FieldType='text'|'integer'|'decimal'|'boolean'|'reference';
type Entity={name:string;fields:{name:string;type:FieldType;target?:string}[];label:Record<string,string>};
type UIForm={entity:string;fields:string[];actions:string[];labels:Record<string,string>};
type Contract={entities:Entity[];forms:UIForm[];locales:string[]};
const ident=(s:unknown)=>typeof s==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,40}$/.test(s);
const fieldTypes=['text','integer','decimal','boolean','reference'];
export function validateContract(c:Contract){
 const errors:string[]=[];
 if(!c||!Array.isArray(c.entities)||!Array.isArray(c.forms)||!Array.isArray(c.locales)||c.entities.length>30||c.forms.length>30||c.locales.length>10||c.locales.some(x=>typeof x!=='string'||!/^[a-z]{2}(?:-[A-Z]{2})?$/.test(x))||new Set(c.locales).size!==c.locales.length||!c.locales.length)throw new DomainError('Invalid contract shape');
 const map=new Map<string,Entity>();const labels=(x:unknown,path:string)=>{for(const locale of c.locales){if(!x||typeof x!=='object'||!Object.hasOwn(x,locale)||typeof (x as Record<string,unknown>)[locale]!=='string'||!(x as Record<string,string>)[locale].trim())errors.push(path+': missing '+locale+' label')}};
 for(const entity of c.entities){if(!entity||!ident(entity.name)||!Array.isArray(entity.fields)||entity.fields.length>100)throw new DomainError('Invalid entity shape');if(map.has(entity.name))errors.push('Duplicate entity '+entity.name);map.set(entity.name,entity);labels(entity.label,entity.name);const names=new Set<string>();for(const f of entity.fields){if(!f||!ident(f.name)||!fieldTypes.includes(f.type)){errors.push(entity.name+': invalid field');continue}if(names.has(f.name))errors.push(entity.name+': duplicate field '+f.name);names.add(f.name)}}
 for(const entity of c.entities)for(const f of entity.fields)if(f&&f.type==='reference'&&(!f.target||!map.has(f.target)))errors.push(entity.name+'.'+f.name+': unresolved reference target');
 for(const form of c.forms){if(!form||!ident(form.entity)||!Array.isArray(form.fields)||!Array.isArray(form.actions)||form.fields.length>100||form.actions.length>40)throw new DomainError('Invalid form shape');const entity=map.get(form.entity);if(!entity)errors.push('Unknown form entity '+form.entity);else for(const field of form.fields)if(!ident(field)||!entity.fields.some(f=>f?.name===field))errors.push(form.entity+': unresolved field '+String(field));for(const action of form.actions)if(!ident(action))errors.push(form.entity+': invalid action');labels(form.labels,'Form '+form.entity)}
 const diagnostics={valid:errors.length===0,errors,entities:map.size,forms:c.forms.length,locales:c.locales};
 // A safe migration preview: only declarative definitions, no execution or data deletion.
 const sqlTypes:Record<FieldType,string>={text:'nvarchar(200)',integer:'int',decimal:'decimal(18,2)',boolean:'bit',reference:'uniqueidentifier'};
 const ddl=diagnostics.valid?c.entities.map(entity=>'CREATE TABLE [Demo_'+entity.name+'] (\n  [Id] uniqueidentifier NOT NULL PRIMARY KEY'+entity.fields.map(f=>',\n  [F_'+f.name+'] '+sqlTypes[f.type]+' NULL').join('')+'\n);').join('\n\n'):null;
 return {...diagnostics,ddl};
}
export function sampleContract():Contract{return {locales:['en','ro'],entities:[{name:'Account',label:{en:'Account',ro:'Cont'},fields:[{name:'Name',type:'text'}]},{name:'Case',label:{en:'Case',ro:'Solicitare'},fields:[{name:'Subject',type:'text'},{name:'Priority',type:'integer'},{name:'Account',type:'reference',target:'Account'}]}],forms:[{entity:'Case',fields:['Subject','Priority','Account'],actions:['Escalate'],labels:{en:'Case detail',ro:'Detalii solicitare'}}]}};
