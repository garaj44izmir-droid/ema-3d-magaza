// Apply narrow, checked integration points to the published scene. Original models,
// geometry, controller, renderer and historical previews remain untouched.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url);
const src=await readFile(new URL('assets/index-B-uLMVkz.js',root),'utf8');
let js=src;
function replace(a,b) {
  assert.equal(js.split(a).length,2,'Unexpected scene anchor '+a.slice(0,100));
  js=js.replace(a,()=>b);
}
function span(begin,end,code) {
  const i=js.indexOf(begin),j=js.indexOf(end,i+begin.length);
  assert(i>=0 && j>i,'Missing scene boundary '+begin);
  js=js.slice(0,i)+code+js.slice(j);
}
const start='fL=JSON.parse('+String.fromCharCode(96);
const end=String.fromCharCode(96)+'),Xz={fetchedAt:mL,products:fL}';
const rows=JSON.parse(src.split(start)[1].split(end)[0].replaceAll('\\\\','\\'));
assert.equal(rows.length,182);
assert.equal(new Set(rows.map(p=>p.id)).size,rows.length);
const models=rows.map(p=>{
  const {price,originalPrice,inStock,stock,image,thumb,remoteImage,description,shortDescription,url,variants,...design}=p;
  design.variants=variants.map(({id,label})=>({id,label}));
  return design;
});
span('mL="2026-11-23T12:30:14.528Z",',',Ve={PLATFORM_Y:', 'Xz={products:'+JSON.stringify(models)+'}');
replace('if(!h2.includes(n.origin))return;const e=n.data;', 'if(n.source!==window.parent||n.origin!==AM)return;const e=n.data;');
span('async function hee(n,e=1)','function gee(n)','');
replace('function Hee(){if(typeof window<"u")','function Hee(){const __view=__ui.useCatalog();if(typeof window<"u")');
replace('products:Xz.products||[],page:', 'products:Array.from(__view.products.values()),page:');
replace('function Gee(){const n=U.useMemo(()=>hL(Xz.products||[]),[]),e=U.useMemo(',
  'function Gee(){const __view=__ui.useCatalog(),'+
  '__layout=U.useMemo(()=>hL(Xz.products.map(p=>({...p,inStock:!!__view.products.get(p.id)?.inStock}))),[]),'+
  'n=U.useMemo(()=>__layout.flatMap(p=>{const live=__view.products.get(p.id);return live?[{...live,slot:p.slot}]:[]}),[__layout,__view.products]),e=U.useMemo(');
replace('[a,i]=U.useState(null),[r,s]=U.useState(!1),[o,c]=U.useState(e.open)',
  '[__picked,i]=U.useState(null),a=n.find(p=>p.id===__picked?.id)||null,[r,s]=U.useState(!1),[o,c]=U.useState(e.open)');
replace('[u,m]=U.useState(e.productId),[f,h]=U.useState(null),k=U.useRef(null)',
  '[u,m]=U.useState(e.productId),[__over,h]=U.useState(null),f=n.find(p=>p.id===__over?.id)||null,k=U.useRef(null)');
replace('[H,V]=U.useState(()=>eo?[]:Oee(n));','[__items,V]=U.useState(()=>eo?[]:Oee(n)),H=U.useMemo(()=>__cartView(__items,n),[__items,n]);');
span('ue=U.useCallback(async(Le,qe)=>{var se,ft;', 'const Ie=U.useCallback((Le,qe)=>',
  'ue=U.useCallback(async(p,v)=>{'+
  'if(!await __live.add(p,v))return false;'+
  'const key=p.id+"_"+v.id;V(rows=>rows.some(r=>r.key===key)?rows.map(r=>r.key===key?{...r,qty:r.qty+1}:r):'+
  '[...rows,{key,variantId:v.id,variantLabel:v.label,product:p,price:v.price,qty:1}]);return true},[]);'+
  'U.useEffect(()=>{if(a)__live.check(a.id)},[a?.id]);U.useEffect(()=>{eo&&vee()},[]);');
replace('g.jsx(xee,{product:Ce(a),','g.jsx(xee,{product:a,');
replace('pricesUpdatedAt:Xz.fetchedAt','pricesUpdatedAt:__view.time');
// Invalidate any detail selection by variant ID, not by the new variant's array index.
replace('const P=n.variants&&n.variants.length>0?n.variants:null,F=P?P[o]||P[0]:null,',
        'const P=n.variants&&n.variants.length>0?n.variants:null,F=P?P.find(v=>v.id===o)||P[0]:null,');
replace('P.map((J,re)=>g.jsxs("button",{onClick:()=>c(re),','P.map((J,re)=>g.jsxs("button",{onClick:()=>c(J.id),');
replace('re===o?"bg-ema-yellow text-black border-ema-yellow shadow"','J.id===F?.id?"bg-ema-yellow text-black border-ema-yellow shadow"');
span('g.jsxs("div",{className:'+String.fromCharCode(96)+'relative rounded-2xl p-4 h-60 flex items-center',
     'g.jsxs("div",{children:[g.jsxs("div",{className:"text-[11px] text-slate-400 font-medium",children:[n.topCategory',
     'g.jsx(__ui.Gallery,{product:n,variant:F,discount:V},n.id),');
replace('H>0?'+String.fromCharCode(96)+' ($'+'{H})'+String.fromCharCode(96)+':""','H>0?" ("+__qty(H)+")":""');
replace('L.stock||"Mevcut"','L.stock?__qty(L.stock):"Mevcut"');
// Keep the studio, its variant, the cart and the main product panel in sync.
replace('if(!n)return null;const T=o?w:t.find(L=>L.id===r)||w,I=o?x:null,',
  'U.useEffect(()=>{if(!n)return;const target=o?w:t.find(v=>v.id===r)||w;if(target)__live.check(target.id);if(o&&x)__live.check(x.id)},[n,r,o,w?.id,x?.id]);if(!n||!t.length)return null;const T=o?w:t.find(L=>L.id===r)||w,I=o?x:null,');
replace('D=L=>{var H;i(L,((H=L.variants)==null?void 0:H[0])||null),h(L.id),setTimeout(()=>h(null),1500)}',
  'D=async L=>{if(await i(L,L.variants?.[0])){h(L.id);setTimeout(()=>h(null),1500)}}');
replace('children:[g.jsxs("div",{className:"flex items-start justify-between gap-2",children:[g.jsxs("div",{children:[g.jsxs("div",{className:"flex items-center gap-1.5",children:[g.jsx("span",{className:"inline-block px-2 py-0.5 rounded bg-ema-yellow/15',
  'children:[g.jsxs("div",{className:"flex items-start justify-between gap-2",children:[L.thumb&&g.jsx("img",{className:"ema-studio-photo",src:L.thumb,alt:L.name}),g.jsxs("div",{children:[g.jsxs("div",{className:"flex items-center gap-1.5",children:[g.jsx("span",{className:"inline-block px-2 py-0.5 rounded bg-ema-yellow/15');
replace('children:so(k.price*k.qty)','children:k.unavailable?"Satışa kapalı":so(k.price*k.qty)');
replace('h=e.reduce((k,b)=>k+b.price*b.qty,0);return','__blocked=e.some(k=>k.unavailable),h=e.reduce((k,b)=>k+b.price*b.qty,0);return');
replace('children:so(h)})]}),c?g.jsx("p"','children:__blocked?"Sepeti kontrol edin":so(h)})]}),c?g.jsx("p"');
replace('c?g.jsxs("button",{onClick:u,className:"w-full py-3','c?g.jsxs("button",{onClick:__blocked?()=>gee("/cart"):u,className:"w-full py-3');
replace('g.jsx("span",{children:"Ödemeye Geç"})','g.jsx("span",{children:__blocked?"Site sepetini aç":"Ödemeye Geç"})');
replace('children:"Bu ürünler ematedarik.com.tr sepetinize eklendi. Ödeme adımında teslimat bilgilerinizi girip siparişinizi tamamlayabilirsiniz."',
        'children:__blocked?"Bir ürünün satış durumu değişti. Güncel sepetinizi kontrol edin.":"Ürünler site sepetinizde. Ödemeye geçmeden önce fiyatları ve adetleri kontrol edin."');

replace('title:"Tüm 182 ürünü kendi özel 1:1 3D şişe kalıbıyla stüdyoda 360° incele"', 'title:"Ürünleri 3D stüdyoda 360° incele"');
replace('placeholder:"182 ürün içinde ara ve 3D çevir..."', 'placeholder:t.length+" ürün içinde ara ve 3D çevir..."');
replace('g.jsxs("header",{className:"fixed top-3 left-3 right-3 z-[45]', 'g.jsxs("header",{className:"ema-scene-header fixed top-3 left-3 right-3 z-[45]');
replace('ref:w,className:"pointer-events-auto relative flex-1 max-w-md min-w-[200px]"','ref:w,className:"ema-finder pointer-events-auto relative flex-1 max-w-md min-w-[200px]"');
replace('className:"absolute left-0 right-0 mt-2 glass-panel rounded-2xl overflow-hidden shadow-2xl max-h-[65vh] overflow-y-auto"','className:"ema-matchbox absolute left-0 right-0 mt-2 glass-panel rounded-2xl overflow-hidden shadow-2xl max-h-[65vh] overflow-y-auto"');
replace('placeholder:"Ürün, marka veya kategori ara (örn. Gyeon, Menzerna, Glaco)..."','"aria-label":"Ürün, marka veya kategori ara",placeholder:"Ürün, marka veya kategori ara"');
replace('className:"text-xs font-semibold text-white truncate",children:z.name','className:"ema-match-name text-xs font-semibold text-white truncate",children:z.name');
replace('fixed top-[72px] bottom-20 right-3 z-40 w-[calc(100vw-24px)]','ema-product-panel fixed top-[72px] bottom-20 right-3 z-40 w-[calc(100vw-24px)]');

// The shelf uses a texture cache. Availability belongs in the cache key too.
// Keep the exact fractional price on narrow labels without an ellipsis.
replace('aspect:F/k6,pixelHeight:vQ,anisotropy:xQ}):null,[P,e.brand,e.price,e.name,F]',
        'aspect:F/k6,pixelHeight:vQ,anisotropy:xQ,soldOut:!e.inStock}):null,[P,e.brand,e.price,e.name,F,e.inStock]');
replace('o=a.anisotropy||8,c='+String.fromCharCode(96)+'$'+'{n}',
        'o=a.anisotropy||8,c='+String.fromCharCode(96)+'$'+'{a.soldOut?"out":"available"}-'+'$'+'{n}');
replace('x='+String.fromCharCode(96)+'₺$'+'{Math.round(Number(e||0)).toLocaleString("tr-TR")}'+String.fromCharCode(96),
        'x=so(e).replace(/,00$/,"")');
replace('b=h.title||f,w=!!h.title','b=(a.soldOut?"Tükendi • ":"")+(h.title||f),w=!!h.title');
replace('m.fillStyle="#f5c400",m.fillRect(0,0,T,i)','m.fillStyle=a.soldOut?"#f87171":"#f5c400",m.fillRect(0,0,T,i)');
replace('const j=Rh(m,x,F,"800",56*M,30*M);','const j=Rh(m,x,F,"800",56*M,18*M);');
replace('m.fillText(j.text,s-P,Math.round(94*M))','m.fillText(x,s-P,Math.round(94*M),F)');
replace('const L=F-j.width-Math.round(18*M);','const L=j.text===x?F-j.width-Math.round(18*M):0;');
replace('m.fillStyle="#ffffff",m.textAlign="left",m.fillText(D.text,I,Math.round(34*M))',
        'm.fillStyle=a.soldOut?"#fca5a5":"#ffffff",m.textAlign="left",m.fillText(D.text,I,Math.round(34*M))');
// Use the same size calculation as the bottle label, even if the name wraps.
replace('className:"flex items-center gap-2 mt-0.5",children:[g.jsx("span",{className:"text-xs font-extrabold text-ema-yellow",children:so(z.price)}),!z.inStock',
        'className:"flex flex-wrap items-center gap-2 mt-0.5",children:[g.jsx("span",{className:"text-xs font-extrabold text-ema-yellow",children:so(z.price)}),BY(z.name,z.brand).size&&g.jsx("span",{className:"text-[10px] font-bold text-white",children:BY(z.name,z.brand).size}),!z.inStock');

const mount='nC.createRoot(document.getElementById("root")).render(g.jsx(Li.StrictMode,{children:g.jsx(jee,{})}));';
replace(mount,
  'const __live=__create(Xz.products,EI,__notify),__ui=__renderers(U,g,__live);'+
  'if(!eo){if(window.parent===window)window.location.replace("https://ematedarik.com.tr/#3d-magaza");'+
  'else document.getElementById("root").textContent="3D mağazayı ematedarik.com.tr üzerinden açın.";}'+
  'else nC.createRoot(document.getElementById("root")).render(g.jsx(Li.StrictMode,{children:g.jsx(__ui.Gate,{exit:bee,children:g.jsx(jee,{})})}));');
js='import{createCatalog as __create,cartView as __cartView,renderers as __renderers,notify as __notify,stockLabel as __qty}from "./ema-live-v2.mjs";\n'+js;
assert(!js.includes('"originalPrice":'));
assert(!js.includes('2026-11-23T12:30:14.528Z'));
await writeFile(new URL('assets/ema-scene-v2.js',root),js);
console.log('Built',models.length,'models without historical prices or cached stock.');
