const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {JSDOM}=require('./dom/node_modules/jsdom');
const html=fs.readFileSync('index.html','utf8'),hold=fs.readFileSync('temporary-hold.js','utf8');
test('public routes show hold without public content, forms or merchandise links; owner route remains reachable',()=>{
 const dom=new JSDOM(html,{url:'https://bdougherty0269.github.io/Stickyfrog-/',runScripts:'outside-only'}),w=dom.window;
 w.scrollTo=()=>{};w.eval(hold);
 const scripts=[...w.document.querySelectorAll('script')].filter(s=>!s.src&&s.type!=='module');
 w.eval(scripts.find(s=>s.textContent.includes('function render()')).textContent);
 for(const route of ['home','shop','shows','wall','frogography','pit','membership','register','booking','press','drop']){
  w.location.hash=route;w.render();const main=w.document.getElementById('main');
  assert.match(main.textContent,/reorganizing, not disbanding/);assert.equal(main.querySelectorAll('form,a[href]').length,0);assert.equal(w.document.getElementById('nav').children.length,0);
 }
 w.sfAccess=()=>'<form id="owner-sign-in"><button>Sign in</button></form>';w.location.hash='login';w.render();assert(w.document.getElementById('owner-sign-in'));
 w.sfHoldOwner=()=>true;w.location.hash='admin';assert.equal(w.sfRenderHold(),false);assert.equal(w.document.body.classList.contains('sf-on-hold'),false);
 dom.window.close();
});
