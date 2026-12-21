// A source window never proves that work is active or that a road has reopened.
export function sourceStatus(item, today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kuala_Lumpur'})) {
  if(item.planningOnly)return 'planning';
  return item.impactEndAt&&item.impactEndAt<today?'archived':'unverified';
}
