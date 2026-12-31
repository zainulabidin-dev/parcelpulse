import {chromium} from 'playwright-core';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
const out=path.join(os.homedir(),'workspace/your_files/parcelpulse-preview');
fs.mkdirSync(out,{recursive:true});
const exe=path.join(os.homedir(),'.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell');
const browser=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
const url='http://127.0.0.1:4100/';
const errors=[];
async function ready(page){
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url,{waitUntil:'networkidle',timeout:60000});
  await page.waitForTimeout(1800);
  const imgs=await page.$$eval('img',els=>els.map(e=>({alt:e.alt,ok:e.complete&&e.naturalWidth>0})));
  console.log('images',JSON.stringify(imgs));
  console.log('h1',await page.locator('h1').first().innerText());
}
// desktop landing
{
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await ctx.newPage();await ready(page);
  await page.screenshot({path:path.join(out,'desktop.png')});
  await ctx.close();
}
// mobile landing
{
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();await ready(page);
  await page.screenshot({path:path.join(out,'mobile.png')});
  await ctx.close();
}
// dashboard screenshot + tour video
{
  const videoDir=path.join(out,'video-raw');fs.mkdirSync(videoDir,{recursive:true});
  const ctx=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:videoDir,size:{width:1280,height:720}}});
  const page=await ctx.newPage();await ready(page);
  await page.waitForTimeout(2000);
  await page.evaluate(()=>window.scrollTo({top:900,behavior:'smooth'}));await page.waitForTimeout(2200);
  await page.evaluate(()=>window.scrollTo({top:1750,behavior:'smooth'}));await page.waitForTimeout(2600); // exploded parcel
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'smooth'}));await page.waitForTimeout(1400);
  await page.getByRole('button',{name:/Track My Parcel/}).click();await page.waitForTimeout(3000); // tracking result + map
  await page.evaluate(()=>window.scrollTo({top:700,behavior:'smooth'}));await page.waitForTimeout(2200);
  await page.getByRole('link',{name:'Login'}).click();await page.waitForTimeout(1200);
  await page.getByRole('button',{name:/Super Admin/}).click();await page.waitForTimeout(2800); // dashboard
  await page.screenshot({path:path.join(out,'dashboard.png')});
  await page.evaluate(()=>window.scrollTo({top:650,behavior:'smooth'}));await page.waitForTimeout(2000);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'smooth'}));await page.waitForTimeout(600);
  await page.getByRole('button',{name:'Shipments',exact:true}).click();await page.waitForTimeout(2400);
  await page.getByRole('button',{name:'Dispatch center'}).click();await page.waitForTimeout(2400);
  await page.getByRole('button',{name:'Finance & COD'}).click();await page.waitForTimeout(2400);
  await page.getByRole('button',{name:'AI insights'}).click();await page.waitForTimeout(2600);
  const video=page.video();await ctx.close();
  fs.renameSync(await video.path(),path.join(out,'preview.webm'));
}
await browser.close();
console.log('console errors:',JSON.stringify(errors.slice(0,10)));
console.log('done');
