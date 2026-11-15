import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const MA=createRequire(import.meta.url)('./mine-analysis.js');const checks=[];const ok=n=>checks.push(n);
const D=(id,title,text,views,pub,extra={})=>({id,title,publishedAt:pub,detail:{readAt:'2026-11-15T00:00:00Z',chars:[...text].length,text},metrics:[{observedAt:'2026-11-15T00:00:00Z',views,...extra}]});
const long='구글 Antigravity 무료 제공. 1. 신청 2. 이메일 입력 3. 대기 '+'가나다라마바사 '.repeat(60);
const short='AI 과외 짧은 개그 (by 메타) 나: 알려줘.';
const top=[D('t1','구글 무료','1. '+long,12000,'2026-11-13T00:00:00Z'),D('t2','팔란티어 온톨로지','팔란티어 온톨로지 1) 객체 2) 관계 '+long,9000,'2026-11-13T01:00:00Z'),D('t3','YC 뇌','Y Combinator gbrain garry github stars '+long,8000,'2026-11-13T02:00:00Z'),D('t4','YC 뇌 번역','이거 진짜 미쳤다 Y Combinator gbrain garry github stars '+long,7000,'2026-11-13T03:00:00Z',{likes:70,replies:2,reposts:5,shares:70,views:7000})];
const low=[];for(let i=0;i<8;i++)low.push(D('l'+i,'개그 '+i+' (by 메타)',short+' '+i,40+i,'2026-11-13T0'+(i%9)+':30:00Z'));
const posts=[...top,...low];
const c=MA.maCauses(posts,{k:4});assert(c.ok&&c.k>=3);
const f=k=>c.features.find(x=>x.key===k);
assert.equal(f('long').strength,'강');assert.ok(f('meta').topRate===0&&f('meta').restRate>0.8&&f('meta').strength==='반대');ok('long-form is a strong factor and the (by 메타) signature is shown as absent from the top, not as a cause');
assert.ok(c.ctrlN>=3&&c.ctrlTops>=1&&/같은 시기 비교가 가능한 상위 글/.test(c.ageNote));ok('same-window controls (posted within 24h, views at most one fifth) are counted and reported');
assert.ok(c.pairs.length>=1&&c.pairs.some(p=>['t3','t4'].includes(p.a)&&['t3','t4'].includes(p.b)));ok('two top posts sharing a distinctive topic are paired');
assert.ok(c.rx.n===1&&Math.abs(c.rx.share-0.01)<1e-9&&Math.abs(c.rx.like-0.01)<1e-9);ok('reaction rates come only from posts that have reaction data');
assert.equal(f('morning').strength!=='강',true);ok('time of day is never rated strong (small sample)');
const noText=MA.maCauses(posts.map(p=>({id:p.id,title:p.title,metrics:p.metrics})));assert.equal(noText.ok,false);assert.match(noText.reason,/본문을 읽은 글/);ok('refuses to name causes from titles alone');
assert.equal(MA.maCauses(posts.slice(0,3)).ok,false);ok('refuses with fewer than 6 observed posts');
assert.match(c.caveat,/원인을 확정하지 못/);ok('states that the result is observational, not a confirmed cause');
console.log(JSON.stringify({passed:checks.length,checks},null,1));


