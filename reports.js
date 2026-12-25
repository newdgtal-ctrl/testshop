let adm={orders:[],buys:[],costs:{}},basket=[],view=[];
try{Object.assign(adm,JSON.parse(localStorage.hzadm))}catch{}
const keep=()=>{try{localStorage.hzadm=JSON.stringify(adm)}catch{alert('حافظه مرورگر پر است.')}};
const jd=s=>{const a=String(s).replace(/[۰-۹٠-٩]/g,c=>c.charCodeAt(0)&15).match(/\d+/g);return a?.length==3?a.map((x,i)=>i?x.padStart(2,'0'):x).join('/'):''};
function logBuy(p,qty,cost){
  if(cost)adm.costs[p.id]=cost;
  if(qty>0)adm.buys.push({id:Date.now()+Math.random(),date:today(),code:p.code,name:p.name,q:qty,buy:adm.costs[p.id]||0});
  keep();
}
function addOrder(o){
  for(const it of o.items){const p=db.products.find(p=>p.code==it.code);if(p){it.name=p.name;it.buy=adm.costs[p.id]||0;p.stock=Math.max(0,p.stock-it.q)}else it.name||=it.code}
  o.total=o.items.reduce((a,x)=>a+x.q*x.price,0);adm.orders.push(o);keep();save();render();alert('سفارش ثبت و موجودی کم شد.');
}
$('#paste').onclick=()=>{
  const m=$('#ocode').value.match(/(\d{8})\/(0\d{10})\/(\d\d)\s*\|([^|]*)\|\s*((?:[^,*|\n]+\*\d+\*\d+,?)+)/);
  if(!m)return alert('متن سفارش معتبر نیست.');
  const [,day,mobile,seq,name,list]=m;
  const o={id:Date.now(),no:`${day}/${mobile}/${seq}`,date:`${day.slice(0,4)}/${day.slice(4,6)}/${day.slice(6)}`,name:name.trim(),mobile,items:list.split(',').filter(Boolean).map(x=>{const [code,q,price]=x.split('*');return {code:code.trim(),q:+q,price:+price}})};
  if(adm.orders.some(y=>y.no==o.no))return alert('این سفارش قبلاً ثبت شده است.');
  if(!confirm(`${o.name}\n${o.items.map(i=>`${i.code} × ${i.q}: ${toman(i.price)}`).join('\n')}\nقیمت‌ها را بررسی کنید. ثبت شود؟`))return;
  $('#ocode').value='';addOrder(o);
};
const showBasket=()=>$('#basket').textContent=basket.map(i=>`${i.name} × ${fa(i.q)}`).join('، ');
$('#oadd').onclick=()=>{const p=db.products.find(p=>p.id==$('#oprod').value),q=num($('#oqty').value);if(!p||!q)return alert('کالا و تعداد را وارد کنید.');if(q>p.stock)return alert('موجودی کافی نیست.');basket=basket.filter(i=>i.code!=p.code).concat({code:p.code,name:p.name,q,price:final(p)});showBasket()};
$('#of').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),date=f.date?jd(f.date):today();
  if(!basket.length||!date)return alert('کالا اضافه کنید و تاریخ را درست بنویسید.');
  const items=basket;basket=[];showBasket();e.target.reset();addOrder({id:Date.now(),date,name:f.name,mobile:f.mobile,items})};
function delOrder(id){if(!confirm('سفارش حذف شود و موجودی برگردد؟'))return;const o=adm.orders.find(o=>o.id==id);for(const i of o.items){const p=db.products.find(p=>p.code==i.code);if(p)p.stock+=i.q}adm.orders=adm.orders.filter(x=>x!=o);keep();save();render()}
function delBuy(id){if(!confirm('این خرید از گزارش حذف شود؟'))return;adm.buys=adm.buys.filter(b=>b.id!=id);keep();render()}
function render(){
  $('#oprod').innerHTML=db.products.map(p=>`<option value="${p.id}">${esc(p.name)} (موجودی ${fa(p.stock)})</option>`).join('');
  const from=jd($('#from').value),to=jd($('#to').value),q=$('#rq').value.trim(),dq=jd(q),kind=$('#kind').value,sort=$('#sort').value;
  const inRange=x=>(!from||x.date>=from)&&(!to||x.date<=to);
  const orders=adm.orders.filter(o=>inRange(o)&&(!q||o.name.includes(q)||o.mobile.includes(q)||(dq&&o.date==dq)||o.no?.includes(q)));
  const buys=adm.buys.filter(inRange),sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
  const lines=orders.flatMap(o=>o.items);
  $('#sum').innerHTML=`سفارش‌ها: ${fa(orders.length)}<br>فروش: ${toman(sum(orders,o=>o.total))}<br>سود: ${toman(sum(lines,i=>i.buy?(i.price-i.buy)*i.q:0))}${lines.some(i=>!i.buy)?' (بدون کالاهای فاقد قیمت خرید)':''}<br>خرید: ${toman(sum(buys,b=>b.q*b.buy))}`;
  const by=f=>(a,b)=>sort=='new'?b.id>a.id?1:-1:(sort=='asc'?1:-1)*(f(a)-f(b));
  let html;
  if(kind=='orders'){
    orders.sort((a,b)=>sort=='new'?b.date.localeCompare(a.date):by(o=>o.total)(a,b));
    view=orders.map(o=>({'کد سفارش':o.no||'',تاریخ:o.date,نام:o.name,موبایل:o.mobile,مبلغ:o.total,کالاها:o.items.map(i=>`${i.name} × ${i.q}`).join('، ')}));
    html=orders.map(o=>`<div class="row"><span>${esc(o.date)} | ${esc(o.name)} | ${esc(o.mobile)}<br><small>${esc(o.no||'')}</small><br><small>${esc(o.items.map(i=>`${i.name} × ${i.q}`).join('، '))}</small><br><b>${toman(o.total)}</b></span><button onclick="delOrder(${+o.id})">حذف</button></div>`);
  }else if(kind=='items'){
    const m={};for(const o of orders)for(const i of o.items){const r=m[i.code]||={id:0,code:i.code,name:i.name,q:0,amount:0,list:[]};r.q+=i.q;r.amount+=i.q*i.price;r.list.push(`${o.date} - ${o.name} × ${i.q}`)}
    const rows=Object.values(m).sort((a,b)=>(sort=='asc'?1:-1)*(a.q-b.q));
    view=rows.map(r=>({کد:r.code,کالا:r.name,تعداد:r.q,مبلغ:r.amount}));
    html=rows.map(r=>`<details class="row"><summary>${esc(r.name)}: ${fa(r.q)} عدد، ${toman(r.amount)}</summary>${r.list.map(esc).join('<br>')}</details>`);
  }else{
    buys.sort((a,b)=>sort=='new'?b.id-a.id:by(x=>x.q*x.buy)(a,b));
    view=buys.map(b=>({تاریخ:b.date,کد:b.code,کالا:b.name,تعداد:b.q,'قیمت خرید':b.buy,جمع:b.q*b.buy}));
    html=buys.map(b=>`<div class="row"><span>${esc(b.date)} | ${esc(b.name)}<br><small>${fa(b.q)} × ${toman(b.buy)}</small></span><button onclick="delBuy(${+b.id})">حذف</button></div>`);
  }
  $('#rlist').innerHTML=html.join('')||'<p>موردی پیدا نشد.</p>';
}
for(const id of['from','to','rq','kind','sort'])$('#'+id).oninput=render;
$('#rx').onclick=()=>{if(!view.length)return alert('موردی نیست.');const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(view),'گزارش');XLSX.writeFile(wb,'report.xlsx')};
$('#bk').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(adm)]));a.download='backup-private.json';a.click()};
$('#rs').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(!x.orders||!x.buys||!x.costs)throw 0;if(!confirm('اطلاعات فعلی گزارش‌ها جایگزین شود؟'))return;adm=x;keep();render()}catch{alert('فایل معتبر نیست.')}};
$('#tabs').addEventListener('click',()=>db&&render());
