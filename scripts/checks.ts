import assert from "node:assert/strict";
import { validate, guestInput } from "../lib/requests";
import { governor } from "../components/timing";

async function checks() {
  const valid={handle:"mila_01",message:"  привет  ",badgeColor:"#FF3366"};
  assert.equal(guestInput.parse(valid).message,"привет");
  for (const values of [{handle:"@!"},{handle:"x".repeat(25)},{message:" "},{message:"<script>"},{message:"a".repeat(181)},{badgeColor:"red"},{extra:1}]) {
    assert.equal(guestInput.safeParse({...valid,...values}).success,false);
  }
  const request=(body:string,origin="http://localhost",type="application/json")=>new Request("http://localhost/api/guestbook",{
    method:"POST",headers:{origin,"Content-Type":type},body
  });
  const status=async(req:Request)=>{const res=await validate(req,guestInput,4);return res instanceof Response?res.status:200;};
  assert.equal(await status(request("x","http://other")),403);
  assert.equal(await status(request("x","http://localhost","text/plain")),415);
  assert.equal(await status(request("x")),400);
  assert.equal(await status(request("a".repeat(5000))),413);
  assert.equal(await status(request("{}")),422);
  assert.equal(await status(request(JSON.stringify(valid))),200);
  assert.equal(await status(request(JSON.stringify(valid))),429);
  const change=governor(),tiers:number[]=[];
  let ms=100;
  for(let i=0;i<95;i++)change(ms+=33,t=>tiers.push(t));
  for(let i=0;i<800;i++)change(ms+=16,t=>tiers.push(t));
  assert.deepEqual(tiers,[1,0,1,2]);
  console.log("PASS input constraints, origin, byte limit, JSON, throttling, quality hysteresis");
}
void checks();
