import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const MA=createRequire(import.meta.url)('./mine-analysis.js');const checks=[];const ok=n=>checks.push(n);
const P=(id,title,views)=>({id,title,metrics:[{observedAt:'2026-11-14T10:00:00Z',views}]});
const posts=[P('a','Y Combinator CEO가 GitHub에 뇌를 올렸어 진짜 미쳤다',18000),P('b','팔란티어에서 온톨로지 얘기할 때 철학책 덮어라',9200),P('c','이거 진짜 미쳤다 ㅋㅋㅋ 구글 이야기',9000),P('d','AI 과외 질문 (by 메타)',40),P('e','숙제 이야기 (by 메타)',30),P('f','또 다른 글 (by 메타)',25),P('g','일상 글 (by 메타)',20),P('h','평범한 글 (by 메타)',12),P('i','작은 글 (by 메타)',10),P('j','마지막 글 (by 메타)',5)];
{const a=MA.maAnalyze(posts);assert(a.ok&&a.n===10&&a.k===3);assert.deepEqual(a.top.map(x=>x.id),['a','b','c']);const meta=a.features.find(f=>f.key==='meta');assert.equal(meta.topCount,0);assert.equal(meta.flag,'rest');ok('top quartile is picked by observed views and the (by 메타) feature is flagged as more common in the rest');}
{const a=MA.maAnalyze(posts);assert(['adapt','challenge'].includes(a.angle));assert(a.angleWhy.length>10);assert(/상관관계/.test(a.caveat));ok('a recommended angle with a reason and a correlation-only caveat is always produced');}
{const a=MA.maAnalyze(posts.slice(0,5));assert.equal(a.ok,false);assert.match(a.reason,/최소 6건/);ok('too few observed posts means no analysis instead of a guess');}
{const a=MA.maAnalyze(posts);const hit=MA.maSeedBonus({hookTitle:'팔란티어 온톨로지 이야기',tags:['ai']},a),miss=MA.maSeedBonus({hookTitle:'점심 메뉴',tags:[]},a);assert(hit.bonus>0&&hit.bonus<=20&&hit.hits.length>0);assert.equal(miss.bonus,0);assert.equal(MA.maSeedBonus({hookTitle:'x'},{ok:false}).bonus,0);ok('seed bonus rewards overlap with top-post words, is capped at 20, and is zero without analysis');}
{const noObs=[...posts.slice(0,6),{id:'z',title:'관측 없음',metrics:[]}];const a=MA.maAnalyze(noObs);assert.equal(a.n,6);ok('posts without a views observation are ignored');}
console.log(JSON.stringify({passed:checks.length,checks},null,1));
