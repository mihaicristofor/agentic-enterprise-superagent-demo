import type { Spec } from './toolkit.ts';
export const escalation: Spec = {
  project:'demo-service-desk',intent:'execute',entity:'Case',field:'priority',
  action:'escalate',domains:['ui-dsl','widget-typescript','sql-automation']
};
