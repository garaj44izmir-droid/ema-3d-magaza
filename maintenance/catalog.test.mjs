import test from 'node:test';
import assert from 'node:assert/strict';
import {combine,createCatalog,cartView,stockLabel} from '../assets/ema-live-v2.mjs';

const model={id:'shelf',shape:'bottle',variants:[{id:'blue',label:'Mavi'}]};
const item=(price=100,stock=2,photo='current')=>({
  id:'shelf',name:'Bakım',slug:'bakim',brand:'Örnek',categories:[['Yıkama','Şampuan']],
  variants:[{id:'blue',price,stock,inStock:stock>0,images:[{id:photo,image:photo,thumb:'t-'+photo}]}]
});
const ok=(...products)=>({ok:true,products});

test('Shelf design is retained while the selected variant supplies the current details',()=>{
  const data=item(90,0);
  data.variants.push({...item(75,3,'other').variants[0],id:'green',sku:'GRN'});
  const p=combine(model,data);
  assert.equal(p.shape,model.shape);
  assert.equal(p.variants[0].id,'green');
  assert.equal(p.price,75);
  assert.equal(p.image,'other');
  assert.equal(p.thumb,'t-other');
  assert.equal(p.stock,3);
  assert.equal(p.leafCategory,'Şampuan');
  assert.equal(p.url,'https://ematedarik.com.tr/bakim');
  assert.equal(combine(model,null),null);
  assert.equal(combine(model,{...data,variants:[]}),null);
});

test('A late response cannot overwrite fresher prices, photos or stock',async()=>{
  let calls=0,finish,now=8000;
  const service=async()=>{
    ++calls;
    if(calls===1)return ok(item());
    if(calls===2)return new Promise(resolve=>{finish=resolve});
    return ok(item(85,1,'new'));
  };
  const store=createCatalog([model],service,()=>{},()=>now);
  await Promise.all([store.refresh(),store.refresh()]);
  assert.equal(calls,1);
  now+=8000;
  const job=store.check(model.id);
  await store.refresh(true);
  finish(ok(item(155,7,'stale')));
  await job;
  const p=store.get().products.get(model.id);
  assert.equal(p.price,85);
  assert.equal(p.stock,1);
  assert.equal(p.image,'new');
});

test('Changed price or stock prevents a stale add and immediately updates the cart view',async()=>{
  let current=item(),notices=[],added=0;
  const api=async(type,data)=>{
    if(type==='catalog-v2')return ok(current);
    assert.equal(type,'add-v2');
    assert.equal(data.variantId,'blue');
    const variant=current.variants[0];
    if(variant.price!==data.price)return {ok:false,reason:'price',product:current};
    if(!variant.inStock)return {ok:false,reason:'stock',product:current};
    added++;
    return {ok:true,product:current};
  };
  const store=createCatalog([model],api,n=>notices.push(n));
  await store.refresh();
  const get=()=>store.get().products.get(model.id);
  const first=get();
  const cart=[{product:first,qty:2,price:100,variantId:'blue'}];
  current=item(115,1,'fresh');
  assert.equal(await store.add(first,first.variants[0]),false);
  assert.equal(added,0);
  const line=cartView(cart,[get()])[0];
  assert.equal(line.price,115);
  assert.equal(line.product.image,'fresh');
  assert.equal(line.unavailable,true);
  assert.equal(await store.add(get(),get().variants[0]),true);
  current=item(115,0);
  assert.equal(await store.add(get(),get().variants[0]),false);
  assert.equal(added,1);
  assert.equal(get().inStock,false);
  assert.equal(notices.length,2);
  assert.equal(cartView(cart,[])[0].unavailable,true);
});

test('An unavailable catalog blocks adds and recovers on the next successful refresh',async()=>{
  let result=ok(item());
  const store=createCatalog([model],async()=>result);
  await store.refresh();
  const p=store.get().products.get(model.id);
  result=null;
  assert.equal(await store.refresh(true),false);
  assert.equal(store.get().error,true);
  assert.equal(await store.add(p,p.variants[0]),false);
  result=ok(item(125,8));
  await store.refresh(true);
  assert.equal(store.get().products.get(model.id).price,125);
  assert.equal(store.get().error,false);
  result=ok();
  await store.refresh(true);
  assert.equal(store.get().products.has(model.id),false);
});

test('The public storefront caps quantities at ten',()=>{
  assert.equal(stockLabel(1),'1');
  assert.equal(stockLabel(9),'9');
  assert.equal(stockLabel(10),'10+');
});
