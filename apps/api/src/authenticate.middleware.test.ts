import {beforeEach,describe,expect,it,vi} from "vitest";

const mocks=vi.hoisted(()=>({verifyAccessToken:vi.fn(),findOne:vi.fn()}));
vi.mock("./services/auth.js",()=>({verifyAccessToken:mocks.verifyAccessToken}));
vi.mock("./models/User.js",()=>({User:{findOne:mocks.findOne}}));

import {authenticate} from "./middleware/authenticate.js";

function context(){
 return {
  req:{header:vi.fn().mockReturnValue("Bearer test-token")} as any,
  res:{status:vi.fn().mockReturnThis(),json:vi.fn()} as any,
  next:vi.fn(),
 };
}

describe("authenticate middleware error handling",()=>{
 beforeEach(()=>{vi.clearAllMocks();mocks.verifyAccessToken.mockReturnValue({sub:"user-1"});});
 it("returns 401 when the access token is invalid",async()=>{
  mocks.verifyAccessToken.mockImplementation(()=>{throw new Error("invalid signature");});
  const {req,res,next}=context();
  await authenticate(req,res,next);
  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
  expect(mocks.findOne).not.toHaveBeenCalled();
 });
 it("forwards user database errors to centralized error handling",async()=>{
  const databaseError=new Error("database unavailable");
  mocks.findOne.mockReturnValue({select:vi.fn().mockRejectedValue(databaseError)});
  const {req,res,next}=context();
  await authenticate(req,res,next);
  expect(next).toHaveBeenCalledWith(databaseError);
  expect(res.status).not.toHaveBeenCalled();
  expect(res.json).not.toHaveBeenCalled();
 });
});
