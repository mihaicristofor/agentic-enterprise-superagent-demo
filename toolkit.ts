import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export type Domain = 'ui-dsl' | 'widget-typescript' | 'sql-automation';
export type Intent = 'advice' | 'diagnosis' | 'execute';
export type Spec = {
  project: string; intent: Intent; entity: string; field: string;
  action: string; domains: Domain[];
};
export type Project = {
  id: string; revision: number; entity: string; fields: string[];
  actions: string[]; forms: Record<string,string>;
};
export type Plan = {
  project: string; revision: number; domains: Domain[];
  entity: string; field: string; action: string;
  form: string | null; widget: string | null; event: string | null;
};
export type Planner = (spec: Readonly<Spec>, context: Readonly<Record<string,string>>) => Plan;
export type Reviewer = (plan: Readonly<Plan>) => boolean;
const allowed: Domain[] = ['ui-dsl','widget-typescript','sql-automation'];
const ident = /^[A-Za-z][A-Za-z0-9_]*$/;
const hash = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const fail = (why: string): never => { throw new Error(why); };
export function mockProject(): Project {
  return {id:'demo-service-desk', revision:1, entity:'Case',
          fields:['priority','subject'], actions:['escalate'], forms:{}};
}
export function parseForm(source: string, project: Project) {
  const match = /^form ([A-Za-z][\w]*) \{ field ([A-Za-z][\w]*); action ([A-Za-z][\w]*); \}$/.exec(source);
  if (!match) return fail('DSL syntax invalid');
  const [, entity, field, action] = match;
  if (entity !== project.entity || !project.fields.includes(field) || !project.actions.includes(action))
    return fail('DSL symbol unresolved');
  return {entity, field, action};
}
function loadContext(domains: Domain[]) {
  const docs: Record<string,string> = {
    core: readFileSync(new URL('./control-plane.md',import.meta.url),'utf8')};
  for (const d of domains) {
    if (!allowed.includes(d)) fail('unsupported domain');
    docs[d] = readFileSync(new URL('./skill-'+d+'.md',import.meta.url),'utf8');
  }
  return docs;
}
export function fixturePlanner(spec: Readonly<Spec>, _: Readonly<Record<string,string>>): Plan {
  return {project:spec.project, revision:1, domains:[...spec.domains], entity:spec.entity,
          field:spec.field, action:spec.action,
          form:spec.domains.includes('ui-dsl') ? `form ${spec.entity} { field ${spec.field}; action ${spec.action}; }` : null,
          widget:spec.domains.includes('widget-typescript') ? spec.action : null,
          event:spec.domains.includes('sql-automation') ? spec.action : null};
}
export class Toolkit {
  readonly trace: {stage:string,detail?:string}[] = [];
  readonly project: Project;
  constructor(project: Project) { this.project=project; }
  propose(spec: Spec, planner: Planner, reviewer: Reviewer) {
    if (spec.intent !== 'execute') fail('read-only intent: no execution plan');
    if (!spec.project || spec.project !== this.project.id) fail('project not confirmed');
    if (!spec.domains.length || new Set(spec.domains).size!==spec.domains.length ||
        spec.domains.some(d=>!allowed.includes(d))) fail('invalid domain selection');
    if (!ident.test(spec.field) || !ident.test(spec.action) ||
        spec.entity!==this.project.entity || !this.project.fields.includes(spec.field) ||
        !this.project.actions.includes(spec.action)) fail('missing or unknown specification');
    if (spec.domains.includes('widget-typescript') && !spec.domains.includes('ui-dsl'))
      fail('widget requires a UI host in this demo');
    this.trace.push({stage:'project-refreshed',detail:String(this.project.revision)});
    const ctx=loadContext(spec.domains);
    this.trace.push({stage:'context-routed',detail:Object.keys(ctx).join(',')});
    const p=planner(structuredClone(spec),ctx);
    if (p.project!==spec.project || p.revision!==this.project.revision ||
        p.entity!==spec.entity || p.field!==spec.field || p.action!==spec.action ||
        JSON.stringify(p.domains)!==JSON.stringify(spec.domains)) fail('scope or coverage mismatch');
    this.validate(p);
    if (reviewer(structuredClone(p))!==true) fail('review rejected');
    const fingerprint=hash(p);
    this.trace.push({stage:'review-passed',detail:fingerprint});
    return {plan:structuredClone(p),fingerprint};
  }
  validate(plan: Plan) {
    if (plan.project!==this.project.id || plan.revision!==this.project.revision ||
        plan.entity!==this.project.entity || !this.project.fields.includes(plan.field) ||
        !this.project.actions.includes(plan.action)) fail('plan scope or stale revision');
    if (!plan.domains.length || new Set(plan.domains).size!==plan.domains.length ||
        plan.domains.some(d=>!allowed.includes(d))) fail('unrecognized plan domain');
    if (plan.domains.includes('widget-typescript') && !plan.domains.includes('ui-dsl'))
      fail('widget without UI host');
    if (plan.domains.includes('ui-dsl')) {
      if (!plan.form) fail('UI requirement uncovered');
      const parsed=parseForm(plan.form!,this.project);
      if (parsed.field!==plan.field || parsed.action!==plan.action) fail('DSL coverage mismatch');
    } else if (plan.form!==null) fail('unexpected UI change');
    for (const [domain, value] of [['widget-typescript',plan.widget],['sql-automation',plan.event]] as const) {
      if (plan.domains.includes(domain) ? value!==plan.action : value!==null)
        fail('cross-domain contract or coverage mismatch');
    }
  }
  apply(plan: Plan, fingerprint: string, approval: string) {
    if (hash(plan)!==fingerprint || approval!==fingerprint) fail('exact approval required');
    this.validate(plan);
    if (plan.form!==null) this.project.forms[plan.entity]=plan.form;
    if (plan.form!==null && this.project.forms[plan.entity]!==plan.form) fail('read-back mismatch');
    this.project.revision++;
    this.trace.push({stage:'verified',detail:String(this.project.revision)});
  }
}
export type CaseEvent = {id:string; caseId:string; action:'escalate'};
export class EventConsumer {
  readonly priorities = new Map<string,string>();
  private processed = new Map<string,string>();
  handle(event: CaseEvent, simulateFailure=false): 'processed'|'duplicate' {
    if (!event.id || !event.caseId || event.action!=='escalate') fail('invalid event');
    const fingerprint = hash(event);
    if (this.processed.has(event.id)) {
      if (this.processed.get(event.id)!==fingerprint) fail('event ID collision');
      return 'duplicate';
    }
    const before=this.priorities.get(event.caseId);
    try {
      this.priorities.set(event.caseId,'high');
      if (simulateFailure) fail('simulated handler failure');
      this.processed.set(event.id,fingerprint);
      return 'processed';
    } catch (e) {
      if (before===undefined) this.priorities.delete(event.caseId);
      else this.priorities.set(event.caseId,before);
      throw e;
    }
  }
}
