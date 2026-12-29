import assert from "node:assert/strict";
import { validate, guestInput } from "../lib/requests";
import { governor } from "../components/timing";
import { sections } from "../data/profile";
import { projects, type Project } from "../data/projects";
import { studies } from "../data/studies";
import { translate } from "../data/locale";
import { localizeProject } from "../data/ru-projects";
import { stopsAt, locate } from "../lib/route";
import { existsSync } from "node:fs";
import { checkCharge } from "./check-charge";
import { checkSound } from "./check-sound";

async function checks() {
  checkCharge();
  checkSound();
  assert.equal(new Set(sections.map(([id]) => id)).size, 6);
  assert.deepEqual(projects.map(p => p.id), [
    "devchat", "easy-learn", "dead-signal", "last-train", "kinetic", "ventum", "atlas", "future-me",
  ]);
  const projectList: readonly Project[] = projects;
  for (const item of projectList) {
    assert.match(item.source, /^https:\/\/github\.com\//);
    assert.ok(item.stack.length && item.summary && item.status && item.insight && item.alt);
    assert.ok(existsSync("public" + item.image));
    if (item.brand) {
      if (item.brand.preview) assert.ok(existsSync("public" + item.brand.preview));
      assert.ok(item.brand.mark || item.brand.preview);
      if (item.brand.mark) assert.ok(existsSync("public" + item.brand.mark));
    }
    for (const { href } of item.links) assert.match(href, /^(https:\/\/|\/archive\/$)/);
  }
  for (const original of projectList) {
    assert.equal(localizeProject(original, "en"), original);
    const localized = localizeProject(original, "ru");
    for (const field of ["summary", "status", "insight", "detail", "alt", "credit"] as const)
      assert.match(localized[field], /[А-Яа-яЁё]/);
    assert.equal(localized.id, original.id);
    assert.equal(localized.source, original.source);
    assert.equal(localized.image, original.image);
    assert.deepEqual(localized.links, original.links);
    assert.deepEqual(localized.stack, original.stack);
  }
  assert.equal(translate("ru", "Selected projects"), "Избранные проекты");
  assert.equal(translate("en", "Selected projects"), "Selected projects");
  assert.equal(translate("ru", "GitHub"), "GitHub");
  console.log("PASS portfolio localization and unchanged project targets");
  assert.ok(projectList.find(p => p.id === "easy-learn")?.team);
  for(const asset of ["last-train-depot.webp","last-train-bridge.webp","last-train-mark.png","last-train-press-start.woff2","last-train-font-OFL.txt","last-train-LICENSE.txt"]) assert.ok(existsSync("public/work/" + asset));
  const signal = projectList.find(p => p.id === "dead-signal");
  assert.ok(signal?.chapterTwo);
  assert.ok(existsSync("public" + signal.chapterTwo.image));
  assert.match(signal.summary, /PSX.*bodycam.*Below the Signal/);
  assert.match(signal.detail, /Chapter I.*Chapter II/);
  const future = projectList.find(p => p.id === "future-me");
  assert.ok(future?.team);
  assert.deepEqual(future.collaborators, ["Davit Ayvazyan (WaTY-R)", "Suren Ayvazyan (RZY)"]);
  assert.equal(future.image, "/work/future-me.webp");
  assert.ok(existsSync("public/work/future-me-LICENSE.txt"));
  assert.equal(future.source, "https://github.com/WaTY-R/future-me");
  assert.deepEqual(future.links, [
    { label: "Live experience", href: "https://waty-r.github.io/future-me/" },
    { label: "Future Engine", href: "https://waty-r.github.io/future-me/more/" },
  ]);
  const ventum = projectList.find(p => p.id === "ventum");
  assert.ok(ventum?.team);
  assert.equal(ventum.source, "https://github.com/Aramo03/ventum-project");
  assert.equal(ventum.image, "/work/ventum.webp");
  assert.deepEqual(ventum.links, [{ label: "Live site", href: "https://ventum.am/" }]);
  assert.equal(studies.length, 6);
  for (const study of studies) assert.ok(existsSync("public/print-" + study.id + ".webp"));
  const offsets = [0, 800, 1620, 4700, 5370, 5970];
  for (const max of [5970, 7200]) {
    const stops = stopsAt(offsets, max);
    offsets.forEach((y, i) => assert.equal(locate(stops, max, y).active, i));
    assert.equal(locate(stops, max, -8).travel, 0);
    assert.equal(locate(stops, max, max + 42).travel, 1);
    let last = 0;
    for (let y = 0; y <= max; y += 7) {
      const { travel } = locate(stops, max, y);
      assert.ok(travel >= last && travel <= 1);
      last = travel;
    }
    assert.equal(locate(stops, max, 4000).active, 2);
  }
  console.log("PASS portfolio data, local covers, six prints, route progress and pin distance");
  // Keep validation coverage for the isolated legacy handlers without opening SQLite.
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
