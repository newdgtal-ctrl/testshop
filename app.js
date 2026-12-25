const DEF={settings:{title:'HOMEZEE',footer:'فروشگاه HOMEZEE',menu:['فروشگاه','سبد خرید','تماس با ما'],sec:4,news:'به HOMEZEE خوش آمدید',phone:'',email:'',social:'',p:'#1f5c52',bg:'#f4f6f5',t:'#1d2422',app:'eitaa',id:''},
products:[{id:1,code:'HZ-001',name:'ماگ سرامیکی',price:250000,sale:0,stock:10,desc:'نمونه محصول',cat:'آشپزخانه',img:''}]};
let db;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const num=s=>+String(s).replace(/[۰-۹٠-٩]/g,d=>d.charCodeAt(0)&15).replace(/\D/g,'');
const fa=n=>n.toLocaleString('fa-IR');
const toman=n=>fa(n)+' تومان';
const final=p=>p.sale||p.price;
async function load(){
  try{db=JSON.parse(localStorage.hz)}catch{try{db=await(await fetch('data.json',{cache:'no-store'})).json()}catch{db=structuredClone(DEF)}}
  theme();
}
function theme(){for(const k of['p','bg','t'])document.documentElement.style.setProperty('--'+k,db.settings[k])}
function today(){const d=Object.fromEntries(new Intl.DateTimeFormat('en-US-u-ca-persian',{year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return `${d.year}/${d.month}/${d.day}`}
