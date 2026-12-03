import {describe,expect,it} from "vitest";
import {summarizeAmendmentOversight} from "./amendment-oversight.js";
describe("amendment portfolio oversight",()=>{
 it("summarizes tenant-grouped decisions and stale prepared packages",()=>{
  expect(summarizeAmendmentOversight([{_id:"prepared",count:4},{_id:"authorized",count:3},{_id:"rejected",count:1}],2,new Date("2026-12-01T00:00:00Z"))).toEqual({asOf:"2026-12-01T00:00:00.000Z",total:8,prepared:4,authorized:3,rejected:1,awaitingAuthorization:4,preparedOverSevenDays:2});
 });
 it("bounds stale counts to prepared packages",()=>expect(summarizeAmendmentOversight([{_id:"prepared",count:1}],9).preparedOverSevenDays).toBe(1));
});
