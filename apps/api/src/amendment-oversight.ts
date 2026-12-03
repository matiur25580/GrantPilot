export type StatusCount={_id:string;count:number};
export function summarizeAmendmentOversight(groups:StatusCount[],preparedOverSevenDays:number,asOf=new Date()){
 const counts=Object.fromEntries(groups.map(({_id,count})=>[_id,Math.max(0,Math.trunc(count))]));
 const prepared=counts.prepared||0,authorized=counts.authorized||0,rejected=counts.rejected||0;
 return {asOf:asOf.toISOString(),total:prepared+authorized+rejected,prepared,authorized,rejected,awaitingAuthorization:prepared,preparedOverSevenDays:Math.min(prepared,Math.max(0,Math.trunc(preparedOverSevenDays)))};
}
