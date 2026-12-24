// Commerce data comes from the store's public search, never the design-time scene.
// The frame keeps the authored shelf positions, geometry and wrap textures by ID.
export const REFRESH_MS = 60000;
const DETAIL_RECHECK_MS = 6000;
const RETRY_MS = 12000;

export function combine(design, current) {
  if (!current || current.id !== design.id || !current.variants?.length) return null;
  const variants = current.variants.map((v,index) => {
    const prior = design.variants?.find(a => a.id === v.id);
    const label = current.variants.length===1 ? 'Standart'
      : (prior?.label && prior.label!=='Standart' ? prior.label : v.sku || 'Seçenek '+(index+1));
    return {...v,label};
  });
  const first = variants.find(v => v.inStock) || variants[0];
  if (first !== variants[0]) variants.unshift(...variants.splice(variants.indexOf(first),1));
  const pictures = first.images?.length ? first.images : variants.find(v=>v.images?.length)?.images || [];
  const main = pictures[0];
  const categories = current.categories || [];
  const levels = categories[0] || [];
  const brand = current.brand?.trim() || design.brand || 'EMA TEDARİK';
  return {
    ...design,
    id:current.id, name:current.name, slug:current.slug, url:'https://ematedarik.com.tr/'+encodeURIComponent(current.slug),
    brand, description:current.description, shortDescription:current.shortDescription,
    topCategory:levels[0] || 'Ürünler', subCategory:levels[1] || levels[0] || 'Genel',
    leafCategory:levels[levels.length-1] || '', categories,
    price:first.price, originalPrice:first.originalPrice, stock:first.stock, inStock:first.inStock,
    variants, photos:pictures, image:main?.image || null, thumb:main?.thumb || null, remoteImage:main?.image || null
  };
}

export function cartView(items, products) {
  return items.map(item=>{
    const p=products.find(p=>p.id===item.product.id);
    const v=p?.variants.find(v=>item.variantId ? v.id===item.variantId : v.label===item.variantLabel);
    if (!p || !v) return {...item,unavailable:true,product:{...item.product,image:null,thumb:null,inStock:false},price:null};
    const missing=!v.inStock || (!v.unlimited && v.stock<10 && v.stock<item.qty);
    const main=v.images?.[0];
    const preview=main ? {...p,image:main.image,thumb:main.thumb} : p;
    return {...item,product:preview,price:v.price,variantLabel:v.label,unavailable:missing};
  });
}

export function createCatalog(design, request, onNotice=()=>{}, time=Date.now) {
  const models=new Map(design.map(p=>[p.id,p]));
  const ids=[...models.keys()];
  const subscribers=new Set();
  const checked=new Map(), pending=new Map(), signatures=new Map(), adding=new Set();
  const versions=new Map();
  let revision=0, allRequest=null, refreshed=0;
  let state={products:new Map(), error:false, ready:false, time:0};
  function publish(changes) {
    state={...state,...changes};
    subscribers.forEach(fn=>fn());
  }
  function apply(subset, rows, ticket, full) {
    const byId=new Map(rows.filter(x=>x && models.has(x.id)).map(p=>[p.id,p]));
    const next=new Map(state.products);
    let changed=false;
    for (const id of subset) {
      if ((versions.get(id) || 0)>ticket) continue;
      versions.set(id,ticket);
      const row=byId.get(id);
      const sig=JSON.stringify(row || null);
      checked.set(id,time());
      if (signatures.get(id)===sig) continue;
      signatures.set(id,sig);
      const product=row && combine(models.get(id),row);
      if (product) next.set(id,product); else next.delete(id);
      changed=true;
    }
    if (full) refreshed=time();
    if (changed || (full && (!state.ready || state.error))) {
      publish({products:next, time:time(), ...(full ? {ready:true,error:!next.size} : {})});
    }
  }
  async function query(subset, full) {
    const ticket=++revision;
    try {
      const result=await request('catalog-v2',{ids:subset},12500);
      if (!result?.ok || !Array.isArray(result.products)) throw Error('catalog');
      apply(subset,result.products,ticket,full);
      return true;
    } catch {
      if (full && !state.error) publish({error:true});
      return false;
    }
  }
  function refresh(force=false) {
    if (allRequest) return allRequest;
    if (!force && state.ready && !state.error && time()-refreshed<DETAIL_RECHECK_MS) return Promise.resolve(true);
    allRequest=query(ids,true).finally(()=>{allRequest=null;});
    return allRequest;
  }
  function check(id) {
    if (!models.has(id)) return;
    if (allRequest) return allRequest;
    if (pending.has(id)) return pending.get(id);
    if (!state.ready || state.error || time()-(checked.get(id)||0)<DETAIL_RECHECK_MS) return;
    const job=query([id],false).finally(()=>pending.delete(id));
    pending.set(id,job);
    return job;
  }
  async function add(p,v) {
    if (!v || !v.inStock || !state.ready || state.error || adding.has(v.id)) return false;
    const current=state.products.get(p.id)?.variants.find(a=>a.id===v.id);
    if (!current?.inStock || current.price!==v.price) {
      onNotice('Ürün güncellendi. Lütfen fiyatı ve stok durumunu kontrol edin.');
      return false;
    }
    adding.add(v.id);
    const ticket=++revision;
    try {
      const reply=await request('add-v2',{productId:p.id,variantId:v.id,price:v.price},21000);
      if (reply && Object.hasOwn(reply,'product')) apply([p.id],reply.product?[reply.product]:[],ticket,false);
      if (reply?.ok) return true;
      const reason=reply?.reason;
      onNotice(reason==='price' ? 'Fiyat değişti. Yeni fiyatı kontrol edip tekrar ekleyin.'
        : reason==='stock' ? 'Bu seçenek artık satışta değil. Stok bilgisi yenilendi.'
        : reason==='network' ? 'Güncel fiyat alınamadı. Lütfen tekrar deneyin.'
        : 'Ekleme doğrulanamadı. Tekrar denemeden önce site sepetini kontrol edin.');
      return false;
    } finally { adding.delete(v.id); }
  }
  function start() {
    let timer, stopped=false;
    async function resume() {
      clearTimeout(timer);
      if (document.hidden || stopped) return;
      await refresh();
      if (document.hidden || stopped) return;
      clearTimeout(timer);
      const wait=state.error ? RETRY_MS : Math.max(1000,REFRESH_MS-(time()-refreshed));
      timer=setTimeout(resume,wait);
    }
    window.addEventListener('online',resume);
    window.addEventListener('focus',resume);
    window.addEventListener('pageshow',resume);
    document.addEventListener('visibilitychange',resume);
    resume();
    return ()=>{
      stopped=true;
      clearTimeout(timer);
      for(const event of ['online','focus','pageshow']) window.removeEventListener(event,resume);
      document.removeEventListener('visibilitychange',resume);
    };
  }
  return {get:()=>state,subscribe:fn=>{subscribers.add(fn);return ()=>subscribers.delete(fn);},refresh,check,add,start};
}

export function renderers(React,jsx,live) {
  const h=React.createElement;
  function useCatalog(){return React.useSyncExternalStore(live.subscribe,live.get);}
  function Gate({children,exit}) {
    const view=useCatalog();
    const [busy,setBusy]=React.useState(false);
    React.useEffect(live.start,[]);
    const unavailable=!view.ready || view.error;
    const retry=async()=>{setBusy(true);await live.refresh(true);setBusy(false);};
    const loading=busy || !view.error;
    return h(React.Fragment,null,
      view.ready && h('div',{style:{visibility:unavailable?'hidden':'visible'}},children),
      unavailable && h('section',{className:'ema-wait',role:'status'},
        h('div',null,h('strong',null,loading?'Ürünler güncelleniyor…':'Mağazaya bağlanılamadı'),
          h('p',null,loading?'Güncel fiyat ve stok bilgileri alınıyor.':'Fiyat ve stok bilgisi doğrulanamadı. Tekrar deneyin veya mağazaya dönün.'),
          view.error && h('button',{onClick:retry,disabled:busy},'Tekrar dene'),
          view.error && h('button',{onClick:exit},'Siteye dön'))));
  }
  function Gallery({product,variant,discount}) {
    const pictures=variant?.images?.length ? variant.images : (product.photos || []);
    const [active,setActive]=React.useState(0);
    const [large,enlarge]=React.useState(false);
    const photo=pictures[active]||pictures[0];
    const where=Math.max(0,pictures.indexOf(photo));
    const step=n=>setActive((where+n+pictures.length)%pictures.length);
    React.useEffect(()=>{setActive(0);enlarge(false)},[product.id,variant?.id,pictures[0]?.id]);
    return h('div',{className:'ema-gallery'},
      photo?h('button',{className:'ema-photo',type:'button',onClick:()=>enlarge(!large),
          'aria-label':large?'Fotoğrafı küçült':'Fotoğrafı büyüt','aria-pressed':large},
          h('img',{src:photo.image,alt:product.name,style:{height:large?'min(62vh, 440px)':'232px'},
            onError:e=>{if(e.currentTarget.src!==photo.thumb)e.currentTarget.src=photo.thumb;}}))
        :h('p',{className:'ema-blank'},'Ürün görseli yok'),
      h('b',{className:'ema-badge'},product.brand),
      !!discount && h('b',{className:'ema-badge ema-discount'},'%'+discount+' İNDİRİM'),
      pictures.length>1 && h('div',{className:'ema-strip'},
        h('button',{type:'button',onClick:()=>step(-1),'aria-label':'Önceki fotoğraf'},'‹'),
        h('span',null,(where+1)+' / '+pictures.length),
        h('button',{type:'button',onClick:()=>step(1),'aria-label':'Sonraki fotoğraf'},'›')));
  }
  return {Gate,Gallery,useCatalog};
}

let noticeTimer;
export function notify(text) {
  const tag=document.getElementById('ema-notice');
  if (!tag) return;
  clearTimeout(noticeTimer);
  tag.hidden=false;
  tag.textContent=text;
  noticeTimer=setTimeout(()=>{tag.hidden=true},4600);
}

export function stockLabel(qty) {
  return qty>=10 ? '10+' : String(qty);
}
