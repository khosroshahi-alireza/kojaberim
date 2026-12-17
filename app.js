const CAT={cafe:'کافه',restaurant:'رستوران',mall:'مال',escape_room:'اتاق فرار',bowling:'بولینگ',billiards:'بیلیارد',karting:'کارتینگ',paintball:'پینت‌بال',amusement_park:'شهربازی',cinema:'سینما',theater:'تئاتر',museum:'موزه',palace:'کاخ',gallery:'گالری',park:'پارک',nature_hiking:'طبیعت‌گردی',tower_view:'برج و منظره',game_center:'گیم‌سنتر',vr_gaming:'واقعیت مجازی',boardgame_cafe:'بردگیم‌کافه',workshop:'کارگاه',spa:'اسپا',historical:'تاریخی',bazaar:'بازار',street_walk:'پیاده‌روی شهری',sports:'ورزشی',kids:'کودک',other:'سایر'};
const ZONE={north:'شمال',center:'مرکز',south:'جنوب',east:'شرق',west:'غرب'};
const TIME={morning:'صبح',afternoon:'بعدازظهر',evening:'عصر',night:'شب'};
const $=id=>document.getElementById(id);
const S={zone:'',cat:'',budget:'',who:'',time:''};
let places=[],shown=new Set(),map,marker,last=[];
const fa=n=>Number(n).toLocaleString('fa-IR');
const arr=v=>Array.isArray(v)?v:[];
fetch('data/places.json').then(r=>r.json()).then(d=>{
  places=d.filter(p=>p.status!=='closed');
  $('count').textContent=fa(places.length);
  [...new Set(places.map(p=>p.category))].sort().forEach(c=>{const b=document.createElement('button');b.type='button';b.dataset.v=c;b.textContent=CAT[c]||c;$('cats').append(b)});
});
function score(p,f){
  if(f.cat&&p.category!==f.cat)return -1;
  if(f.zone&&p.area_zone!==f.zone)return -1;
  if(f.budget&&p.avg_cost_per_person_toman&&p.avg_cost_per_person_toman>f.budget)return -1;
  if(p.max_group_size&&f.people>p.max_group_size)return -1;
  let s=1+Math.random()*2;
  if(p.min_group_size&&f.people<p.min_group_size)s-=1.5;
  if(p.ideal_group_size)s+=Math.max(0,2-Math.abs(p.ideal_group_size-f.people)/2);
  if(f.who&&arr(p.suitable_for).includes(f.who))s+=2;else if(f.who)s-=1;
  if(f.time&&arr(p.best_time).includes(f.time))s+=1.5;
  if(p.confidence==='high')s+=.5;
  return s;
}
function pick(){
  const f={people:+$('people').textContent,zone:S.zone,cat:S.cat,budget:+S.budget,who:S.who,time:S.time};
  let c=places.map(p=>[score(p,f),p]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
  const fresh=c.filter(p=>!shown.has(p.id));
  if(!c.length){$('result').innerHTML='<div class="card">چیزی پیدا نشد. فیلترها را شل‌تر کنید.</div>';$('map').hidden=true;return}
  const p=(fresh.length?fresh:(shown.clear(),c))[0];
  shown.add(p.id);render(p);
}
function render(p){
  const q=encodeURIComponent((p.name_fa||'')+' '+(p.address_fa||'تهران'));
  const hasC=p.latitude&&p.longitude;
  const url=p.google_maps_url||(hasC?`https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`:`https://www.google.com/maps/search/?api=1&query=${q}`);
  const row=(l,v)=>v?`<div><small>${l}</small>${v}</div>`:'';
  const phones=arr(p.phone).join('، ');
  $('result').innerHTML=`<div class="card"><h2>${p.name_fa}</h2><div class="sub">${p.name_en||''}</div>
  <div class="tagrow"><span>${CAT[p.category]||p.category}</span>${p.subcategory?`<span>${p.subcategory}</span>`:''}<span>${ZONE[p.area_zone]||''}</span>${arr(p.vibe).map(v=>`<span>${v}</span>`).join('')}</div>
  <p>${p.description_fa||''}</p><div class="info">
  ${row('آدرس',p.address_fa)}${row('محله',p.neighborhood)}
  ${row('هزینه هر نفر',p.avg_cost_per_person_toman?fa(p.avg_cost_per_person_toman)+' تومان':'')}
  ${row('تعداد مناسب',p.ideal_group_size?fa(p.ideal_group_size)+' نفر':'')}
  ${row('ساعت کار',p.open_hours)}${row('بهترین زمان',arr(p.best_time).map(t=>TIME[t]||t).join('، '))}
  ${row('مدت پیشنهادی',p.duration_minutes?fa(p.duration_minutes)+' دقیقه':'')}
  ${row('تلفن',phones)}${row('مترو/اتوبوس',p.nearest_metro_or_bus)}
  ${p.website_or_instagram?row('وب/اینستاگرام',p.website_or_instagram):''}</div>
  ${p.confidence==='low'?'<div class="warn">⚠️ اطلاعات این مکان کم‌اعتماد است.</div>':''}
  <div class="actions"><a class="btn" href="${url}" target="_blank" rel="noopener">📍 مسیریابی / نقشه</a><button class="btn ghost" type="button" onclick="pick()">یکی دیگه 🔄</button></div></div>`;
  const m=$('map');
  if(hasC&&window.L){
    m.hidden=false;
    if(!map){map=L.map('map');L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map)}
    map.setView([p.latitude,p.longitude],15);
    if(marker)marker.remove();marker=L.marker([p.latitude,p.longitude]).addTo(map);
    setTimeout(()=>map.invalidateSize(),50);
  }else m.hidden=true;
  $('result').scrollIntoView({behavior:'smooth'});
}
$('form').addEventListener('submit',e=>{e.preventDefault();shown.clear();pick()});

document.addEventListener('click',e=>{const b=e.target.closest('.chips button');if(!b)return;const g=b.parentElement;g.querySelectorAll('button').forEach(x=>x.classList.remove('on'));b.classList.add('on');S[g.dataset.k]=b.dataset.v});
$('plus').onclick=()=>$('people').textContent=Math.min(50,+$('people').textContent+1);
$('minus').onclick=()=>$('people').textContent=Math.max(1,+$('people').textContent-1);
