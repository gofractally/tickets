// Browser port of Tickets/ui/src/lib/tickets.test.ts. Real React in a detached
// DOM replaces the Node-only HTML renderer, and pass messages stay in this frame.
import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Markdown } from "../ui/markdown";
import { commitment, home, samePass, syncPass } from "../ui/lib/home";
import { amount, format } from "../ui/lib/plugin";
import { assert, suite } from "./spec.mjs";

const price = suite("Token prices");
price("Keeps every digit at the unsigned 64-bit limit", () => {
  const text = "1844674407370955.1615";
  const units = amount(text,4);
  assert.equal(units,"18446744073709551615");
  assert.equal(format({token:2,amount:BigInt(units),label:"psi",precision:4}),text+" psi");
  assert.equal(format({token:9,amount:5n,label:"",precision:0}),"5 #9");
  assert.equal(amount("0.001",3),"1");
});
for (const value of ["0","-0.01","1e3","0.00011","3."," 1","1844674407370955.1616"]) {
  price("Rejects " + JSON.stringify(value) + " without rounding", () => {
    assert.throws(() => amount(value,4), /price|range/i);
  });
}

const listing = suite("Event brochure");
listing("Renders safe links and formatting without active HTML, remote images or script URLs", () => {
  const text = "## Doors\n\n- **Six**\n- [Map](https://example.org/map)\n\n<script>alert(1)</script> <img src=x> [X](javascript:foo)";
  const doc = document.createElement("div");
  const root = createRoot(doc);
  try {
    flushSync(() => root.render(createElement(Markdown, {text})));
    assert.equal(doc.querySelector("h3")?.textContent,"Doors");
    assert.equal(doc.querySelector("strong")?.textContent,"Six");
    assert.equal(doc.querySelector("a")?.href,"https://example.org/map");
    assert.equal(doc.querySelector("a")?.rel,"nofollow noopener noreferrer");
    assert.equal(doc.querySelector("script,img,a[href^='javascript:']"),null);
    assert.equal(doc.querySelectorAll("a").length,1);
  } finally { root.unmount(); }
});

const pass = suite("Home admission passes");
const pub = "02" + "ee".repeat(32);
const event = {title:"Illustration",venue:"Pier 9",zone:"UTC",starts:1812000000};
const ticket = {id:54,revision:2n,context:new Uint8Array(32)};
pass("Skips unrelated issuance but resynchronizes a changed pass or rollback", () => {
  const original = {ticket:{...ticket,key:new Uint8Array(32)},event,block:12};
  const next = {ticket:{...original.ticket},event:{...event,issued:42},block:20};
  assert.equal(samePass(original,next),true);
  assert.equal(samePass(original,{...next,block:11}),false);
  assert.equal(samePass(original,{...next,event:{...event,venue:"Pier 6"}}),false);
  for (const change of [
    {revision:3n},
    {used:121},
    {offered:"bob"},
    {context:new Uint8Array(32).fill(1)},
    {key:new Uint8Array(32).fill(1)},
  ]) {
    assert.equal(samePass(original,{...next,ticket:{...next.ticket,...change}}),false);
  }
});
function setup(t, fields = {}) {
  const calls = [], inbox = new EventTarget();
  // The test page is an opaque srcdoc iframe. Use its own location to derive
  // the expected target without replacing the browser's Location object.
  const network = location.host.split(".").slice(1).join(".");
  const origin = location.protocol + "//home." + network;
  const source = {
    postMessage(msg,to) {
      assert.equal(to,origin);
      assert.equal(msg.type,"psibase-pass");
      assert.equal(msg.nftId,ticket.id);
      calls.push(msg);
      const send = (from,url,id,key) => {
        const data = {type:"psibase-pass-result",id,ok:true,publicKey:key,ready:true,offline:true,...fields};
        inbox.dispatchEvent(Object.assign(new Event("message"), {source:from,origin:url,data}));
      };
      send(source,"https://wrong.invalid",msg.id,"forged");
      send({},origin,msg.id,"forged");
      send(source,origin,"different-id","forged");
      send(source,origin,msg.id,pub);
    },
  };
  t.mock.method(globalThis,"parent",source);
  t.mock.method(globalThis,"addEventListener",inbox.addEventListener.bind(inbox));
  t.mock.method(globalThis,"removeEventListener",inbox.removeEventListener.bind(inbox));
  assert.equal(parent,source);
  return calls;
}
pass("Accepts only the owning window, matching Home origin and request ID", async t => {
  setup(t);
  assert.equal((await home("status",{nftId:54})).publicKey,pub);
  await assert.rejects(commitment("04" + "aa".repeat(64)),/admission key/);
});
pass("Suspends a pass if the admission key changed", async t => {
  const calls = setup(t);
  assert.equal(await syncPass({...ticket,key:new Uint8Array(32)},event,12),"other");
  assert.deepEqual(calls.map(c => c.op),["status","suspend"]);
  assert.equal(calls[1].block,12);
});
for (const offline of [true,false]) {
  pass("Reports " + (offline ? "offline readiness" : "online access only") + " after syncing", async t => {
    const calls = setup(t,{offline});
    const state = await syncPass({...ticket,key:await commitment(pub)},event,12);
    assert.deepEqual(calls.map(c => c.op),["status","sync"]);
    assert.equal(calls[1].revision,"2");
    assert.equal(calls[1].context,"00".repeat(32));
    assert.equal(calls[1].venue,event.venue);
    assert.equal(state,offline ? "ready" : "online");
  });
}
pass("Keeps a matching pass locked until Home reports readiness", async t => {
  const calls = setup(t,{ready:false});
  assert.equal(await syncPass({...ticket,key:await commitment(pub)},event,12,true),"locked");
  assert.equal(calls[1].unlock,true);
});
pass("Distinguishes missing admission keys from a key held elsewhere", async t => {
  const calls = setup(t,{publicKey:undefined});
  assert.equal(await syncPass({...ticket,key:new Uint8Array()},event,12),"none");
  assert.equal(await syncPass({...ticket,key:await commitment(pub)},event,12),"other");
  assert.deepEqual(calls.map(c => c.op),["status","status"]);
});
pass("A refusal stops the sync and preserves the error", async t => {
  const calls = setup(t,{ok:false,error:"Access declined"});
  await assert.rejects(syncPass({...ticket,key:await commitment(pub)},event,12),/Access declined/);
  assert.deepEqual(calls.map(c => c.op),["status"]);
});
