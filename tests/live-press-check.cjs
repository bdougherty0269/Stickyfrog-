// Optional live smoke test. Creates and removes one synthetic Firebase account.
// Delete the printed synthetic press request and its rate key after the run.
const {chromium}=require('playwright');
const {randomUUID,randomBytes}=require('node:crypto');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=process.argv.find(arg=>arg.startsWith('https://'))||'https://bdougherty0269.github.io/Stickyfrog-/';
const apiKey='AIzaSyDjvMN8gd2G8Sd1Byi2QI8zbDhytOvEh6U';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 if(process.argv.includes('--local'))for(const file of ['index.html','press-kit.js','booking.js']){
  const url=file==='index.html'?base:base+file;
  await page.route(url,route=>route.fulfill({status:200,contentType:file.endsWith('.js')?'text/javascript':'text/html',body:fs.readFileSync(path.join(__dirname,'..',file))}));
 }
 let token=null;
 try{
  await page.goto(base+'#press');
  await page.getByRole('button',{name:'Sign in to request a press kit',exact:true}).waitFor({timeout:30000});
  assert.equal(await page.locator('#sfPressForm').count(),0);
  console.log('Signed-out visitors cannot open the request form');
  await page.getByRole('button',{name:'Create free account',exact:true}).click();
  const email='press-ui-'+randomUUID()+'@example.invalid';
  const password='Sf!'+randomBytes(24).toString('base64url');
  await page.locator('#sfRegister [name=email]').fill(email);
  await page.locator('#sfRegister [name=password]').fill(password);
  await page.locator('#sfRegister [type=submit]').click();
  await page.locator('#sfPressForm').waitFor({timeout:30000});
  console.log('Free registration returns the visitor to the signed-in request form');
  const auth=await page.evaluate(async()=>{const {getAuth}=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js');const user=getAuth().currentUser;return {token:await user.getIdToken(),uid:user.uid};});
  token=auth.token;
  console.log('Synthetic account UID: '+auth.uid);
  assert.equal(await page.locator('#sfPressForm [name=email]').inputValue(),email);
  await page.locator('#sfPressForm [name=contactName]').fill('APP TEST - press request');
  await page.locator('#sfPressForm [name=organization]').fill('APP TEST - no real venue');
  await page.locator('#sfPressForm [name=reason]').fill('Synthetic end-to-end check. No press kit should be sent.');
  await page.locator('#sfPressForm [name=consent]').check();
  await page.locator('#sfPressForm [type=submit]').click();
  await page.getByRole('status').filter({hasText:'Request received!'}).waitFor({timeout:30000});
  const receipt=await page.locator('#sfPressForm [role=status]').innerText();
  const id=receipt.match(/Reference: ([a-f0-9-]{36})/)[1];
  console.log('Saved request reference: '+id);
  assert.equal(await page.locator('a[href$=".pdf"]').count(),0);
  const tests=await page.evaluate(async({token,id})=>{
   const call=async body=>{const response=await fetch('https://jwatfevnzgxovkxdeyvk.supabase.co/functions/v1/press-kit-requests',{method:'POST',headers:{'Content-Type':'application/json',apikey:'sb_publishable_2IoHvgnp8AT3nV50B36lyA_VWKlmBKS',Authorization:'Bearer '+token},body:JSON.stringify(body)});return {status:response.status,body:await response.json()};};
   const denied=[];for(const action of ['list','status','delete'])denied.push((await call({action,id,status:'sent'})).status);
   return {denied};
  },{token,id});
  assert.deepEqual(tests.denied,[403,403,403]);
  console.log('Signed-in ordinary account cannot read, mark sent or delete private requests');
  await page.locator('#sfPressForm [name=contactName]').fill('APP TEST - cooldown');
  await page.locator('#sfPressForm [name=reason]').fill('Synthetic immediate retry cooldown check.');
  await page.locator('#sfPressForm [name=consent]').check();
  await page.locator('#sfPressForm [type=submit]').click();
  await page.getByRole('status').filter({hasText:'Please wait about'}).waitFor({timeout:30000});
  console.log('Immediate second request is blocked with server cooldown feedback');
  await page.evaluate(()=>go('booking'));
  await page.locator('#sfBookingForm').waitFor({timeout:15000});
  console.log('Booking form remains available');
 }finally{
  if(!token){try{token=await page.evaluate(async()=>{const {getAuth}=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js');return getAuth().currentUser?.getIdToken();});}catch{}}
  if(token){const response=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:delete?key='+apiKey,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://bdougherty0269.github.io',Referer:'https://bdougherty0269.github.io/Stickyfrog-/'},body:JSON.stringify({idToken:token})});if(!response.ok)throw Error('Synthetic account cleanup failed: '+response.status);console.log('Synthetic Firebase account deleted');}
  await browser.close();
 }
})().catch(error=>{console.error(error.message);process.exitCode=1;});
