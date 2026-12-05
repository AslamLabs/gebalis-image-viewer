(function(){'use strict';
const $=s=>document.querySelector(s);if(location.search.includes('demo'))document.documentElement.classList.add('demo');
const q=new URLSearchParams(location.search);const DEMO=q.has('demo');
const NATIVE=new Set(['jpg','jpeg','jpe','jfif','png','apng','gif','webp','bmp','avif','ico','svg']);
const T={
en:{app:'Gebalis Image Viewer',imgs:'images',img1:'image',search:'Search',carousel:'Carousel',grid:'Grid',more:'More',full:'Full screen',rot:'Rotate',open:'Open folder',openImg:'Open an image…',openFolder:'Open a folder…',zin:'Zoom in',zout:'Zoom out',prev:'Previous',next:'Next',slide:'Slideshow',emptyH:'Your photos go here',emptyP:'Open a folder of images, or use "Open with" on any picture to browse the pictures next to it.',noMatch:'No images match your search.',lang:'Language',speed:'Slideshow speed',sec:'s',fit:'Fit to window',actual:'Actual size (100%)',rl:'Rotate left',rr:'Rotate right',close:'Close',codec:'Windows cannot decode this .{x} file yet. Install the free codec from the Microsoft Store (for HEIC/HEIF: "HEIF Image Extensions"; for AVIF: "AV1 Video Extension"; for JXL: "JPEG XL Image Extension"), then reopen it.',broken:'This image could not be loaded.',folderErr:'Could not open the folder: ',slideOn:'Slideshow started',slideOff:'Slideshow stopped',hint:'Wheel = zoom, drag = move, double-click = full screen',noImg:'No images in this folder.',hdr:'Journal pages and editing come in the next stages.'},
ar:{app:'عارض الصور',imgs:'صورة',img1:'صورة',search:'بحث',carousel:'الشرائح',grid:'شبكة',more:'المزيد',full:'ملء الشاشة',rot:'تدوير',open:'فتح فولدر',openImg:'فتح صورة…',openFolder:'فتح فولدر…',zin:'تكبير',zout:'تصغير',prev:'السابق',next:'التالي',slide:'عرض شرائح',emptyH:'صورك هتظهر هنا',emptyP:'افتح فولدر فيه صور، أو اختار "فتح باستخدام" على أي صورة عشان تتصفح الصور اللي جنبها.',noMatch:'مفيش صور مطابقة للبحث.',lang:'اللغة',speed:'سرعة عرض الشرائح',sec:'ث',fit:'ملاءمة الشاشة',actual:'الحجم الحقيقي (100%)',rl:'تدوير لليسار',rr:'تدوير لليمين',close:'إغلاق',codec:'ويندوز مش قادر يفتح ملف .{x} ده لسه. نزّل الإضافة المجانية من متجر مايكروسوفت (لـ HEIC/HEIF: "HEIF Image Extensions"، لـ AVIF: "AV1 Video Extension"، لـ JXL: "JPEG XL Image Extension") وافتحه تاني.',broken:'مش قادر أحمّل الصورة دي.',folderErr:'مقدرتش أفتح الفولدر: ',slideOn:'بدأ عرض الشرائح',slideOff:'وقف عرض الشرائح',hint:'العجلة = تكبير، سحب = تحريك، دبل كليك = ملء الشاشة',noImg:'مفيش صور في الفولدر ده.',hdr:'صفحات اليوميات والتعديل في المراحل الجاية.'}};
let THEME=(localStorage.getItem('theme')==='glass')?'glass':'dark';
let lang=localStorage.getItem('lang')||((navigator.language||'').startsWith('ar')?'ar':'en');if(q.get('lang'))lang=q.get('lang');
const tt=k=>(T[lang][k]||T.en[k]||k);
const post=m=>{try{window.chrome.webview.postMessage(m)}catch(e){}};
const IMGB=window.__imgBase||'https://img.app/';
let gen=0,items=[],L=[],cur=0,dirName='',dirPath='',viewMode='flow',filter='',playing=false,timer=null,speed=+(localStorage.getItem('speed')||3000);
let FAST='';
const rotMap=new Map();let cv={z:1,px:0,py:0};let toastT=0;
const ICON_PLAY='<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M8 5.5v13l11-6.5z"/></svg>',ICON_PAUSE='<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>';
const fUrl=(i,conv)=>items[i].p?pUrl(items[i].p,0,conv||!NATIVE.has(items[i].e)):DEMO?items[i].u:IMGB+((conv||!NATIVE.has(items[i].e))?'c':'f')+'/'+gen+'_'+i;
const tUrl=(i,w)=>items[i].p?pUrl(items[i].p,w||360):DEMO?items[i].u:'https://img.app/t/'+gen+'_'+i+'?w='+(w||360);
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2200)}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---------- language ----------
function applyLang(){setTimeout(()=>{if(typeof lBuild==='function'&&lOn){lRoots();lBuild();lRefresh(false)}},0);document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 const set=(s,k)=>{const e=$(s);if(e)e.title=tt(k)};
 set('#bflow','carousel');set('#bgrid','grid');set('#bsearch','search');set('#bfold','openFolder');set('#bimg','openImg');set('#bset','set');set('#amore','set');set('#ahide','hide');set('#vhide','hide');set('#afull','full');set('#arot','rot');set('#aopen','open');set('#play','slide');set('#zin','zin');set('#zout','zout');set('#prev','prev');set('#next','next');
 set('#vzo','zout');set('#vzi','zin');set('#vfit','fit');set('#v11','actual');set('#vrl','rl');set('#vrr','rr');set('#vplay','slide');set('#vclose','close');
 $('#sin').placeholder=tt('search');$('#eh').textContent=tt('emptyH');$('#ep').textContent=tt('emptyP');$('#eopen').textContent=tt('openFolder');
 buildMenu();updateHeader()}
function updateHeader(){if(jOn)return;$('#tt').textContent=items.length?dirName:tt('app');$('#ts').textContent=items.length?(L.length===items.length?items.length:L.length+' / '+items.length)+' '+tt(items.length===1?'img1':'imgs'):'';
 $('#empty').classList.toggle('show',!L.length);if(!L.length){$('#eh').textContent=items.length?tt('noMatch'):tt('emptyH');$('#ep').textContent=items.length?'':tt('emptyP');$('#eopen').style.display=items.length?'none':''}}

// ---------- menu ----------
function buildMenu(){const m=$('#menu');m.innerHTML=`<button data-a="folder">${esc(tt('openFolder'))}</button><button data-a="file">${esc(tt('openImg'))}</button><hr><div class="row">${esc(tt('speed'))}<select id="spd">${[2,3,5,8].map(s=>`<option value="${s*1000}"${s*1000===speed?' selected':''}>${s} ${tt('sec')}</option>`).join('')}</select></div><div class="row">${esc(tt('lang'))}<select id="lsel"><option value="en"${lang==='en'?' selected':''}>English</option><option value="ar"${lang==='ar'?' selected':''}>العربية</option></select></div><hr><div class="row" style="opacity:.6;font-size:12px;line-height:1.5">${esc(tt('hdr'))}</div>`;
 m.querySelector('[data-a=folder]').onclick=()=>{closeMenu();post('pick:folder')};m.querySelector('[data-a=file]').onclick=()=>{closeMenu();post('pick:file')};
 $('#spd').onchange=e=>{speed=+e.target.value;localStorage.setItem('speed',speed);if(playing){stopShow();startShow()}};
 $('#lsel').onchange=e=>{lang=e.target.value;localStorage.setItem('lang',lang);applyLang();layout()}}
const closeMenu=()=>$('#menu').classList.remove('show');
$('#bfold').onclick=e=>{e.stopPropagation();post('pick:folder')};
$('#bimg').onclick=e=>{e.stopPropagation();post('pick:file')};
$('#bset').onclick=e=>{e.stopPropagation();setOpen()};
$('#amore').onclick=e=>{e.stopPropagation();setOpen()};
document.addEventListener('mousedown',e=>{if(!e.target.closest('#menu'))closeMenu()});

// ---------- data ----------
window.__folder=function(d){if(jOn&&!jEd)jExit();gen=d.gen;dirName=d.name;dirPath=d.dir;items=d.items.map(x=>({n:x.n,e:x.e,s:x.s,p:d.dir.replace(/[\\\/]+$/,'')+'\\'+x.n}));filter='';$('#sin').value='';rotMap.clear();applyFilter();cur=Math.max(0,d.sel>=0?L.indexOf(d.sel):0);try{localStorage.setItem('last',dirPath)}catch(e){}try{hidOpenKey='';if(d.sel>=0&&items[d.sel]&&HID.has(favKey(items[d.sel].p))){hidOpenKey=favKey(items[d.sel].p);applyFilter();cur=Math.max(0,L.indexOf(d.sel))}}catch(e){}try{if(d.sel>=0&&localStorage.getItem('openfs')!=='0'&&!lOn&&!edOn){setTimeout(()=>{try{if(L.length&&!viewerOn())openViewer()}catch(e){}},0)}}catch(e){}
 try{if(viewerOn()&&!edOn){const cp=L.length?items[L[cur]].p:'';if(cp&&FAST&&cp===FAST){$('#vcnt').textContent=(cur+1)+' / '+L.length}else if(L.length){showViewer()}}}catch(e){}
 if(!items.length)toast(tt('noImg'));resetCv();rebuildGrid();updateHeader();clearCards();layout();paint()};
window.__err=function(m){toast(tt('folderErr')+m)};
const b64dec=s=>{try{return decodeURIComponent(escape(atob(String(s).replace(/-/g,'+').replace(/_/g,'/'))))}catch(e){return ''}};
window.__fastopen=function(p){try{if(!p)return;FAST=p;const n=baseName(p),d=n.lastIndexOf('.');items=[{n:n,e:d>=0?n.slice(d+1).toLowerCase():'',s:0,p:p}];filter='';applyFilter();cur=0;if(localStorage.getItem('openfs')!=='0'){openViewer()}else{rebuildGrid();updateHeader();layout();paint()}}catch(e){}};
function applyFilter(){const f=filter.trim().toLowerCase();L=[];for(let i=0;i<items.length;i++){if(hidIs(items[i].p||(dirPath?dirPath.replace(/[\\\/]+$/,'')+'\\'+items[i].n:'')))continue;if(!f||items[i].n.toLowerCase().includes(f))L.push(i)}}
const rotOf=i=>rotMap.get(i)||0;
function aspOf(i){let a=items[i].asp;if(!a)return 1.3;if(rotOf(i)%180!==0)a=1/a;return Math.max(.6,Math.min(2,a))}

// ---------- carousel ----------
const flow=$('#flow'),cards=new Map();let W=0,Hh=0,centerIdx=-1;
function geom(){const r=flow.getBoundingClientRect();W=r.width;Hh=Math.max(120,Math.min(r.height*.86,640,r.width*.72))}
function clearCards(){for(const el of cards.values())el.remove();cards.clear();centerIdx=-1}
function makeCard(i){const el=document.createElement('div');el.className='cd';el.dataset.i=i;
 const p=new Image();p.onload=()=>{el.style.backgroundImage='url("'+p.src+'")';const a=p.naturalWidth/p.naturalHeight;if(Math.abs((items[i].asp||0)-a)>.001){items[i].asp=a;if(L[cur]===i)layout()}};p.src=tUrl(i);
 el.onclick=()=>{const k=L.indexOf(i);if(k!==cur)go(k-cur)};flow.appendChild(el);return el}
function layout(){if(!L.length){clearCards();try{gcSync()}catch(e){};return}if(cur>=L.length)cur=L.length-1;geom();const ci=L[cur];
 const cw0=Math.min(Hh*aspOf(ci),W*.62),sw=Hh*.6,k=Hh/420,ang=58,cosA=Math.cos(ang*Math.PI/180),gap=34*k+8;
 const keep=new Set();
 for(let d=-12;d<=12;d++){const k2=cur+d;if(k2<0||k2>=L.length)continue;const i=L[k2];keep.add(i);let el=cards.get(i);if(!el){el=makeCard(i);cards.set(i,el)}
  const ad=Math.abs(d),sg=Math.sign(d);let w=d===0?cw0:sw;
  el.style.width=w+'px';el.style.height=Hh*(d===0?1:Math.max(.78,1-.035*ad))+'px';el.style.marginLeft=(-w/2)+'px';el.style.marginTop=(-parseFloat(el.style.height)/2)+'px';
  let x=0,z=0,ry=0;if(d!==0){x=sg*(cw0/2+10*k+sw*cosA/2+(ad-1)*gap);z=-40-Math.sqrt(ad)*50;ry=-sg*ang}
  el.style.transform='translateX('+x+'px) translateZ('+z+'px) rotateY('+ry+'deg)';el.style.zIndex=100-ad;el.style.opacity=ad>9?Math.max(0,1-(ad-9)*.34):1;
  el.classList.toggle('c',d===0);
  if(d===0&&centerIdx!==i){unmountCenter();mountCenter(el,i)}}
 for(const [i,el] of cards)if(!keep.has(i)){el.remove();cards.delete(i)}
 if(centerIdx>=0&&cards.get(centerIdx)){const cw=parseFloat(cards.get(centerIdx).style.width);applyView(cards.get(centerIdx).querySelector('img.v'),cw,Hh,cv,rotOf(centerIdx),centerIdx)}
 updateUi();try{gcSync()}catch(e){}}
function unmountCenter(){if(centerIdx>=0){const el=cards.get(centerIdx);if(el){const v=el.querySelector('img.v');if(v)v.remove();const m=el.querySelector('.cm');if(m)m.remove()}}centerIdx=-1}
function mountCenter(el,i){centerIdx=i;const im=new Image();im.className='v';im.draggable=false;im.style.opacity=0;
 let conv=false;im.onload=()=>{items[i].nw=im.naturalWidth;items[i].nh=im.naturalHeight;const a=im.naturalWidth/im.naturalHeight;items[i].asp=a;im.style.opacity=1;if(centerIdx===i)layout()};
 im.onerror=()=>{if(!conv&&!DEMO&&NATIVE.has(items[i].e)){conv=true;im.src=fUrl(i,true);return}const m=document.createElement('div');m.className='cm';m.textContent=NATIVE.has(items[i].e)?tt('broken'):tt('codec').replace('{x}',items[i].e);el.appendChild(m)};
 im.src=fUrl(i);el.appendChild(im)}
function applyView(im,bw,bh,st,r,idx){if(!im||!im.naturalWidth)return;const nw=im.naturalWidth,nh=im.naturalHeight,odd=r%180!==0,rw=odd?nh:nw,rh=odd?nw:nh,base=Math.min(bw/rw,bh/rh),s=base*st.z;
 im.style.width=nw*s+'px';im.style.height=nh*s+'px';im.style.transform='translate(-50%,-50%) translate('+st.px+'px,'+st.py+'px) rotate('+r+'deg)'}
function glassBg(){let e=$('#glassbg');if(!e){e=document.createElement('div');e.id='glassbg';document.body.appendChild(e)}return e}
let glassUrl='';
function glassPaint(){if(THEME!=='glass')return;try{
 const i=L[cur],it=i==null?null:items[i];
 const p=it?(it.p||(dirPath?dirPath.replace(/[\\\/]+$/,'')+'\\'+it.n:null)):null;
 const u=it?((it.u&&DEMO)?it.u:(p?pUrl(p,900):'')):'';
 if(u)glassUrl=u;
 const e=glassBg();if(glassUrl)e.style.backgroundImage='url("'+glassUrl+'")';}catch(e){}}
function applyTheme(){try{document.body.classList.toggle('glass',THEME==='glass');if(THEME==='glass'){glassBg();glassPaint()}}catch(e){}try{post('theme:bar:'+THEME)}catch(e){}try{gbarTheme()}catch(e){}}
function setTheme(t){THEME=(t==='glass')?'glass':'dark';try{localStorage.setItem('theme',THEME)}catch(e){}applyTheme();try{if(lOn){lSide();lRefresh(false)}else{layout();paint()}}catch(e){}try{setPaint()}catch(e){}}
function resetCv(){cv={z:1,px:0,py:0}}
function go(d){if(!L.length)return;cur=(cur+d+L.length*50)%L.length;resetCv();layout();paint();if(viewerOn())showViewer()}
function goTo(k){cur=Math.max(0,Math.min(L.length-1,k));resetCv();layout();paint();if(viewerOn())showViewer()}
function updateUi(){const n=L.length;$('#cnt').innerHTML=(n?cur+1:0)+' <i>/ '+n+'</i>';const s=$('#seek');s.max=Math.max(0,n-1);s.value=cur;$('#zl').textContent=Math.round(cv.z*100)+'%';
 $('#play').innerHTML=playing?ICON_PAUSE:ICON_PLAY;$('#vplay').innerHTML=playing?ICON_PAUSE:ICON_PLAY;
 document.querySelectorAll('.g.sel').forEach(e=>e.classList.remove('sel'));const g=$('#grid').children[cur];if(g)g.classList.add('sel');try{updateFavBtn()}catch(e){}try{glassPaint()}catch(e){}}

// zoom / pan on the center card
function zoomAt(st,f,cx,cy,min,max){const z2=Math.max(min,Math.min(max,st.z*f));const r=z2/st.z;st.px=cx-(cx-st.px)*r;st.py=cy-(cy-st.py)*r;st.z=z2;if(st.z<=1.001&&min>=1){st.px=0;st.py=0}}
function cardRect(){const el=cards.get(centerIdx);return el?el.getBoundingClientRect():null}
flow.addEventListener('wheel',e=>{e.preventDefault();const el=e.target.closest('.cd.c');
 if(el){const r=el.getBoundingClientRect();zoomAt(cv,e.deltaY<0?1.18:1/1.18,e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2),1,16);layout()}
 else{if(Date.now()-lastWheel>140){lastWheel=Date.now();go(e.deltaY>0?1:-1)}}},{passive:false});let lastWheel=0;
let drag=null;
flow.addEventListener('pointerdown',e=>{const el=e.target.closest('.cd.c');if(!el||e.button!==0)return;drag={x:e.clientX,y:e.clientY,px:cv.px,py:cv.py,moved:false};el.setPointerCapture(e.pointerId);if(cv.z>1)el.classList.add('pan')});
flow.addEventListener('pointermove',e=>{if(!drag||cv.z<=1)return;cv.px=drag.px+e.clientX-drag.x;cv.py=drag.py+e.clientY-drag.y;drag.moved=true;layout()});
flow.addEventListener('pointerup',e=>{drag=null;const el=cards.get(centerIdx);if(el)el.classList.remove('pan')});
flow.addEventListener('dblclick',e=>{if(e.target.closest('.cd.c'))openViewer()});

// ---------- colors from the current image ----------
let paintTok=0;
function paint(){const i=L[cur];if(i==null)return;const tok=++paintTok;
 if(DEMO&&items[i].col){setColors(items[i].col);return}
 const p=new Image();if(!DEMO)p.crossOrigin='anonymous';p.onload=()=>{if(tok!==paintTok)return;try{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(p,0,0,16,16);const d=x.getImageData(0,0,16,16).data;let r=0,g=0,b=0,wt=0;
  for(let k=0;k<d.length;k+=4){const mx=Math.max(d[k],d[k+1],d[k+2]),mn=Math.min(d[k],d[k+1],d[k+2]),sat=(mx-mn)/255,w=.25+sat*2;r+=d[k]*w;g+=d[k+1]*w;b+=d[k+2]*w;wt+=w}setColors([r/wt,g/wt,b/wt])}catch(e){}};p.src=tUrl(i,48)}
function rgb2hsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0,l=(mx+mn)/2;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,s,l]}
function hsl2rgb(h,s,l){h/=360;const f=(p,q,t)=>{if(t<0)t+=1;if(t>1)t-=1;return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*(2/3-t)*6:p};if(s===0)return[l*255,l*255,l*255];const q2=l<.5?l*(1+s):l+s-l*s,p=2*l-q2;return[f(p,q2,h+1/3)*255,f(p,q2,h)*255,f(p,q2,h-1/3)*255]}
function setColors(c){const [h,s]=rgb2hsl(c[0],c[1],c[2]);const ss=Math.min(.62,.18+s*.55);const a=hsl2rgb(h,ss,.30),b=hsl2rgb(h,ss*.9,.12),ac=hsl2rgb(h,Math.min(1,s+.25),.76);const st=document.body.style;
 st.setProperty('--c1','rgb('+a.map(Math.round)+')');st.setProperty('--c2','rgb('+b.map(Math.round)+')');st.setProperty('--ac','rgb('+ac.map(Math.round)+')');post('caption:'+a.map(Math.round).join(','))}

// ---------- grid ----------
let gridIO=null;
function rebuildGrid(){const g=$('#grid');g.innerHTML='';if(gridIO)gridIO.disconnect();
 gridIO=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const el=e.target;gridIO.unobserve(el);const i=+el.dataset.i;el.style.backgroundImage='url("'+tUrl(i,240)+'")'}},{root:g,rootMargin:'300px'});
 const fr=document.createDocumentFragment();L.forEach((i,k)=>{const d=document.createElement('div');d.className='g';d.dataset.i=i;d.innerHTML='<span>'+esc(items[i].n)+'</span>';d.onclick=()=>{goTo(k);setView('flow')};d.ondblclick=()=>openViewer();fr.appendChild(d);gridIO.observe(d)});g.appendChild(fr)}
function setView(v){viewMode=v;document.body.classList.toggle('gridv',v==='grid');$('#bflow').classList.toggle('on',v==='flow');$('#bgrid').classList.toggle('on',v==='grid');if(v==='grid'){updateUi();const g=$('#grid').children[cur];if(g)g.scrollIntoView({block:'center'})}else layout()}
$('#bflow').onclick=()=>setView('flow');$('#bgrid').onclick=()=>setView('grid');

// ---------- search ----------
$('#bsearch').onclick=()=>{const b=$('#sbox');b.classList.toggle('show');if(b.classList.contains('show'))$('#sin').focus();else{$('#sin').value='';doSearch('')}};
$('#sin').oninput=e=>doSearch(e.target.value);
function doSearch(v){filter=v;const keep=L[cur];applyFilter();const k=L.indexOf(keep);cur=k>=0?k:0;resetCv();rebuildGrid();updateHeader();clearCards();layout();paint()}

// ---------- slideshow ----------
function startShow(){if(!L.length)return;playing=true;clearInterval(timer);timer=setInterval(()=>{if(L.length>1)go(1)},speed);updateUi()}
function stopShow(){playing=false;clearInterval(timer);updateUi()}
function toggleShow(){if(playing){stopShow();toast(tt('slideOff'))}else{startShow();toast(tt('slideOn'))}}
$('#play').onclick=toggleShow;$('#vplay').onclick=toggleShow;

// ---------- buttons ----------
$('#prev').onclick=()=>go(-1);$('#next').onclick=()=>go(1);
$('#seek').oninput=e=>goTo(+e.target.value);
$('#zin').onclick=()=>{zoomAt(cv,1.25,0,0,1,16);layout()};$('#zout').onclick=()=>{zoomAt(cv,1/1.25,0,0,1,16);layout()};
$('#arot').onclick=()=>rotateCur(90);
function rotateCur(deg){const i=L[cur];if(i==null)return;rotMap.set(i,((rotOf(i)+deg)%360+360)%360);resetCv();layout();if(viewerOn()){vv={z:1,px:0,py:0};layoutViewer()}}
$('#afull').onclick=openViewer;$('#aopen').onclick=()=>post('pick:folder');$('#eopen').onclick=()=>post('pick:folder');
$('#afav').onclick=()=>{const p=curPath();if(p)favAskThen(p)};try{const vf=$('#vfav');if(vf)vf.onclick=()=>{const p=curPath();if(p)favAskThen(p)}}catch(e){}
$('#ahide').onclick=()=>{const p=curPath();if(p)hidDo([p],true)};try{$('#vhide').onclick=()=>{const p=curPath();if(p)hidDo([p],true)}}catch(e){}
$('#aedit').onclick=()=>{const p=curPath();if(p&&window.__edit)window.__edit(p,false)};

// ---------- fullscreen viewer ----------
const V=$('#viewer'),vimg=$('#vimg');let vv={z:1,px:0,py:0},vtok=0,idleT=0;
const viewerOn=()=>V.classList.contains('show');
function openViewer(){if(!L.length)return;V.classList.add('show');post('fs:1');vv={z:1,px:0,py:0};showViewer();wake()}
function closeViewer(){V.classList.remove('show');post('fs:0');layout()}
function showViewer(){const i=L[cur];if(i==null)return;const tok=++vtok;$('#vname').textContent=items[i].n;$('#vcnt').textContent=(cur+1)+' / '+L.length;vv={z:1,px:0,py:0};$('#vmsg').style.display='none';vimg.style.opacity=.55;
 vimg.onload=null;vimg.src=tUrl(i,360);const p=new Image();let conv=false;p.onload=()=>{if(tok!==vtok)return;items[i].nw=p.naturalWidth;items[i].nh=p.naturalHeight;vimg.onload=()=>{vimg.style.opacity=1;layoutViewer()};vimg.src=p.src};
 p.onerror=()=>{if(tok!==vtok)return;if(!conv&&!DEMO&&NATIVE.has(items[i].e)){conv=true;p.src=fUrl(i,true);return}const m=$('#vmsg');m.style.display='grid';m.textContent=NATIVE.has(items[i].e)?tt('broken'):tt('codec').replace('{x}',items[i].e)};p.src=fUrl(i);
 vimg.onload=()=>{layoutViewer()};if(vimg.complete)layoutViewer()}
function vBase(){const i=L[cur],r=rotOf(i),nw=vimg.naturalWidth||1,nh=vimg.naturalHeight||1,odd=r%180!==0,rw=odd?nh:nw,rh=odd?nw:nh;return Math.min(innerWidth/rw,innerHeight/rh)}
function layoutViewer(){const i=L[cur];if(i==null)return;applyView(vimg,innerWidth,innerHeight,vv,rotOf(i),i);$('#vzl').textContent=Math.round(vv.z*100)+'%'}
V.addEventListener('wheel',e=>{e.preventDefault();zoomAt(vv,e.deltaY<0?1.2:1/1.2,e.clientX-innerWidth/2,e.clientY-innerHeight/2,.2,30);layoutViewer()},{passive:false});
let vd=null;vimg.addEventListener('pointerdown',e=>{vd={x:e.clientX,y:e.clientY,px:vv.px,py:vv.py};vimg.setPointerCapture(e.pointerId);vimg.classList.add('pan')});
vimg.addEventListener('pointermove',e=>{if(!vd)return;vv.px=vd.px+e.clientX-vd.x;vv.py=vd.py+e.clientY-vd.y;layoutViewer()});
vimg.addEventListener('pointerup',()=>{vd=null;vimg.classList.remove('pan')});
vimg.addEventListener('dblclick',e=>{if(vv.z>1.01){vv={z:1,px:0,py:0}}else{zoomAt(vv,2.5,e.clientX-innerWidth/2,e.clientY-innerHeight/2,.2,30)}layoutViewer()});
$('#vclose').onclick=closeViewer;$('#vprev').onclick=()=>go(-1);$('#vnext').onclick=()=>go(1);
$('#vzi').onclick=()=>{zoomAt(vv,1.25,0,0,.2,30);layoutViewer()};$('#vzo').onclick=()=>{zoomAt(vv,1/1.25,0,0,.2,30);layoutViewer()};
$('#vfit').onclick=()=>{vv={z:1,px:0,py:0};layoutViewer()};
$('#v11').onclick=()=>{const i=L[cur],r=rotOf(i),nwR=items[i].nw||vimg.naturalWidth,nhR=items[i].nh||vimg.naturalHeight,odd=r%180!==0,rw=odd?nhR:nwR,rh=odd?nwR:nhR;const fit=Math.min(innerWidth/rw,innerHeight/rh);vv={z:1/fit,px:0,py:0};layoutViewer()};
$('#vrl').onclick=()=>rotateCur(-90);$('#vrr').onclick=()=>rotateCur(90);
function wake(){V.classList.remove('idle');clearTimeout(idleT);idleT=setTimeout(()=>{if(viewerOn()&&!vd)V.classList.add('idle')},2600)}
V.addEventListener('mousemove',wake);V.addEventListener('pointerdown',wake);

// ---------- keyboard ----------
addEventListener('keydown',e=>{if(document.querySelector('#dlg.show,#jpick.show'))return;if(edOn){edKey(e);return}const C=e.code||'';const ctrl=e.ctrlKey||e.metaKey;
 if(C==='KeyV'&&ctrl&&!(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))&&!jEd){e.preventDefault();post('clip:paste');return}
 if(C==='KeyS'&&ctrl&&!jEd){e.preventDefault();const p=lOn?(LIB.sel.size===1?[...LIB.sel][0]:null):curPath();if(lOn&&LIB.sel.size>1)ctxDo('conv',[...LIB.sel],{save:true});else if(p)ctxDo('conv',[p],{save:true});return}
 if(lOn){if(e.target&&e.target.tagName==='INPUT'){if(C==='Escape')e.target.blur();return}if(C==='Escape'){if(LIB.sel.size)lSelClear();else lHide()}else if(C==='Delete'&&LIB.sel.size)ctxDo('del',[...LIB.sel]);else if(C==='KeyA'&&ctrl){e.preventDefault();LIB.view.forEach(v=>LIB.sel.add(v.p));lSelBar();lPaintAll()}return}
 if(jOn||jEd){jKey(e);return}
 if(C==='Delete'&&!(e.target&&e.target.tagName==='INPUT')){const p=curPath();if(p)ctxDo('del',[p]);return}
 if(e.target&&e.target.tagName==='INPUT'){if(C==='Escape'){e.target.blur()}return}
 if(viewerOn()){wake()}
 if(C==='ArrowRight'||C==='PageDown'){go(1)}else if(C==='ArrowLeft'||C==='PageUp'){go(-1)}
 else if(C==='Home'){goTo(0)}else if(C==='End'){goTo(L.length-1)}
 else if(C==='Equal'||C==='NumpadAdd'){if(viewerOn()){$('#vzi').click()}else $('#zin').click()}
 else if(C==='Minus'||C==='NumpadSubtract'){if(viewerOn()){$('#vzo').click()}else $('#zout').click()}
 else if(C==='Digit0'||C==='Numpad0'){if(viewerOn())$('#vfit').click();else{resetCv();layout()}}
 else if(C==='KeyR'){rotateCur(e.shiftKey?-90:90)}
 else if(C==='Space'){e.preventDefault();toggleShow()}
 else if(C==='KeyF'||C==='Enter'){viewerOn()?closeViewer():openViewer()}
 else if(C==='KeyG'){setView(viewMode==='grid'?'flow':'grid')}
 else if(C==='Escape'){if(viewerOn())closeViewer();else closeMenu()}
 else if(C==='KeyO'&&ctrl){post('pick:folder')}else if(C==='Slash'&&!ctrl){e.preventDefault();$('#sbox').classList.add('show');$('#sin').focus()}});
addEventListener('resize',()=>{layout();if(viewerOn())layoutViewer()});

// ---------- journal: data + pages carousel ----------
Object.assign(T.en,{jr:'Journal',page:'Page',pages:'pages',newPage:'New page',edit:'Edit',rename:'Rename',del:'Delete',left:'Move earlier',right:'Move later',expPng:'Export PNG',back:'Back',addImgs:'Add images',fromFolder:'From folder',fromPc:'From computer…',addTxt:'Add text',front:'Bring to front',backk:'Send to back',frame:'Frame',round:'Rounded',rot90:'Rotate 90°',bold:'Bold',ital:'Italic',dirT:'Text direction',alL:'Left',alC:'Center',alR:'Right',bg:'Page color',delItem:'Remove',delAsk:'Delete this page? The photos on your computer are not touched.',ok:'OK',cancel:'Cancel',addSel:'Add selected',pickH:'Pick images from the current folder',noFolder:'Open a folder first to pick from it.',saved:'Saved: ',defTxt:'Write here…',noPages:'No journal pages yet. Press + to create the first one.',hdr:'Fonts: Cairo, Amiri and Tajawal are bundled under the SIL Open Font License 1.1 (see app/fonts/OFL.txt).',sizeT:'Font size'});
Object.assign(T.ar,{jr:'اليوميات',page:'صفحة',pages:'صفحة',newPage:'صفحة جديدة',edit:'تعديل',rename:'تغيير الاسم',del:'حذف',left:'تقديم',right:'تأخير',expPng:'تصدير PNG',back:'رجوع',addImgs:'إضافة صور',fromFolder:'من الفولدر',fromPc:'من الجهاز…',addTxt:'إضافة نص',front:'لقدّام',backk:'لورا',frame:'إطار',round:'حواف دائرية',rot90:'تدوير 90°',bold:'عريض',ital:'مائل',dirT:'اتجاه النص',alL:'يسار',alC:'وسط',alR:'يمين',bg:'لون الصفحة',delItem:'إزالة',delAsk:'تمسح الصفحة دي؟ الصور اللي على جهازك مش هتتأثر.',ok:'تمام',cancel:'إلغاء',addSel:'إضافة المحدد',pickH:'اختار صور من الفولدر الحالي',noFolder:'افتح فولدر الأول عشان تختار منه.',saved:'اتحفظ: ',defTxt:'اكتب هنا…',noPages:'مفيش صفحات لسه. دوس + عشان تعمل أول صفحة.',hdr:'الخطوط: Cairo وAmiri وTajawal متضمنة بترخيص SIL Open Font License 1.1 (شوف app/fonts/OFL.txt).',sizeT:'حجم الخط'});
const FONTS=['Cairo','Amiri','Tajawal','Noto Naskh Arabic','Noto Kufi Arabic','Reem Kufi','Lateef','Markazi Text','El Messiri','Lemonada','Harmattan','Scheherazade New','Segoe UI','Tahoma','Arial','Traditional Arabic','Sakkal Majalla'];
const PW=1200,PH=800;
let J={pages:[],cur:0},jOn=false,jEd=null,jSel=null,jSaveT=0;
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const b64=p=>btoa(unescape(encodeURIComponent(p))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const jUrl=(p,w)=>(DEMO||/^(file|https?):/.test(p))?p:IMGB+(w?'jt/':'j/')+b64(p)+(w?'?w='+w:'');
function jSave(){if(DEMO)return;clearTimeout(jSaveT);jSaveT=setTimeout(()=>post('jsave:'+JSON.stringify(J)),350)}
window.__journal=function(d){J.pages=(d.pages||[]).filter(p=>p&&p.id&&Array.isArray(p.items));J.cur=Math.max(0,Math.min(J.pages.length-1,d.cur|0));if(jOn&&!jEd){jClear();jLayout()}};
const bx=(a,b,c)=>Math.max(a,Math.min(b,c));
function styleItem(d,it){d.style.left=it.x+'px';d.style.top=it.y+'px';d.style.width=it.w+'px';d.style.height=it.h+'px';d.style.transform='rotate('+(it.r||0)+'deg)';d.style.zIndex=it.z||1;
 if(it.t==='img'){d.style.padding=it.frame?'12px':'0';d.style.background=it.frame?'#fff':'transparent';d.style.boxShadow=it.frame?'0 6px 18px rgba(0,0,0,.28)':'0 3px 12px rgba(0,0,0,.22)';const rd=it.round?'28px':(it.frame?'3px':'2px');d.style.borderRadius=rd;const im=d.querySelector('img');if(im)im.style.borderRadius=it.round?'18px':'0'}}
function styleText(tx,it){tx.style.fontFamily="'"+it.font+"','Segoe UI','Tahoma',sans-serif";tx.style.fontSize=it.size+'px';tx.style.color=it.color;tx.style.fontWeight=it.b?700:400;tx.style.fontStyle=it.i?'italic':'normal';tx.style.textAlign=it.al;tx.style.direction=it.dir;}
function elFor(it,w){const d=document.createElement('div');d.className='ji '+it.t;d.dataset.id=it.id;
 if(it.t==='img'){const im=new Image();im.draggable=false;im.src=jUrl(it.p,w);d.appendChild(im)}else{const tx=document.createElement('div');tx.className='tx';tx.textContent=it.text;styleText(tx,it);d.appendChild(tx)}
 styleItem(d,it);return d}
function drawPage(pg,host,w){host.innerHTML='';host.style.background=pg.bg||'#fbf7ee';[...pg.items].sort((a,b)=>(a.z||0)-(b.z||0)).forEach(it=>host.appendChild(elFor(it,w)))}
function newTextItem(z){return{id:uid(),t:'txt',x:300,y:300,w:420,h:160,r:0,z,text:tt('defTxt'),font:lang==='ar'?'Cairo':'Segoe UI',size:36,color:'#2b2b2b',b:0,i:0,al:lang==='ar'?'right':'left',dir:lang==='ar'?'rtl':'ltr'}}

// carousel of pages
const jv=document.createElement('div');jv.id='jv';jv.innerHTML='<div id="jflow"></div><div id="jacts"></div><div id="jbar"></div>';document.body.appendChild(jv);
const jflow=$('#jflow'),jcards=new Map();
function jClear(){for(const e of jcards.values())e.remove();jcards.clear()}
function jCard(pg){const el=document.createElement('div');el.className='pc';const g=document.createElement('div');g.className='pg';el.appendChild(g);drawPage(pg,g,500);const n=document.createElement('div');n.className='pn';n.textContent=pg.name;el.appendChild(n);
 el.onclick=()=>{const k=J.pages.indexOf(pg);if(k===J.cur)jOpen(k);else{J.cur=k;jLayout();jSave()}};jflow.appendChild(el);return el}
function jLayout(){const n=J.pages.length;$('#tt').textContent=tt('jr');$('#ts').textContent=n+' '+tt('pages');
 const acts=$('#jacts');const B=(id,k,cls)=>'<button class="jb '+(cls||'')+'" data-a="'+id+'">'+esc(tt(k))+'</button>';
 acts.innerHTML=B('new','newPage','')+(n?B('edit','edit')+B('ren','rename')+B('exp','expPng')+B('l','left')+B('r','right')+B('del','del','dng'):'');
 acts.querySelectorAll('button').forEach(b=>b.onclick=()=>jAct(b.dataset.a));
 $('#jbar').innerHTML=n?'<button class="ib" id="jp" style="width:34px;height:34px"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><span>'+(J.cur+1)+' <i>/ '+n+'</i></span><button class="ib" id="jn" style="width:34px;height:34px"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>':'<span style="font-weight:500;opacity:.8">'+esc(tt('noPages'))+'</span>';
 const jp=$('#jp');if(jp){jp.onclick=()=>jGo(-1);$('#jn').onclick=()=>jGo(1)}
 const r=jflow.getBoundingClientRect(),Wd=r.width,H=Math.max(120,Math.min(r.height*.86,640,r.width*.5));
 const cw=Math.min(H*1.5,Wd*.62),ch=cw/1.5,sw=cw*.62,k=H/420,ang=58,cosA=Math.cos(ang*Math.PI/180),gap=30*k+8;const keep=new Set();
 for(let d=-8;d<=8;d++){const kk=J.cur+d;if(kk<0||kk>=n)continue;const pg=J.pages[kk];keep.add(pg.id);let el=jcards.get(pg.id);if(!el){el=jCard(pg);jcards.set(pg.id,el)}
  const ad=Math.abs(d),sg=Math.sign(d),w=d===0?cw:sw,h=w/1.5;el.style.width=w+'px';el.style.height=h+'px';el.style.marginLeft=(-w/2)+'px';el.style.marginTop=(-h/2)+'px';el.firstChild.style.transform='scale('+(w/PW)+')';el.lastChild.textContent=pg.name;
  let x=0,z=0,ry=0;if(d!==0){x=sg*(cw/2+10*k+sw*cosA/2+(ad-1)*gap);z=-40-Math.sqrt(ad)*50;ry=-sg*ang}
  el.style.transform='translateX('+x+'px) translateZ('+z+'px) rotateY('+ry+'deg)';el.style.zIndex=100-ad;el.style.opacity=ad>6?Math.max(0,1-(ad-6)*.4):1;el.classList.toggle('c',d===0)}
 for(const [id,el] of jcards)if(!keep.has(id)){el.remove();jcards.delete(id)}}
function jGo(d){const n=J.pages.length;if(!n)return;J.cur=(J.cur+d+n*50)%n;jLayout();jSave()}
jflow.addEventListener('wheel',e=>{e.preventDefault();if(Date.now()-lastWheel>140){lastWheel=Date.now();jGo(e.deltaY>0?1:-1)}},{passive:false});
function jEnter(){jOn=true;document.body.classList.add('jv');$('#bjournal').classList.add('on');closeMenu();jClear();jLayout()}
function jExit(){jOn=false;document.body.classList.remove('jv');$('#bjournal').classList.remove('on');updateHeader();layout()}
const jbtn=document.createElement('button');jbtn.className='rb';jbtn.id='bjournal';jbtn.innerHTML='<svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6"/></svg>';$('#top .grp').appendChild(jbtn);
jbtn.onclick=()=>jOn?jExit():jEnter();
function jAsk(title,val,cb){let m=$('#jpick');if(!m){m=document.createElement('div');m.id='jpick';document.body.appendChild(m)}
 m.innerHTML='<div class="bx" style="width:min(420px,92vw)"><h3></h3><div class="jtb" style="border:0;background:none;padding:0"><input type="text" style="flex:1;height:38px"></div><div class="rw"><button class="jb" data-k="c"></button><button class="jb on" data-k="o"></button></div></div>';
 m.querySelector('h3').textContent=title;const inp=m.querySelector('input');inp.value=val;m.querySelector('[data-k=c]').textContent=tt('cancel');m.querySelector('[data-k=o]').textContent=tt('ok');m.classList.add('show');inp.focus();inp.select();
 const done=ok=>{m.classList.remove('show');if(ok&&inp.value.trim())cb(inp.value.trim())};m.querySelector('[data-k=c]').onclick=()=>done(0);m.querySelector('[data-k=o]').onclick=()=>done(1);inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();done(1)}else if(e.key==='Escape'){e.preventDefault();done(0)}else if(e.key.indexOf('Arrow')===0){navMove(e,m,()=>done(0),bs=>bs[0])}else e.stopPropagation()}}
function jAct(a){const n=J.pages.length;
 if(a==='new'){J.pages.splice(n?J.cur+1:0,0,{id:uid(),name:tt('page')+' '+(n+1),bg:'#fbf7ee',items:[]});J.cur=n?J.cur+1:0;jSave();jOpen(J.cur)}
 else if(a==='edit')jOpen(J.cur);
 else if(a==='ren'){const p=J.pages[J.cur];jAsk(tt('rename'),p.name,v=>{p.name=v;jSave();jLayout()})}
 else if(a==='del'){const pg=J.pages[J.cur];askDlg({title:tt('del'),msg:tt('delAsk'),ok:tt('dDelete'),danger:1}).then(ok=>{if(ok){const k=J.pages.indexOf(pg);if(k<0)return;J.pages.splice(k,1);J.cur=Math.max(0,Math.min(J.cur,J.pages.length-1));jSave();jClear();jLayout()}})}
 else if(a==='l'&&J.cur>0){const p=J.pages.splice(J.cur,1)[0];J.pages.splice(--J.cur,0,p);jSave();jLayout()}
 else if(a==='r'&&J.cur<n-1){const p=J.pages.splice(J.cur,1)[0];J.pages.splice(++J.cur,0,p);jSave();jLayout()}
 else if(a==='exp')jExport(J.pages[J.cur])}
addEventListener('resize',()=>{if(jOn&&!jEd)jLayout();if(jEd)jFit()});

// ---------- journal: page editor ----------
const jed=document.createElement('div');jed.id='jed';
jed.innerHTML='<div class="jtb" id="jtop"></div><div class="jtb" id="jctx"></div><div id="jwrap"><div id="jst"></div></div>';document.body.appendChild(jed);
const jst=$('#jst'),jwrap=$('#jwrap');let jsc=1;
const jfind=id=>jEd.items.find(i=>i.id===id);
const maxZ=()=>jEd.items.reduce((m,i)=>Math.max(m,i.z||0),0),minZ=()=>jEd.items.reduce((m,i)=>Math.min(m,i.z||0),0);
function jOpen(k){J.cur=k;jEd=J.pages[k];jSel=null;jed.classList.add('show');jTop();jRender();jCtx();jFit()}
function jClose(){if(jEd&&document.activeElement)document.activeElement.blur();jEd=null;jSel=null;jed.classList.remove('show');jSave();jClear();jLayout()}
function jFit(){const r=jwrap.getBoundingClientRect(),m=24;jsc=Math.max(.1,Math.min((r.width-m*2)/PW,(r.height-m*2)/PH));jst.style.transform='translate('+(r.width-PW*jsc)/2+'px,'+(r.height-PH*jsc)/2+'px) scale('+jsc+')';jst.style.setProperty('--k',1/jsc)}
function jTop(){const t=$('#jtop');const b=(a,k,c)=>'<button class="jb '+(c||'')+'" data-a="'+a+'">'+esc(tt(k))+'</button>';
 t.innerHTML=b('back','back')+'<span class="nm">'+esc(jEd.name)+'</span><span class="sp"></span>'+b('addimg','fromFolder')+b('addpc','fromPc')+b('addtx','addTxt')+'<label title="'+esc(tt('bg'))+'" style="display:flex;align-items:center"><input type="color" id="jbg" value="'+jEd.bg+'"></label>'+b('exp','expPng','on');
 t.querySelectorAll('button').forEach(x=>x.onclick=()=>jTopAct(x.dataset.a));$('#jbg').oninput=e=>{jEd.bg=e.target.value;jst.style.background=jEd.bg;jSave()}}
function jTopAct(a){if(a==='back')jClose();else if(a==='addpc')post('pick:imgs');else if(a==='addimg')jFolderPick();
 else if(a==='addtx'){const it=newTextItem(maxZ()+1);jEd.items.push(it);jRender();jSelect(it.id);jSave()}
 else if(a==='exp')jExport(jEd)}
function jRender(){drawPage(jEd,jst,1600);jst.style.background=jEd.bg;if(jSel&&!jfind(jSel))jSel=null;markSel()}
function jSelect(id){jSel=id;markSel();jCtx()}
function markSel(){jst.querySelectorAll('.hd').forEach(h=>h.remove());jst.querySelectorAll('.ji').forEach(d=>{const on=d.dataset.id===jSel;d.classList.toggle('sel',on);if(on){const a=document.createElement('div');a.className='hd rs';a.dataset.m='rs';const o=document.createElement('div');o.className='hd ro';o.dataset.m='ro';d.appendChild(a);d.appendChild(o)}})}
function jUpd(it){const d=jst.querySelector('.ji[data-id="'+it.id+'"]');if(!d)return;styleItem(d,it);const tx=d.querySelector('.tx');if(tx)styleText(tx,it)}
function jCtx(){const c=$('#jctx');const it=jSel&&jfind(jSel);if(!it){c.innerHTML='';return}
 const b=(a,k,on,tx)=>'<button class="jb '+(on?'on':'')+'" data-a="'+a+'" title="'+esc(tt(k))+'">'+(tx||esc(tt(k)))+'</button>';
 let h=b('front','front')+b('back','backk')+b('r90','rot90');
 if(it.t==='img')h+=b('frame','frame',it.frame)+b('round','round',it.round);
 else h+='<button class="fbtn" id="jf" title="'+esc(tt('pickFont'))+'" style="font-family:&quot;'+it.font+'&quot;">'+esc(it.font)+'</button><input type="number" id="jsz" min="8" max="400" value="'+it.size+'" title="'+esc(tt('sizeT'))+'"><input type="color" id="jcol" value="'+it.color+'">'+b('b','bold',it.b,'<b>B</b>')+b('i','ital',it.i,'<i>I</i>')+b('al:left','alL',it.al==='left','⟸')+b('al:center','alC',it.al==='center','≡')+b('al:right','alR',it.al==='right','⟹')+b('dir','dirT',false,it.dir==='rtl'?'RTL ⇄':'LTR ⇄');
 h+='<span class="sp"></span>'+b('del','delItem',false).replace('class="jb ','class="jb dng ');c.innerHTML=h;
 c.querySelectorAll('button').forEach(x=>x.onclick=()=>jItemAct(x.dataset.a));
 const f=$('#jf');if(f){const _o=it.font;fontBtn(f,()=>it.font,{preview:x=>{it.font=x;jUpd(it)},restore:()=>{it.font=_o;jUpd(it)},commit:x=>{it.font=x;jUpd(it);jSave()}});$('#jsz').oninput=e=>{it.size=bx(8,400,+e.target.value||36);jUpd(it);jSave()};$('#jcol').oninput=e=>{it.color=e.target.value;jUpd(it);jSave()}}}
function jItemAct(a){const it=jfind(jSel);if(!it)return;
 if(a==='front')it.z=maxZ()+1;else if(a==='back')it.z=minZ()-1;else if(a==='r90')it.r=((it.r||0)+90)%360;
 else if(a==='frame')it.frame=it.frame?0:1;else if(a==='round')it.round=it.round?0:1;else if(a==='b')it.b=it.b?0:1;else if(a==='i')it.i=it.i?0:1;
 else if(a.startsWith('al:'))it.al=a.slice(3);else if(a==='dir'){it.dir=it.dir==='rtl'?'ltr':'rtl';it.al=it.dir==='rtl'?'right':'left'}
 else if(a==='del'){jEd.items=jEd.items.filter(x=>x!==it);jSel=null;jRender();jCtx();jSave();return}
 jUpd(it);jCtx();jSave()}
let jdr=null;
jst.addEventListener('pointerdown',e=>{const el=e.target.closest('.ji');if(!el){jSelect(null);return}if(e.target.isContentEditable)return;const it=jfind(el.dataset.id);if(!it)return;if(jSel!==it.id)jSelect(it.id);
 const m=e.target.closest('.hd');const r=el.getBoundingClientRect();jdr={m:m?m.dataset.m:'mv',x:e.clientX,y:e.clientY,it,ox:it.x,oy:it.y,ow:it.w,oh:it.h,cx:r.left+r.width/2,cy:r.top+r.height/2,moved:false};el.setPointerCapture(e.pointerId);e.preventDefault()});
jst.addEventListener('pointermove',e=>{if(!jdr)return;const d=jdr,it=d.it,dx=(e.clientX-d.x)/jsc,dy=(e.clientY-d.y)/jsc;d.moved=true;
 if(d.m==='mv'){it.x=Math.round(d.ox+dx);it.y=Math.round(d.oy+dy)}
 else if(d.m==='rs'){const a=-(it.r||0)*Math.PI/180,lx=dx*Math.cos(a)-dy*Math.sin(a),ly=dx*Math.sin(a)+dy*Math.cos(a);it.w=Math.max(50,Math.round(d.ow+lx));it.h=it.t==='img'?Math.round(it.w*d.oh/d.ow):Math.max(40,Math.round(d.oh+ly));
  const cs=Math.cos(-a),sn=Math.sin(-a),ex=(it.w-d.ow)/2,ey=(it.h-d.oh)/2,ccx=d.ox+d.ow/2+ex*cs-ey*sn,ccy=d.oy+d.oh/2+ex*sn+ey*cs;it.x=Math.round(ccx-it.w/2);it.y=Math.round(ccy-it.h/2)}
 else if(d.m==='ro'){let a=Math.atan2(e.clientY-d.cy,e.clientX-d.cx)*180/Math.PI+90;if(a<0)a+=360;if(e.shiftKey)a=Math.round(a/15)*15;else{const s=Math.round(a/90)*90;if(Math.abs(a-s)<4)a=s}it.r=Math.round(a)%360}
 jUpd(it)});
jst.addEventListener('pointerup',()=>{if(jdr&&jdr.moved)jSave();jdr=null});
jst.addEventListener('dblclick',e=>{const el=e.target.closest('.ji.txt');if(!el)return;const tx=el.querySelector('.tx'),it=jfind(el.dataset.id);tx.contentEditable='true';tx.focus();document.getSelection().selectAllChildren(tx);
 tx.onblur=()=>{tx.contentEditable='false';it.text=tx.innerText.replace(/\n$/,'');tx.textContent=it.text;jSave()};tx.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Escape')tx.blur()}});
function jKey(e){if(jEd){if(e.target&&(e.target.isContentEditable||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)))return;
  if(e.key==='Escape')jClose();else if((e.key==='Delete'||e.key==='Backspace')&&jSel)jItemAct('del');
  else if(jSel&&e.key.startsWith('Arrow')){const it=jfind(jSel),s=e.shiftKey?20:2;if(e.key==='ArrowLeft')it.x-=s;if(e.key==='ArrowRight')it.x+=s;if(e.key==='ArrowUp')it.y-=s;if(e.key==='ArrowDown')it.y+=s;jUpd(it);jSave();e.preventDefault()}
  return}
 if(e.key==='ArrowRight'||e.key==='PageDown')jGo(1);else if(e.key==='ArrowLeft'||e.key==='PageUp')jGo(-1);else if(e.key==='Enter')jAct('edit');else if(e.key==='Escape'){closeMenu();jExit()}}
// adding images
window.__picked=function(list){if(!jEd||!list||!list.length)return;let n=0;const z0=maxZ();list.forEach((p,k)=>{const im=new Image();im.onload=()=>{const a=im.naturalWidth/im.naturalHeight,w=a>=1?380:300,h=Math.round(w/a);const o=(jEd.items.length%6)*34;
  const it={id:uid(),t:'img',p,x:120+o+(k%3)*40,y:90+o+(k%3)*30,w,h,r:0,z:z0+1+k,frame:1,round:0};jEd.items.push(it);jRender();jSelect(it.id);jSave()};im.src=jUrl(p,500)})};
function jFolderPick(){const m=$('#jpick');if(!items.length){toast(tt('noFolder'));return}const sel=new Set();
 m.innerHTML='<div class="bx"><h3></h3><div class="gr"></div><div class="rw"><span id="pcn" style="margin-inline-end:auto;opacity:.7"></span><button class="jb" data-k="c"></button><button class="jb on" data-k="o"></button></div></div>';m.querySelector('h3').textContent=tt('pickH');
 const gr=m.querySelector('.gr');items.forEach((it,i)=>{const d=document.createElement('div');d.className='gi';d.title=it.n;d.style.backgroundImage='url("'+tUrl(i,160)+'")';d.onclick=()=>{sel.has(i)?sel.delete(i):sel.add(i);d.classList.toggle('on',sel.has(i));m.querySelector('#pcn').textContent=sel.size||''};gr.appendChild(d)});
 m.querySelector('[data-k=c]').textContent=tt('cancel');const ok=m.querySelector('[data-k=o]');ok.textContent=tt('addSel');m.classList.add('show');
 m.querySelector('[data-k=c]').onclick=()=>m.classList.remove('show');
 ok.onclick=()=>{m.classList.remove('show');const base=dirPath.replace(/[\\\/]+$/,'');window.__picked([...sel].sort((a,b)=>a-b).map(i=>items[i].p||(DEMO?items[i].u:base+'\\'+items[i].n)))}}
// export PNG
function wrapLines(ctx,text,maxW){const out=[];text.split('\n').forEach(par=>{let line='';par.split(/(\s+)/).forEach(w=>{const t=line+w;if(line&&ctx.measureText(t).width>maxW&&w.trim()){out.push(line.trimEnd());line=w.trimStart()}else line=t});out.push(line.trimEnd())});return out}
function rr(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function loadImg(p){return new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=()=>res(null);im.src=jUrl(p,2000)})}
async function jExport(pg){if(DEMO){toast('PNG export runs in the Windows app');return}
 const S=2,cv2=document.createElement('canvas');cv2.width=PW*S;cv2.height=PH*S;const ctx=cv2.getContext('2d');ctx.scale(S,S);ctx.fillStyle=pg.bg||'#fbf7ee';ctx.fillRect(0,0,PW,PH);
 try{await document.fonts.ready}catch(e){}
 for(const it of [...pg.items].sort((a,b)=>(a.z||0)-(b.z||0))){ctx.save();ctx.translate(it.x+it.w/2,it.y+it.h/2);ctx.rotate((it.r||0)*Math.PI/180);const x=-it.w/2,y=-it.h/2;
  if(it.t==='img'){const im=await loadImg(it.p);if(!im){ctx.restore();continue}const pad=it.frame?12:0;ctx.shadowColor='rgba(0,0,0,.28)';ctx.shadowBlur=it.frame?18:12;ctx.shadowOffsetY=4;
   if(it.frame){ctx.fillStyle='#fff';rr(ctx,x,y,it.w,it.h,it.round?28:3);ctx.fill()}ctx.shadowColor='transparent';
   const iw=it.w-pad*2,ih=it.h-pad*2,sa=im.naturalWidth/im.naturalHeight,da=iw/ih;let sw=im.naturalWidth,sh=im.naturalHeight,sx=0,sy=0;if(sa>da){sw=sh*da;sx=(im.naturalWidth-sw)/2}else{sh=sw/da;sy=(im.naturalHeight-sh)/2}
   ctx.save();rr(ctx,x+pad,y+pad,iw,ih,it.round?(it.frame?18:28):0);ctx.clip();ctx.drawImage(im,sx,sy,sw,sh,x+pad,y+pad,iw,ih);ctx.restore()}
  else{ctx.fillStyle=it.color;ctx.font=(it.i?'italic ':'')+(it.b?'700 ':'400 ')+it.size+"px '"+it.font+"','Segoe UI','Tahoma',sans-serif";ctx.direction=it.dir;ctx.textBaseline='top';ctx.textAlign=it.al==='center'?'center':(it.al==='right'?'right':'left');
   const pad=6,lines=wrapLines(ctx,it.text,it.w-pad*2),lh=it.size*1.5,tx0=it.al==='center'?0:(it.al==='right'?it.w/2-pad:x+pad);ctx.save();ctx.beginPath();ctx.rect(x,y,it.w,it.h);ctx.clip();lines.forEach((l,k)=>ctx.fillText(l,it.al==='center'?0:tx0,y+pad+k*lh+(lh-it.size)/2));ctx.restore()}
  ctx.restore()}
 let data;try{data=cv2.toDataURL('image/png').split(',')[1]}catch(e){toast(tt('broken'));return}
 spSend(pg.name,data)}
window.__saved=p=>toast(tt('saved')+p);
// drag and drop of files / folders
addEventListener('dragover',e=>{e.preventDefault()});
addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer&&e.dataTransfer.files;if(!f||!f.length)return;try{window.chrome.webview.postMessageWithAdditionalObjects('drop:'+(jEd?1:0),f)}catch(x){}});

// ---------- library ----------
Object.assign(T.en,{drives:'Drives',driveOn:'Include this drive',driveOff:'Stop scanning this drive',disk:'Local disk',usb:'Removable drive',lib:'Library',allp:'All photos',recent:'Recent',favs:'Favorites',folders:'Folders',addf:'+ Add folder',rescan:'Rescan',scanning:'Scanning… {n} photos found',indexed:'{n} photos indexed',photos:'photos',sD:'Newest first',sDo:'Oldest first',sN:'Name A–Z',sS:'Largest first',tAll:'All types',tOther:'Other',selN:'{n} selected',conv:'Change format…',clear:'Clear',selAll:'Select all',noRes:'No photos here yet.',rem:'Remove from library',pictures:'Pictures',desktop:'Desktop',downloads:'Downloads',searchLib:'Search photos…',cEdit:'Edit',cFmt:'Change format…',cTxt:'Add text…',cDel:'Delete (Recycle Bin)',cOpen:'Open',cFull:'Full screen',cFav:'Add to favorites',cUnfav:'Remove from favorites',cExp:'Show in Explorer',delImgAsk:'Move this image to the Recycle Bin?',delImgsAsk:'Move {n} images to the Recycle Bin?',deleted:'Moved to the Recycle Bin',soon:'This tool comes in the next build.',ppl:'People',pplT:'People'});
Object.assign(T.ar,{drives:'الهاردات',driveOn:'ضم الهارد ده',driveOff:'إيقاف فحص الهارد ده',disk:'قرص محلي',usb:'قرص خارجي',lib:'المكتبة',allp:'كل الصور',recent:'الأحدث',favs:'المفضلة',folders:'الفولدرات',addf:'+ إضافة فولدر',rescan:'إعادة فحص',scanning:'جاري الفحص… لقيت {n} صورة',indexed:'{n} صورة في الفهرس',photos:'صورة',sD:'الأحدث الأول',sDo:'الأقدم الأول',sN:'الاسم أ–ي',sS:'الأكبر الأول',tAll:'كل الأنواع',tOther:'أخرى',selN:'{n} محددة',conv:'تغيير الصيغة…',clear:'مسح التحديد',selAll:'تحديد الكل',noRes:'مفيش صور هنا لسه.',rem:'إزالة من المكتبة',pictures:'الصور',desktop:'سطح المكتب',downloads:'التنزيلات',searchLib:'ابحث في الصور…',cEdit:'تعديل',cFmt:'تغيير الصيغة…',cTxt:'إضافة نص…',cDel:'حذف (سلة المحذوفات)',cOpen:'فتح',cFull:'ملء الشاشة',cFav:'إضافة للمفضلة',cUnfav:'إزالة من المفضلة',cExp:'إظهار في المستكشف',delImgAsk:'تنقل الصورة دي لسلة المحذوفات؟',delImgsAsk:'تنقل {n} صورة لسلة المحذوفات؟',deleted:'اتنقلت لسلة المحذوفات',soon:'الأداة دي في النسخة الجاية.',ppl:'الأشخاص',pplT:'الأشخاص'});
const L_EXT={jpg:'jpg',jpeg:'jpg',jpe:'jpg',jfif:'jpg',png:'png',apng:'png',webp:'webp',gif:'gif',heic:'heic',heif:'heic',hif:'heic',avif:'heic',bmp:'bmp',dib:'bmp',tif:'bmp',tiff:'bmp'};
const coll=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
let lOn=false,LIB={all:[],roots:[],view:[],grp:'all',sort:'dn',type:'all',q:'',sel:new Set(),favs:new Set(),scanning:false,buf:[],hadCache:false,defs:null,tiles:[],cell:0,gap:3,live:new Map(),cnt:{},status:''};
// favorites are loaded just below, after rkey()/baseName() exist (they are consts declared later)
const baseName=p=>p.split(/[\\\/]/).pop();
const mkItem=(p,s,m)=>{const n=baseName(p),d=n.lastIndexOf('.');return{p,n,e:d>=0?n.slice(d+1).toLowerCase():'',s,m,rs:[]}};
// Favorites are keyed by a normalized path (slashes unified, case ignored) and keep their own
// name/size, so a photo favorited from a folder that is not in the library index still shows up.
const favKey=p=>rkey(String(p||'')).replace(/\//g,'\\');
let FAVM={};
try{const raw=JSON.parse(localStorage.getItem('favs')||'[]');for(const p of raw){if(!p)continue;const k=favKey(p),n=baseName(p)||p;LIB.favs.add(k);if(!FAVM[k])FAVM[k]={p:p,n:n,e:(n.split('.').pop()||'').toLowerCase(),s:0,m:0}}}catch(e){}
function favSaveList(){try{localStorage.setItem('favs',JSON.stringify(Object.keys(FAVM).map(k=>FAVM[k].p)))}catch(e){}}
function favReload(){LIB.favs=new Set();FAVM={};try{const raw=JSON.parse(localStorage.getItem('favs')||'[]');for(const p of raw){if(!p)continue;const k=favKey(p),n=baseName(p)||p;LIB.favs.add(k);if(!FAVM[k])FAVM[k]={p:p,n:n,e:(n.split('.').pop()||'').toLowerCase(),s:0,m:0}}}catch(e){}}
// ---- settings persistence: every key below is also written to a real file by the host ----
const CFGKEYS=['favs','favlock','libroots','drivesOn','lang','speed','sbcol','last','theme','pstyle','openfs','hidden','hidlock'];
let cfgT=null,cfgReady=false;
function cfgGather(){const o={};for(const k of CFGKEYS){try{const v=localStorage.getItem(k);if(v!=null)o[k]=v}catch(e){}}return o}
function cfgPush(){if(!(window.chrome&&chrome.webview))return;try{post('cfg:save:'+JSON.stringify(cfgGather()))}catch(e){}}
function cfgPushSoon(){if(cfgT)clearTimeout(cfgT);cfgT=setTimeout(()=>{cfgT=null;cfgPush()},120)}
let _lsSet=null,_lsDel=null;
try{_lsSet=Storage.prototype.setItem;_lsDel=Storage.prototype.removeItem;
 Storage.prototype.setItem=function(k,v){_lsSet.call(this,k,v);if(CFGKEYS.indexOf(k)>=0)cfgPushSoon()};
 Storage.prototype.removeItem=function(k){_lsDel.call(this,k);if(CFGKEYS.indexOf(k)>=0)cfgPushSoon()}}catch(e){}
window.__cfg=function(json){
 let o=null;try{o=JSON.parse(json||'{}')}catch(e){o=null}
 cfgReady=true;
 const has=o&&typeof o==='object'&&Object.keys(o).length>0;
 if(!has){cfgPush();return}
 try{for(const k of CFGKEYS){if(typeof o[k]==='string')(_lsSet||Storage.prototype.setItem).call(localStorage,k,o[k])}}catch(e){}
 try{favReload()}catch(e){}
 try{hidReload();hidAfter()}catch(e){}
 try{FL.salt='';FL.hash='';FL.unlocked=false;const x=JSON.parse(localStorage.getItem('favlock')||'{}');if(x&&x.s&&x.h){FL.salt=x.s;FL.hash=x.h}}catch(e){}
 try{lang=(localStorage.getItem('lang')==='ar')?'ar':'en';applyLang()}catch(e){}
 try{THEME=(localStorage.getItem('theme')==='glass')?'glass':'dark';applyTheme()}catch(e){}
 try{PSTYLE=(localStorage.getItem('pstyle')==='cards')?'cards':'carousel';gcKey='';gcSync()}catch(e){}
 try{speed=+(localStorage.getItem('speed')||3000)}catch(e){}
 try{const c=localStorage.getItem('sbcol');if(c==='1'||c==='0'){const sd=$('#lside');if(sd)sd.classList.toggle('rail',c==='1')}}catch(e){}
 try{lRoots()}catch(e){}
 try{updateFavBtn();if(lOn){lSide();lRefresh(false)}else{layout();paint()}}catch(e){}
};
const pUrl=(p,w,conv)=>{if(DEMO||/^(file|https?):/.test(p))return p;let u=IMGB+(conv?'jc/':(w?'jt/':'j/'))+b64(p)+(w&&!conv?'?w='+w:'');const bz=(window.__bust||{})[p];if(bz)u+=(u.includes('?')?'&':'?')+'v='+bz;return u};
const rkey=p=>p.replace(/[\\\/]+$/,'').toLowerCase();
function lRoots(){const add=(()=>{try{return JSON.parse(localStorage.getItem('libroots')||'[]')}catch(e){return[]}})();const out=[];(LIB.defs||[]).forEach(d=>out.push({id:d[0],path:d[1],def:1,name:tt(d[0])}));add.forEach(p=>{if(!out.some(r=>rkey(r.path)===rkey(p)))out.push({id:'x',path:p,def:0,name:baseName(p)||p})});
 (LIB.drv||[]).forEach(d=>{d.on=drvOn(d);if(d.on&&!out.some(r=>rkey(r.path)===rkey(d.path)))out.push({id:'drive',path:d.path,def:2,drive:1,name:d.name})});LIB.roots=out}
function drvOn(d){let m={};try{m=JSON.parse(localStorage.getItem('drivesOn')||'{}')}catch(e){}const k=d.path.toLowerCase();return k in m?!!m[k]:(d.type==='fixed'&&!d.sys)}
function drvSet(d,on){let m={};try{m=JSON.parse(localStorage.getItem('drivesOn')||'{}')}catch(e){}m[d.path.toLowerCase()]=on;localStorage.setItem('drivesOn',JSON.stringify(m))}
window.__drives=function(list){LIB.drv=list.map(d=>({path:d[0],name:(d[1]||(d[3]?tt('disk'):d[2]==='removable'?tt('usb'):tt('disk')))+' ('+d[0].replace(/[\\\/]+$/,'')+')',type:d[2],sys:!!d[3]}));const before=LIB.roots.map(r=>r.path).join('|');lRoots();if(LIB.started&&LIB.roots.map(r=>r.path).join('|')!==before)post('lib:cache');if(lOn)lSide();try{if($('#setw')&&$('#setw').classList.contains('show'))setPaint()}catch(e){}};
function lAssign(){if(DEMO)return;const rk=LIB.roots.map(r=>rkey(r.path)+'\\');for(const it of LIB.all){const lp=it.p.toLowerCase();it.rs=[];for(let k=0;k<rk.length;k++)if(lp.startsWith(rk[k]))it.rs.push(k)}}
function lCounts(){let nh=0,hh=0;for(const it of LIB.all){if(HID.has(favKey(it.p)))hh++;else nh++}let fv=0;LIB.favs.forEach(k=>{if(!HID.has(k))fv++});const c={all:nh,recent:Math.min(200,nh),fav:fv,hid:HID.size,r:LIB.roots.map(()=>0)};for(const it of LIB.all){if(HID.has(favKey(it.p)))continue;for(const k of it.rs)c.r[k]++}LIB.cnt=c}
function lView(){let a=LIB.all;const g=LIB.grp;
 if(g==='hid'){a=(HL.unlocked||!HL.hash)?a.filter(x=>HID.has(favKey(x.p))):[]}else a=a.filter(x=>!HID.has(favKey(x.p)));
 {const fa=window.__FA;if(fa&&fa.filter)a=a.filter(it=>((fa.data.assign[it.p])||[]).includes(fa.filter))}
 if(g==='hid'){}else if(g==='recent')a=[...a].sort((x,y)=>y.m-x.m).slice(0,200);else if(g==='fav'){const seen=new Set();a=a.filter(x=>{const k=favKey(x.p);if(LIB.favs.has(k)){seen.add(k);return true}return false});
  const ex=[];LIB.favs.forEach(k=>{if(seen.has(k)||HID.has(k))return;const m=FAVM[k];if(m)ex.push({p:m.p,n:m.n,e:m.e,s:m.s||0,m:m.m||0,rs:[]})});
  if(ex.length)a=a.concat(ex)}else if(g[0]==='r'){const k=+g.slice(1);a=a.filter(x=>x.rs.includes(k))}
 if(LIB.type!=='all')a=a.filter(x=>(L_EXT[x.e]||'other')===LIB.type);
 const q=LIB.q.trim().toLowerCase();if(q)a=a.filter(x=>x.n.toLowerCase().includes(q));
 a=a===LIB.all?[...a]:a;const s=LIB.sort;a.sort(s==='dn'?(x,y)=>y.m-x.m:s==='do'?(x,y)=>x.m-y.m:s==='n'?(x,y)=>coll.compare(x.n,y.n):(x,y)=>y.s-x.s);LIB.view=a}
const hsh=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
function lPack(){const g=$('#lgrid'),W=g.clientWidth||900,C=Math.max(2,Math.round(W/185)),gap=LIB.gap,cell=(W-gap*(C-1))/C;LIB.cell=cell;LIB.C=C;
 const occ=[];const row=r=>occ[r]||(occ[r]=new Uint8Array(C));let first=0;const tiles=[];
 LIB.view.forEach((it,i)=>{const h=hsh(it.p)%100;let cs=1,rs=1;if(C>=4){if(h<9){cs=2;rs=2}else if(h<20){rs=2}else if(h<31){cs=2}}else if(C>=3&&h<14){rs=2}
  let placed=false;for(let r=first;!placed;r++){row(r);row(r+1);for(let c=0;c+cs<=C;c++){let ok=true;for(let dr=0;dr<rs&&ok;dr++)for(let dc=0;dc<cs;dc++)if(occ[r+dr]?.[c+dc]){ok=false;break}
    if(ok){for(let dr=0;dr<rs;dr++){row(r+dr);for(let dc=0;dc<cs;dc++)occ[r+dr][c+dc]=1}tiles.push({i,c,r,cs,rs});placed=true;break}}
   while(first<occ.length&&occ[first]&&occ[first].every(v=>v))first++}});
 tiles.sort((a,b)=>a.r-b.r||a.c-b.c);LIB.tiles=tiles;const rows=occ.length;$('#linner').style.height=Math.max(0,rows*(cell+gap)-gap)+'px'}
function lClearLive(){for(const [k,el] of LIB.live){clearTimeout(el._t);el.remove()}LIB.live.clear()}
function lPaint(){const g=$('#lgrid');if(!g||!LIB.tiles.length){lClearLive();return}const st=g.scrollTop,ch=g.clientHeight,u=LIB.cell+LIB.gap,r0=Math.max(0,Math.floor((st-300)/u)-1),r1=Math.ceil((st+ch+300)/u);
 let lo=0,hi=LIB.tiles.length;while(lo<hi){const m=(lo+hi)>>1;if(LIB.tiles[m].r<r0)lo=m+1;else hi=m}
 const keep=new Set();for(let k=lo;k<LIB.tiles.length&&LIB.tiles[k].r<=r1;k++){const t=LIB.tiles[k];keep.add(t.i);if(!LIB.live.has(t.i)){const el=lMk(t);LIB.live.set(t.i,el);$('#linner').appendChild(el)}}
 for(const [i,el] of LIB.live)if(!keep.has(i)){clearTimeout(el._t);el.remove();LIB.live.delete(i)}}
let lClickT=0;
function lMk(t){const it=LIB.view[t.i],u=LIB.cell,gap=LIB.gap,el=document.createElement('div');el.className='lt'+(LIB.sel.has(it.p)?' on':'')+(favIs(it.p)?' fav':'');
 el.style.cssText='left:'+t.c*(u+gap)+'px;top:'+t.r*(u+gap)+'px;width:'+(t.cs*u+(t.cs-1)*gap)+'px;height:'+(t.rs*u+(t.rs-1)*gap)+'px';
 el.innerHTML='<img alt=""><span class="ln"></span><b class="lc"></b><i class="lh"></i>';el.querySelector('.ln').textContent=it.n;
 const ld=()=>{const im=el.firstChild;im.onload=()=>im.classList.add('ok');im.src=pUrl(it.p,(t.cs>1||t.rs>1)?560:280)};if(DEMO)ld();else el._t=setTimeout(ld,90);
 el.onclick=e=>{clearTimeout(lClickT);if(e.target.classList.contains('lc')||LIB.sel.size){lToggle(it.p,el);return}if(e.target.classList.contains('lh')){lFav(it.p);return}lClickT=setTimeout(()=>lOpen(t.i,false),220)};
 el.ondblclick=e=>{clearTimeout(lClickT);if(!LIB.sel.size)lOpen(t.i,true)};
 el.oncontextmenu=e=>{e.preventDefault();e.stopPropagation();if(!LIB.sel.has(it.p)){LIB.sel.clear();lSelBar();lPaintAll()}ctxMenu(e.clientX,e.clientY,LIB.sel.size?[...LIB.sel]:[it.p],{fromLib:true,idx:t.i});};
 return el}
function lPaintAll(){lClearLive();lPaint()}
function lToggle(p,el){LIB.sel.has(p)?LIB.sel.delete(p):LIB.sel.add(p);if(el)el.classList.toggle('on',LIB.sel.has(p));lSelBar()}
Object.assign(T.en,{favAdd:'Added to favorites',favDel:'Removed from favorites'});
Object.assign(T.ar,{favAdd:'اتضافت للمفضلة',favDel:'اتشالت من المفضلة'});
const HEART_SVG=f=>'<svg viewBox="0 0 24 24"'+(f?' fill="currentColor" stroke="none"':'')+'><path d="M12 20s-7-4.3-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.7-7 9-7 9z"/></svg>';
function favIs(p){try{return !!(p&&LIB.favs&&LIB.favs.has(favKey(p)))}catch(e){return false}}
function updateFavBtn(){const p=curPath();const on=favIs(p);const t=tt(on?'cUnfav':'cFav');['#afav','#vfav'].forEach(s=>{const b=$(s);if(!b)return;b.classList.toggle('on',on);b.innerHTML=HEART_SVG(on);b.title=t});try{gcSync()}catch(e){}}
function favPaint(){try{if(lOn&&$('#lside')){lCounts();lSide();if(LIB.grp==='fav')lRefresh(true);else lPaintAll()}}catch(e){}}
function favToggle(p){if(!p)return;const k=favKey(p),on=LIB.favs.has(k);
 if(on){LIB.favs.delete(k);delete FAVM[k]}
 else{LIB.favs.add(k);
  const cand=(items[cur]&&favKey(curPath())===k)?items[cur]:null;
  const it=LIB.all.find(x=>favKey(x.p)===k)||cand||{};
  const n=it.n||baseName(p),m={p:it.p||p,n:n,e:it.e||(n.split('.').pop()||'').toLowerCase(),s:it.s||0,m:it.m||Date.now()};
  FAVM[k]=m;
  if(!LIB.all.some(x=>favKey(x.p)===k)){LIB.all.push({p:m.p,n:m.n,e:m.e,s:m.s,m:m.m,rs:[]});try{if(!DEMO)lAssign()}catch(e){}}}
 favSaveList();toast(tt(on?'favDel':'favAdd'));favPaint();updateFavBtn()}
function favAskThen(p){if(!p)return;if(favLocked()){pwAsk(tt('favAsk'),tt('favAskMsg'),async v=>{if(!v)return;const h=await favDerive(v,FL.salt);if(h===FL.hash){FL.unlocked=true;favToggle(p);favPaint()}else toast(tt('favWrong'))});return}favToggle(p)}
function lFav(p){favAskThen(p)}
function lOpen(i,full){const list=LIB.view;if(!list.length)return;items=list.map(x=>({n:x.n,e:x.e,s:x.s,p:x.p}));gen++;filter='';$('#sin').value='';rotMap.clear();applyFilter();cur=Math.max(0,Math.min(i,L.length-1));dirName=tt('lib');dirPath='';
 lHide();if(jOn)jExit();resetCv();rebuildGrid();clearCards();updateHeader();layout();paint();if(full)openViewer()}
function lHide(){try{if(FL.hash)FL.unlocked=false}catch(e){}try{if(HL.hash){HL.unlocked=false;if(LIB.grp==='hid')LIB.grp='all'}}catch(e){}lOn=false;document.body.classList.remove('lv');$('#blib').classList.remove('on')}
function lShow(){lOn=true;document.body.classList.add('lv');$('#blib').classList.add('on');closeMenu();lBuild();lRefresh(false);try{glassPaint()}catch(e){};if(!LIB.started)lStart()}
const lib=document.createElement('div');lib.id='lib';document.body.appendChild(lib);
const IC={hid:'<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',all:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',recent:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>',fav:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.500-7 10-7 10z"/></svg>',dir:'<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>'};
function lBuild(){const g0=$('#lgrid');const keepSt=g0?g0.scrollTop:0;
 lib.innerHTML='<div id="lside"></div><div id="lmain"><div id="ltb"><button class="rb" id="lback" style="width:34px;height:34px;padding:7px"><svg viewBox="0 0 24 24"><path d="'+(lang==='ar'?'M9 5l7 7-7 7':'M15 5l-7 7 7 7')+'"/></svg></button><button class="rb" id="lsidet" style="width:34px;height:34px;padding:7px" title=""><svg viewBox="0 0 24 24"><path d="M3 5h18v14H3zM9 5v14"/></svg></button><span class="t" id="ltit"></span><input id="lq" type="text"><select id="lsort"></select><select id="ltype"></select><span class="sp"></span><span id="lcnt"></span></div><div id="lselbar"></div><div id="lgrid"><div id="linner"></div><div id="lempty"></div></div></div>';
 $('#lback').onclick=lHide;
 const sbT=$('#lsidet');sbT.title=tt('sbToggle');
 const sbSet=off=>{const sd=$('#lside');if(!sd)return;sd.classList.toggle('rail',off);sbT.classList.toggle('on',off);try{localStorage.setItem('sbcol',off?'1':'0')}catch(e){}lPack();lPaintAll()};
 sbT.onclick=()=>sbSet(!$('#lside').classList.contains('rail'));
 try{if(localStorage.getItem('sbcol')==='1'){sbSet(true)}}catch(e){}
$('#lq').placeholder=tt('searchLib');$('#lq').value=LIB.q;$('#lq').oninput=e=>{LIB.q=e.target.value;lRefresh(true)};
 $('#lsort').innerHTML=[['dn','sD'],['do','sDo'],['n','sN'],['s','sS']].map(a=>'<option value="'+a[0]+'"'+(LIB.sort===a[0]?' selected':'')+'>'+esc(tt(a[1]))+'</option>').join('');$('#lsort').onchange=e=>{LIB.sort=e.target.value;lRefresh(true)};
 $('#ltype').innerHTML=[['all','tAll'],['jpg','JPG'],['png','PNG'],['webp','WebP'],['gif','GIF'],['heic','HEIC / AVIF'],['bmp','BMP / TIFF'],['other','tOther']].map(a=>'<option value="'+a[0]+'"'+(LIB.type===a[0]?' selected':'')+'>'+esc(T[lang][a[1]]||a[1])+'</option>').join('');$('#ltype').onchange=e=>{LIB.type=e.target.value;lRefresh(true)};
 $('#lgrid').addEventListener('scroll',()=>{if(!lRaf)lRaf=requestAnimationFrame(()=>{lRaf=0;lPaint()})});$('#lgrid').oncontextmenu=e=>e.preventDefault();$('#lgrid').onclick=e=>{if(e.target.id==='lgrid'||e.target.id==='linner')lSelClear()};
 lSide();lSelBar();lPack();lPaintAll();$('#lgrid').scrollTop=keepSt}
let lRaf=0;
function lStatTxt(){try{if(!LIB.scanning&&LIB.all&&LIB.all.length)return tt('indexed').replace('{n}',(LIB.cnt&&LIB.cnt.all)||0)}catch(e){}return LIB.status||''}
function lTitle(){const g=LIB.grp;return g==='hid'?tt('hid'):g==='all'?tt('allp'):g==='recent'?tt('recent'):g==='fav'?tt('favs'):(LIB.roots[+g.slice(1)]||{}).name||''}
function lSide(){const s=$('#lside');if(!s)return;const c=LIB.cnt;const row=(id,ico,name,n,extra)=>'<div class="si'+(LIB.grp===id?' on':'')+'" data-g="'+id+'" title="'+esc(name)+'">'+ico+'<span>'+esc(name)+'</span>'+(extra?'<div class="rm" data-rm="'+extra+'">×</div>':'')+'<em'+(extra?' class="hasrm"':'')+'>'+n+'</em></div>';
 let h='<h1>'+esc(tt('lib'))+'</h1>'+row('all',IC.all,tt('allp'),c.all||0)+row('recent',IC.recent,tt('recent'),c.recent||0)+row('fav',IC.fav,tt('favs')+(favLocked()?' \u00b7 '+tt('favLock'):''),favLocked()?'':(c.fav||0))+row('hid',IC.hid,tt('hid')+(hidLocked()?' \u00b7 '+tt('hidLockedS'):''),hidLocked()?'':(c.hid||0))+'<h4>'+esc(tt('folders'))+'</h4>';
 LIB.roots.forEach((r,k)=>{if(!r.drive)h+=row('r'+k,IC.dir,r.name,(c.r||[])[k]||0,r.def?'':String(k))});
 if((LIB.drv||[]).length){h+='<h4>'+esc(tt('drives'))+'</h4>';LIB.drv.forEach((d,di)=>{const k=LIB.roots.findIndex(r=>r.drive&&rkey(r.path)===rkey(d.path));if(d.on&&k>=0)h+=row('r'+k,IC.dir,d.name,(c.r||[])[k]||0,'d'+di);else h+='<div class="si off" data-den="'+di+'" title="'+esc(tt('driveOn'))+'">'+IC.dir+'<span>'+esc(d.name)+'</span><em>+</em></div>'})}
 h+='<h4>'+esc(tt('ppl'))+'</h4>'+row('ppl',IC.fav,tt('ppl'),(function(){try{return (FA.data.people||[]).length}catch(e){return 0}})());h+='<div class="sb" id="ladd">'+esc(tt('addf'))+'</div><div class="sb" id="lresc" style="border-style:solid">'+esc(tt('rescan'))+'</div><div id="lstat">'+esc(lStatTxt())+'</div>';s.innerHTML=h;
 s.querySelectorAll('.si').forEach(e=>{if(e.dataset.g==='fav'){e.oncontextmenu=ev=>{ev.preventDefault();favMenu(ev.clientX,ev.clientY)}};if(e.dataset.g==='hid'){e.oncontextmenu=ev=>{ev.preventDefault();hidMenu(ev.clientX,ev.clientY)}};e.onclick=ev=>{if(e.dataset.g==='hid'){if(LIB.grp!=='hid')hidOpenSection();return}if(LIB.grp==='hid')hidRelock(true);if(e.dataset.g==='fav'&&favLocked()){favPrompt();return}if(e.dataset.g==='ppl'){if(window.__people)window.__people();return}if(e.dataset.den!==undefined){const d=LIB.drv[+e.dataset.den];drvSet(d,true);lRoots();LIB.hadCache=LIB.all.length>0;lScan();lSide();return}const rm=ev.target.closest('.rm');if(rm){const v=rm.dataset.rm;if(v[0]==='d'){const d=LIB.drv[+v.slice(1)];drvSet(d,false);if(LIB.grp[0]==='r')LIB.grp='all';lRoots();LIB.all=LIB.all.filter(it=>!it.p.toLowerCase().startsWith(rkey(d.path)));lAssign();lRefresh(false);lScan(true)}else lRemoveRoot(+v);return}if(LIB.grp==='fav'&&e.dataset.g!=='fav')favRelock();LIB.grp=e.dataset.g;LIB.sel.clear();lSide();lSelBar();lRefresh(true);$('#lgrid').scrollTop=0}});
 $('#ladd').onclick=()=>post('lib:add');$('#lresc').onclick=()=>lScan();}
function lSelBar(){const b=$('#lselbar');if(!b)return;const n=LIB.sel.size;b.classList.toggle('show',n>0);if(!n){b.innerHTML='';return}
 b.innerHTML='<b>'+esc(tt('selN').replace('{n}',n))+'</b><button class="jb" data-a="all">'+esc(tt('selAll'))+'</button><button class="jb" data-a="conv">'+esc(tt('cFmt'))+'</button><button class="jb" data-a="hide">'+esc(tt(LIB.grp==='hid'?'unhide':'hide'))+'</button><button class="jb dng" data-a="del">'+esc(tt('cDel'))+'</button><button class="jb" data-a="clr">'+esc(tt('clear'))+'</button>';
 b.querySelectorAll('button').forEach(x=>x.onclick=()=>{const a=x.dataset.a;if(a==='all'){LIB.view.forEach(v=>LIB.sel.add(v.p));lSelBar();lPaintAll()}else if(a==='clr')lSelClear();else if(a==='conv')ctxDo('conv',[...LIB.sel]);else if(a==='hide')ctxDo('hide',[...LIB.sel]);else if(a==='del')ctxDo('del',[...LIB.sel])})}
function lSelClear(){if(!LIB.sel.size)return;LIB.sel.clear();lSelBar();lPaintAll()}
function lRefresh(resetScroll){lCounts();lView();const e=$('#lempty');if(!$('#lgrid'))return;lTitleSet();lPack();lPaintAll();if(resetScroll===true&&false)$('#lgrid').scrollTop=0;if(e){e.style.display=LIB.view.length?'none':'flex';e.textContent=LIB.scanning&&!LIB.all.length?LIB.status:tt('noRes')}lSide()}
function lTitleSet(){$('#ltit').textContent=lTitle();$('#lcnt').textContent=LIB.view.length+' '+tt('photos')}
// scanning
function lStart(){LIB.started=true;lRoots();if(!DEMO)libCacheAsk();}
function libCacheAsk(){if(LIB.cacheAsked)return;LIB.cacheAsked=true;post('lib:cache')}
window.__defroots=function(d){LIB.defs=d;lRoots();if(!LIB.started)LIB.started=true;if(FAST)setTimeout(libCacheAsk,1500);else libCacheAsk()};
window.__libCache=function(arr,roots,done){if(!LIB.cacheBuf)LIB.cacheBuf=[];for(const a of arr)LIB.cacheBuf.push(mkItem(a[0],a[1],a[2]));
 if(done){const buf=LIB.cacheBuf;LIB.cacheBuf=null;const want=LIB.roots.map(r=>r.path).join('|');if(buf.length&&roots.toLowerCase()===want.toLowerCase()){LIB.all=buf;LIB.hadCache=true;lAssign();try{hidMerge()}catch(e){}LIB.status=tt('indexed').replace('{n}',buf.length);if(lOn)lRefresh(false)}lScan(true)}};
function lScan(quiet){if(DEMO)return;lRoots();LIB.scanning=true;LIB.buf=[];LIB.rescanSilent=!!quiet&&LIB.hadCache;LIB.status=tt('scanning').replace('{n}',0);if(lOn)lSide();post('lib:scan:'+LIB.roots.map(r=>(r.drive?'\u0001':'')+r.path).join('\n'))}
let lT=0;
window.__libChunk=function(arr,total){for(const a of arr)LIB.buf.push(mkItem(a[0],a[1],a[2]));LIB.status=tt('scanning').replace('{n}',total);
 if(!LIB.hadCache){clearTimeout(lT);lT=setTimeout(()=>{LIB.all=LIB.buf.slice();lAssign();if(lOn)lRefresh(false)},500)}else if(lOn){const s=$('#lstat');if(s)s.textContent=LIB.status}};
window.__libDone=function(n){LIB.scanning=false;LIB.all=LIB.buf;LIB.buf=[];LIB.hadCache=true;lAssign();try{hidMerge()}catch(e){}LIB.status=tt('indexed').replace('{n}',n);const alive=new Set(LIB.all.map(x=>x.p));[...LIB.sel].forEach(p=>{if(!alive.has(p))LIB.sel.delete(p)});if(lOn){lRefresh(false);lSelBar()}};
window.__libChanged=function(){if(!LIB.scanning)lScan(true)};
window.__addroot=function(p){let a=[];try{a=JSON.parse(localStorage.getItem('libroots')||'[]')}catch(e){}if(!a.some(x=>rkey(x)===rkey(p))&&!LIB.roots.some(r=>rkey(r.path)===rkey(p))){a.push(p);localStorage.setItem('libroots',JSON.stringify(a))}lRoots();LIB.hadCache=LIB.all.length>0;lScan();if(lOn)lSide()};
function lRemoveRoot(k){const r=LIB.roots[k];if(!r||r.def)return;let a=[];try{a=JSON.parse(localStorage.getItem('libroots')||'[]')}catch(e){}a=a.filter(x=>rkey(x)!==rkey(r.path));localStorage.setItem('libroots',JSON.stringify(a));if(LIB.grp==='r'+k)LIB.grp='all';lRoots();LIB.all=LIB.all.filter(it=>!rkey(r.path).length||!it.p.toLowerCase().startsWith(rkey(r.path)+'\\'));lAssign();lRefresh(false);lScan(true)}
// right-click context menu (library, carousel, grid, full screen)
const cm=document.createElement('div');cm.id='cmenu';document.body.appendChild(cm);
function ctxMenu(x,y,paths,o){o=o||{};const many=paths.length>1;const it=(a,k,cls)=>'<button data-a="'+a+'"'+(cls?' class="'+cls+'"':'')+'>'+esc(tt(k))+'</button>';
 let h='';if(o.fromLib&&!many)h+=it('open','cOpen')+it('full','cFull')+'<hr>';
 if(!many)h+=it('edit','cEdit');h+=it('conv','cFmt');if(!many)h+=it('txt','cTxt');
 h+='<hr>'+it('saveto','cSaveTo');h+=it('hide',(lOn&&LIB.grp==='hid')?'unhide':'hide');if(!many){h+=it('fav',favIs(paths[0])?'cUnfav':'cFav')+it('copyimg','cCopyImg')+it('share','cShare')+it('exp','cExp')}h+='<hr>'+it('del','cDel','dng');
 cm.innerHTML=h;cm.classList.add('show');const w=cm.offsetWidth,hh=cm.offsetHeight;cm.style.left=Math.max(4,Math.min(x,innerWidth-w-4))+'px';cm.style.top=Math.max(4,Math.min(y,innerHeight-hh-4))+'px';
 cm.querySelectorAll('button').forEach(b=>b.onclick=()=>{cm.classList.remove('show');ctxDo(b.dataset.a,paths,o)})}
document.addEventListener('mousedown',e=>{if(!e.target.closest('#cmenu'))cm.classList.remove('show')});addEventListener('blur',()=>cm.classList.remove('show'));
function ctxDo(a,paths,o){o=o||{};
 if(a==='open'&&o.fromLib)lOpen(o.idx,false);else if(a==='full'&&o.fromLib)lOpen(o.idx,true);
 else if(a==='hide')hidDo(paths,!(lOn&&LIB.grp==='hid'));else if(a==='fav')lFav(paths[0]);else if(a==='exp')post('explorer:'+paths[0]);
 else if(a==='saveto'){if(window.__saveTo)window.__saveTo(paths)}
 else if(a==='copyimg')post('clip:img:'+paths[0]);else if(a==='share')post('share:'+paths[0]);
 else if(a==='edit'){if(window.__edit)window.__edit(paths[0],false);else toast(tt('soon'))}
 else if(a==='txt'){if(window.__edit)window.__edit(paths[0],true);else toast(tt('soon'))}
 else if(a==='conv'){if(window.__convOpen)window.__convOpen(paths,!!o.save);else toast(tt('soon'))}
 else if(a==='del'){askDlg({title:tt('cDel'),msg:paths.length>1?tt('delImgsAsk').replace('{n}',paths.length):tt('delImgAsk')+'\n'+baseName(paths[0]),ok:tt('dDelete'),danger:1}).then(ok=>{if(ok)post('del:'+paths.join('\n'))})}}
window.__deleted=function(list){const gone=new Set(list);if(edOn&&gone.has(E.path))edClose(true);LIB.all=LIB.all.filter(x=>!gone.has(x.p));list.forEach(p=>LIB.sel.delete(p));
 if(items.length&&items.some(x=>x.p&&gone.has(x.p))){const keepP=items[L[cur]]&&items[L[cur]].p;const was=cur;items=items.filter(x=>!(x.p&&gone.has(x.p)));gen++;applyFilter();cur=Math.min(was,Math.max(0,L.length-1));rebuildGrid();clearCards();updateHeader();layout();paint();if(viewerOn()){if(L.length)showViewer();else closeViewer()}}
 toast(tt('deleted'));if(lOn){lRefresh(false);lSelBar()}};
function curPath(){const i=L[cur];return i==null?null:(items[i].p||(dirPath?dirPath.replace(/[\\\/]+$/,'')+'\\'+items[i].n:null))}
function ctxCurrent(e){e.preventDefault();const p=curPath();if(p)ctxMenu(e.clientX,e.clientY,[p],{})}
const lbtn=document.createElement('button');lbtn.className='rb';lbtn.id='blib';lbtn.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 5h4v14H3zM9 5h4v14H9zM15.500 6.500l3.800-1 3 13.500-3.800 1z"/></svg>';lbtn.title='Library';$('#top .grp').appendChild(lbtn);lbtn.onclick=()=>lOn?lHide():lShow();
flow.addEventListener('contextmenu',e=>{if(e.target.closest('.cd'))ctxCurrent(e);else e.preventDefault()});
V.addEventListener('contextmenu',ctxCurrent);$('#grid').addEventListener('contextmenu',e=>{const g=e.target.closest('.g');if(g){const i=+g.dataset.i,it2=items[i],p=it2.p||(dirPath?dirPath.replace(/[\\\/]+$/,'')+'\\'+it2.n:null);if(p){e.preventDefault();ctxMenu(e.clientX,e.clientY,[p],{})}}else e.preventDefault()});
addEventListener('resize',()=>{if(lOn){lPack();lPaintAll()}});
// demo library
// ---------- hidden photos (in-app lock, not encryption) ----------
const HID=new Set();const HL={salt:'',hash:'',unlocked:false};let hidIdle=0,hidOpenKey='';
function hidReload(){HID.clear();try{for(const p of JSON.parse(localStorage.getItem('hidden')||'[]'))if(p)HID.add(favKey(p))}catch(e){}
 try{const x=JSON.parse(localStorage.getItem('hidlock')||'{}');HL.salt=(x&&x.s)||'';HL.hash=(x&&x.h)||''}catch(e){HL.salt='';HL.hash=''}}
hidReload();
const hidIs=p=>{try{return !!p&&HID.has(favKey(p))&&favKey(p)!==hidOpenKey}catch(e){return false}};
function hidSave(){try{const m={};try{for(const p of JSON.parse(localStorage.getItem('hidden')||'[]'))m[favKey(p)]=p}catch(e){}
 const out=[];HID.forEach(k=>out.push(m[k]||k));localStorage.setItem('hidden',JSON.stringify(out))}catch(e){}}
function hidPaths(){const m={};try{for(const p of JSON.parse(localStorage.getItem('hidden')||'[]'))m[favKey(p)]=p}catch(e){}return m}
window.__hidattr=function(ok,path,why){try{if(ok==='ok')return;toast(tt('hidAttrFail'))}catch(e){}};
function hidMerge(){try{if(!LIB||!LIB.all)return;const have=new Set();for(const it of LIB.all)have.add(favKey(it.p));const m=hidPaths();HID.forEach(k=>{if(have.has(k))return;const p=m[k]||k;const n=baseName(p),d=n.lastIndexOf('.');LIB.all.push({p:p,n:n,e:d>=0?n.slice(d+1).toLowerCase():'',s:0,m:0,rs:[]});have.add(k)})}catch(e){}}
window.__hidlist=function(list){try{const arr=[];try{for(const x of JSON.parse(localStorage.getItem('hidden')||'[]'))if(x)arr.push(x)}catch(e){}const have=new Set(arr.map(favKey));let ch=false;for(const p of (list||[])){if(!p)continue;const k=favKey(p);if(have.has(k))continue;arr.push(p);have.add(k);ch=true}if(ch){localStorage.setItem('hidden',JSON.stringify(arr));hidReload();hidMerge();try{applyFilter()}catch(e){}try{if(lOn){lSide();lRefresh(false)}}catch(e){}}}catch(e){}};
function hidSaveLock(){try{if(HL.hash)localStorage.setItem('hidlock',JSON.stringify({s:HL.salt,h:HL.hash}));else localStorage.removeItem('hidlock')}catch(e){}}
function hidLocked(){return !!HL.hash&&!HL.unlocked}
function hidTouch(){clearTimeout(hidIdle);if(HL.hash&&HL.unlocked)hidIdle=setTimeout(()=>hidRelock(),300000)}
['mousedown','keydown','wheel'].forEach(ev=>addEventListener(ev,()=>{if(HL.unlocked)hidTouch()},true));
function hidRelock(quiet){if(!HL.unlocked)return;HL.unlocked=false;clearTimeout(hidIdle);if(LIB.grp==='hid')LIB.grp='all';try{if(lOn){lSide();lSelBar();lRefresh(true)}}catch(e){}if(!quiet)toast(tt('hidLocked'))}
function hidSetPw(change,then){const step1=v=>{if(!v||v.length<4){toast(tt('favShort'));return}
  pwAsk(tt('hidNew2'),'',async v2=>{if(v2!==v){toast(tt('favMismatch'));return}
   const salt=flB64(crypto.getRandomValues(new Uint8Array(16)));HL.salt=salt;HL.hash=await favDerive(v,salt);HL.unlocked=true;hidSaveLock();hidTouch();try{if(lOn){lSide();lRefresh(false)}}catch(e){}toast(tt('hidSetOk'));if(then)then()})};
 if(change&&HL.hash){pwAsk(tt('hidAsk'),tt('hidAskMsg'),async v=>{if(!v)return;const h=await favDerive(v,HL.salt);if(h!==HL.hash){toast(tt('favWrong'));return}step1(v)})}
 else pwAsk(tt('hidNew'),tt('hidNewMsg'),step1)}
function hidPrompt(then){if(!HL.hash){hidSetPw(false,then);return}if(HL.unlocked){if(then)then();return}
 pwAsk(tt('hidAsk'),tt('hidAskMsg'),async v=>{if(!v)return;const h=await favDerive(v,HL.salt);if(h===HL.hash){HL.unlocked=true;hidTouch();if(then)then()}else toast(tt('favWrong'))})}
function hidRemovePw(){if(!HL.hash)return;pwAsk(tt('hidAsk'),tt('hidAskMsg'),async v=>{if(!v)return;const h=await favDerive(v,HL.salt);if(h!==HL.hash){toast(tt('favWrong'));return}
  ask3(tt('hidRemove'),tt('hidRemoveQ'),[{k:'show',label:tt('hidRmUnhide')},{k:'keep',label:tt('hidRmKeep'),on:1},{k:'cancel',label:tt('dCancel'),danger:1}]).then(k=>{if(k==='cancel')return;if(k==='show'){const m=hidPaths();HID.forEach(kk=>post('hidattr:del:'+(m[kk]||kk)));HID.clear();hidSave()}HL.hash='';HL.salt='';HL.unlocked=true;hidSaveLock();try{if(lOn){lSide();lRefresh(false)}}catch(e){}toast(tt('hidRemoved'))})})}
function hidAfter(){try{hidMerge()}catch(e){}try{applyFilter();if(cur>=L.length)cur=Math.max(0,L.length-1);gen++;try{rebuildGrid()}catch(e){}clearCards();updateHeader();layout();paint();
  if(viewerOn()){if(L.length)showViewer();else closeViewer()}}catch(e){}
 try{if(lOn){lCounts();lSide();lSelBar();lRefresh(false)}}catch(e){}try{gcKey='';gcSync()}catch(e){}}
function hidDo(paths,on){const go=()=>{paths.forEach(p=>{const k=favKey(p);if(on){HID.add(k);post('hidattr:add:'+p)}else{HID.delete(k);post('hidattr:del:'+p)}});hidSave();LIB.sel.clear();hidAfter();toast(tt(on?(paths.length>1?'hidDoneN':'hidDone'):'hidUn'))};
 if(on&&!HL.hash){hidSetPw(false,go);return}
 if(on)go();else hidPrompt(go)}
function hidOpenSection(){hidPrompt(()=>{LIB.grp='hid';LIB.sel.clear();lSide();lSelBar();lRefresh(true);try{$('#lgrid').scrollTop=0}catch(e){}})}
function hidMenu(x,y){const it=(a,k)=>'<button data-a="'+a+'">'+esc(tt(k))+'</button>';
 cm.innerHTML=(HL.hash?it('chg','hidChange')+it('lock','hidLockNow')+it('rem','hidRemove'):it('set','hidSet'))+'<hr><div class="cmn">'+esc(tt('hidHints'))+'</div>';
 cm.classList.add('show');const w=cm.offsetWidth,hh=cm.offsetHeight;cm.style.left=Math.max(4,Math.min(x,innerWidth-w-4))+'px';cm.style.top=Math.max(4,Math.min(y,innerHeight-hh-4))+'px';
 cm.querySelectorAll('button').forEach(b=>b.onclick=()=>{cm.classList.remove('show');hidAct(b.dataset.a)})}
function hidAct(a){if(a==='set')hidSetPw(false);else if(a==='chg')hidSetPw(true);else if(a==='lock')hidRelock();else if(a==='rem')hidRemovePw()}
Object.assign(T.en,{hid:'Hidden',hidLockedS:'locked',hidLocked:'Hidden section locked',hide:'Hide',unhide:'Unhide',hidDone:'Photo hidden',hidDoneN:'Photos hidden',hidUn:'Moved back to your library',
 hidNew:'Set a password for Hidden',hidNewMsg:'At least 4 characters. This is a lock inside the app. It does not encrypt the files, which stay where they are.',hidNew2:'Type the password again',hidSetOk:'Password set',
 hidAsk:'Hidden section',hidAskMsg:'Type the Hidden password.',hidChange:'Change password',hidLockNow:'Lock now',hidRemove:'Remove password',hidSet:'Set a password',hidRemoveQ:'Remove the Hidden password? First choose what happens to the photos that are already hidden.',hidRemoved:'Password removed',
 hidHints:'A lock inside the app, and the file is marked hidden in Windows. Not encryption: turning on "show hidden files" in Explorer shows it.',hidRmUnhide:'Show them again',hidRmKeep:'Keep them hidden',hidAttrFail:'Hidden in the app, but Windows would not change the file attribute.',hidEmpty:'No hidden photos.',setHidT:'Hidden photos',setHidH:'Hidden photos disappear from the whole app until you open the Hidden section with its own password. It locks again when you leave the section, after 5 minutes without use, and when you close the Library. Hiding also marks the file hidden in Windows, so normal Explorer view skips it; anyone who turns on "show hidden files" still sees it. This is not encryption: the file stays in its folder, unchanged.'});
Object.assign(T.ar,{hid:'المخفية',hidLockedS:'مقفول',hidLocked:'قسم المخفية اتقفل',hide:'إخفاء',unhide:'إلغاء الإخفاء',hidDone:'الصورة اتخفت',hidDoneN:'الصور اتخفت',hidUn:'رجعت للمكتبة',
 hidNew:'حط كلمة سر للمخفية',hidNewMsg:'4 حروف على الأقل. ده قفل جوه البرنامج بس ومش بيشفّر الملفات، الملفات بتفضل في مكانها.',hidNew2:'اكتب كلمة السر تاني',hidSetOk:'اتحطت كلمة السر',
 hidAsk:'قسم المخفية',hidAskMsg:'اكتب كلمة سر المخفية.',hidChange:'تغيير كلمة السر',hidLockNow:'اقفل دلوقتي',hidRemove:'حذف كلمة السر',hidSet:'تعيين كلمة سر',hidRemoveQ:'تحذف كلمة سر المخفية؟ اختار الأول الصور المخفية دلوقتي تعمل فيها إيه.',hidRemoved:'اتحذفت كلمة السر',
 hidHints:'قفل جوه البرنامج، والملف بيتعلّم مخفي في ويندوز كمان. مش تشفير: لو فعّلت «إظهار الملفات المخفية» في إكسبلورر هيظهر.',hidRmUnhide:'رجّعها تاني',hidRmKeep:'سيبها مخفية',hidAttrFail:'اتخفت في البرنامج، بس ويندوز رفض يغيّر خاصية الملف.',hidEmpty:'مفيش صور مخفية.',setHidT:'الصور المخفية',setHidH:'الصور المخفية بتختفي من البرنامج كله لحد ما تفتح قسم المخفية بكلمة سره. بيتقفل تاني لما تخرج من القسم، وبعد 5 دقايق من غير استخدام، ولما تقفل المكتبة. وكمان الملف بيتعلّم مخفي في ويندوز، فإكسبلورر العادي مش بيعرضه، لكن أي حد يفعّل «إظهار الملفات المخفية» هيشوفه. ده مش تشفير: الملف بيفضل في فولدره زي ما هو.'});
// ---------- in-page glass title bar (Glass mode) ----------
let GBAR=false;
function gbarApply(mode){
 try{
  GBAR=(mode==='glass');
  document.body.classList.toggle('gbar',GBAR);
  
  if(GBAR){const b=$('#gbar');if(!b||!b.getBoundingClientRect().height){post('chrome:native');GBAR=false;document.body.classList.remove('gbar');return}
   post('win:barok');}
 }catch(e){try{post('chrome:native')}catch(e2){}}
}
window.__chrome=function(mode){try{gbarApply(mode)}catch(e){}};
function gbarTheme(){try{post(THEME==='glass'?'chrome:glass':'chrome:native')}catch(e){}}
function gbarWire(){try{
 const bar=$('#gbar');if(!bar)return;
 const drag=bar.querySelector('.gb-drag')||bar;
 let down=false,moved=false;
 drag.addEventListener('mousedown',e=>{if(e.button!==0)return;down=true;moved=false;post('win:drag')});
 drag.addEventListener('mousemove',e=>{if(down)moved=true});
 addEventListener('mouseup',()=>{down=false});
 drag.addEventListener('dblclick',()=>post('win:max'));
 const mn=$('#gbmin'),mx=$('#gbmax'),cl=$('#gbclose');
 if(mn)mn.onclick=()=>post('win:min');
 if(mx)mx.onclick=()=>post('win:max');
 if(cl)cl.onclick=()=>post('win:close');
}catch(e){}}
// ---------- glass-cards photo display (Settings > General > Photo display) ----------
let PSTYLE=(()=>{try{return localStorage.getItem('pstyle')==='cards'?'cards':'carousel'}catch(e){return 'carousel'}})();
let gcZ=1,gcKey='';
function setPStyle(v){PSTYLE=(v==='cards')?'cards':'carousel';try{localStorage.setItem('pstyle',PSTYLE)}catch(e){}gcKey='';try{gcSync()}catch(e){}try{layout()}catch(e){}}
function gcOn(){try{return PSTYLE==='cards'&&L.length>0&&!lOn&&!jOn&&!jEd&&!edOn&&!V.classList.contains('show')}catch(e){return false}}
function gcSize(n){if(!n)return '';const u=['B','KB','MB','GB'];let k=0,v=n;while(v>=1024&&k<3){v/=1024;k++}return (v>=10||k===0?Math.round(v):v.toFixed(1))+' '+u[k]}
function gcDate(m){try{if(!m)return '';const d=new Date(m);if(isNaN(d.getTime()))return '';return d.toLocaleDateString(lang==='ar'?'ar-EG':'en-GB',{day:'numeric',month:'short',year:'numeric'})}catch(e){return ''}}
function gcFolder(p){try{const s=String(p||'').replace(/[\\\/]+$/,'');const i=Math.max(s.lastIndexOf('\\'),s.lastIndexOf('/'));const d=s.slice(0,i);const j=Math.max(d.lastIndexOf('\\'),d.lastIndexOf('/'));return d.slice(j+1)||d||''}catch(e){return ''}}
function gcUrl(i,w){try{const it=items[i];if(!it)return '';const p=it.p||(dirPath?dirPath.replace(/[\\\/]+$/,'')+'\\'+it.n:null);return (it.u&&DEMO)?it.u:(p?pUrl(p,w):'')}catch(e){return ''}}
function gcZoom(f){gcZ=Math.max(1,Math.min(3,gcZ*f));const im=$('#gcimg');if(im)im.style.transform='rotate('+rotOf(L[cur])+'deg) scale('+gcZ+')'}
function gcSync(){
 const box=$('#gcards');if(!box)return;
 const on=gcOn();try{document.body.classList.toggle('cards',on)}catch(e){}
 if(!on){if(gcKey!==''){box.innerHTML='';gcKey=''}return}
 const i=L[cur];if(i==null)return;
 const p=curPath(),fav=favIs(p);
 const key=i+'|'+L.length+'|'+(fav?1:0)+'|'+rotOf(i)+'|'+lang+'|'+THEME+'|'+PSTYLE;
 if(key===gcKey)return;gcKey=key;gcZ=1;
 const it=items[i]||{},N=L.length,pos=cur+1;
 const prev=(cur-1+N)%N,next=(cur+1)%N;
 const nm=it.n||baseName(p)||'',sub=gcFolder(p),meta=[gcDate(it.m),gcSize(it.s)].filter(Boolean).join(' · ');
 const dots=(()=>{let s='';if(N<=9){for(let k=0;k<N;k++)s+='<button data-dot="'+k+'"'+(k===cur?' class="on"':'')+'></button>'}else{const st=Math.max(0,Math.min(N-9,cur-4));for(let k=st;k<st+9;k++)s+='<button data-dot="'+k+'"'+(k===cur?' class="on"':'')+'></button>'}return s})();
 const S=I=>'<svg viewBox="0 0 24 24">'+I+'</svg>';
 const ic=p=>'<svg viewBox="0 0 24 24">'+p+'</svg>';
 const side=(k,cls)=>{const idx=((cur+k)%N+N)%N;return '<div class="gc-side '+cls+'" data-go="'+k+'"><img src="'+gcUrl(idx,600)+'" alt=""><div class="gc-scap"><b dir="ltr">'+esc(items[idx]?items[idx].n:'')+'</b><span dir="ltr">'+(idx+1)+' / '+N+'</span></div></div>'};
 box.innerHTML='<div class="gc-stage">'
 +side(-2,'gc-l gc-l2')+side(2,'gc-r gc-r2')+side(-1,'gc-l')+side(1,'gc-r')
 +'<div class="gc-main"><div class="gc-ph"><img id="gcimg" src="'+gcUrl(i,1200)+'" alt="" style="transform:rotate('+rotOf(i)+'deg) scale(1)"></div>'
 +'<button class="gc-exp" id="gcexp" title="'+esc(tt('full'))+'">'+S('<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7 7"/>')+'<span>'+esc(tt('full'))+'</span></button>'
 +'<button class="gc-more" id="gcmore" title="'+esc(tt('more'))+'">'+S('<circle cx="5.5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18.5" cy="12" r="1.6"/>')+'</button>'
 +'<div class="gc-cap"><div class="gc-trow"><b dir="ltr">'+esc(nm)+'</b><em dir="ltr">'+pos+' / '+N+'</em></div>'
 +(sub?'<div class="gc-row">'+ic('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>')+'<span dir="ltr">'+esc(sub)+'</span></div>':'')
 +(meta?'<div class="gc-row">'+ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>')+'<span dir="ltr">'+esc(meta)+'</span></div>':'')
 +'</div></div>'
 +'<div class="gc-left">'
 +'<button class="rb" data-gz="1.25" title="'+esc(tt('zin'))+'">'+S('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5M8 11h6M11 8v6"/>')+'</button>'
 +'<button class="rb" data-gz="0.8" title="'+esc(tt('zout'))+'">'+S('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5M8 11h6"/>')+'</button>'
 +'<button class="rb" data-gf="1" title="'+esc(tt('fit'))+'">'+S('<rect x="4" y="6" width="16" height="12" rx="2"/>')+'</button>'
 +'<button class="rb" data-gr="1" title="'+esc(tt('rot'))+'">'+S('<path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5"/>')+'</button>'
 +'<button class="rb" data-ge="1" title="'+esc(tt('eTitle'))+'">'+S('<path d="M4 20h4l10-10-4-4L4 16zM14 6l4 4"/>')+'</button>'
 +'</div>'
 +'<div class="gc-bottom">'
 +'<button class="rb" data-go="-1" title="'+esc(tt('prev'))+'">'+S('<path d="M15 5l-7 7 7 7"/>')+'</button>'
 +'<div class="gc-th" id="gcth"><img src="'+gcUrl(i,200)+'" alt=""></div>'
 +'<div class="gc-nm"><b dir="ltr">'+esc(nm)+'</b><span dir="ltr">'+pos+' / '+N+'</span></div>'
 +'<button class="rb'+(fav?' on':'')+'" id="gcfav" title="'+esc(tt(fav?'cUnfav':'cFav'))+'">'+HEART_SVG(fav)+'</button>'
 +'<button class="rb" data-go="1" title="'+esc(tt('next'))+'">'+S('<path d="M9 5l7 7-7 7"/>')+'</button>'
 +'</div>'
 +'<div class="gc-dots">'+dots+'</div>'
 +'</div>';
 box.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go));
 box.querySelectorAll('[data-dot]').forEach(b=>b.onclick=()=>goTo(+b.dataset.dot));
 box.querySelectorAll('[data-gz]').forEach(b=>b.onclick=()=>gcZoom(+b.dataset.gz));
 const gf=box.querySelector('[data-gf]');if(gf)gf.onclick=()=>{gcZ=1;gcZoom(1)};
 const gr=box.querySelector('[data-gr]');if(gr)gr.onclick=()=>rotateCur(90);
 const ge=box.querySelector('[data-ge]');if(ge)ge.onclick=()=>{const q=curPath();if(q&&window.__edit)window.__edit(q,false)};
 const ex=box.querySelector('#gcexp');if(ex)ex.onclick=()=>openViewer();
 const mo=box.querySelector('#gcmore');if(mo)mo.onclick=e=>{const r=mo.getBoundingClientRect();ctxMenu(r.right-8,r.bottom+6,[curPath()],{})};
 const th=box.querySelector('#gcth');if(th)th.onclick=()=>openViewer();
 const hb=box.querySelector('#gcfav');if(hb)hb.onclick=()=>favAskThen(curPath());
 const ph=box.querySelector('#gcimg');if(ph){ph.onclick=()=>openViewer();ph.ondblclick=()=>openViewer()}
 if(!box._wheel){box._wheel=1;box.addEventListener('wheel',e=>{if(!gcOn())return;e.preventDefault();if(e.ctrlKey){gcZoom(e.deltaY<0?1.12:1/1.12);return}go(e.deltaY>0?1:-1)},{passive:false})}
}
if(DEMO&&q.get('gcmenu')){setTimeout(()=>{const b=document.querySelector('#gcmore');if(!b){document.title='GCMENU|nobutton';return}const r=b.getBoundingClientRect();ctxMenu(r.right-8,r.bottom+6,[curPath()],{});setTimeout(()=>{const m=document.querySelector('#cmenu');document.title='GCMENU|'+(m?(m.classList.contains('show')?'open':'closed')+'|'+(m.querySelectorAll('button').length)+'|'+(m.textContent||'').slice(0,90).replace(/\s+/g,' '):'none')},150)},600)}
if(DEMO&&q.get('gbar')){setTimeout(()=>{try{gbarApply('glass')}catch(e){document.title='GBERR '+e.message}},300)}
if(DEMO&&q.get('openfile')){setTimeout(()=>{try{const d={gen:99,name:'Downloads',dir:'C:\\Users\\User\\Downloads',items:items.map(x=>({n:x.n,e:x.e,s:x.s})),sel:+q.get('openfile')};const keep=items.map(x=>x.u);window.__folder(d);items.forEach((x,k)=>{x.u=keep[k]})}catch(e){document.title='OFERR '+e.message}},400)}
if(DEMO&&q.get('ofnav')){setTimeout(()=>{const r=[];r.push('v0='+viewerOn()+' cur='+cur);document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',code:'ArrowRight',bubbles:true}));r.push('right cur='+cur);dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',code:'ArrowRight',bubbles:true}));r.push('right2 cur='+cur);dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));r.push('esc viewer='+viewerOn());document.title='OFNAV|'+r.join('|')},1200)}
if(DEMO&&q.get('hidtest')==='3'){setTimeout(()=>{try{localStorage.setItem('hidden',JSON.stringify(['D:\\Trips\\Gone from index.jpg']));hidReload();hidMerge();HL.salt='AAAA';HL.hash='x';HL.unlocked=true;LIB.grp='hid';applyFilter();lCounts();lSide();lRefresh(true);document.title='HT3|all='+LIB.all.length+'|hid='+HID.size+'|view='+L.length}catch(e){document.title='HT3ERR '+e.message}},500)}
if(DEMO&&q.get('hidtest')&&q.get('hidtest')!=='3'){setTimeout(()=>{try{const t=q.get('hidtest');[2,5].forEach(k=>HID.add(favKey(LIB.all[k].p)));HL.salt='AAAA';HL.hash='x';HL.unlocked=(t==='2');if(t==='2')LIB.grp='hid';applyFilter();lCounts();lSide();lRefresh(true);document.title='HT|all='+LIB.cnt.all+'|hid='+LIB.cnt.hid+'|view='+LIB.view.length+'|L='+L.length}catch(e){document.title='HTERR '+e.message}},1200)}
if(DEMO&&q.get('pstyle')==='cards'){setTimeout(()=>{try{setPStyle('cards')}catch(e){document.title='PSERR '+e.message}},250)}
if(DEMO&&q.get('dlg')){setTimeout(()=>askDlg({title:tt('cDel'),msg:tt('delImgAsk')+'\nIMG_1043.jpg',ok:tt('dDelete'),danger:1}),50)}
if(DEMO&&q.get('knav')){setTimeout(()=>{
 const r=[];const txt=e=>e?String(e.textContent||e.tagName).trim():'-';
 const press=k=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));return txt(document.activeElement)};
 const cur0=cur;r.push('dir='+document.documentElement.dir);
 askDlg({title:'Delete image',msg:'IMG_1043.jpg',ok:'Delete',cancel:'Cancel',danger:1});
 setTimeout(()=>{
  r.push('start='+txt(document.activeElement));
  r.push('right='+press('ArrowRight'));
  r.push('left='+press('ArrowLeft'));
  r.push('down='+press('ArrowDown'));
  r.push('up='+press('ArrowUp'));
  r.push('tab='+press('Tab'));
  r.push('cur='+cur0+'/'+cur);
  press('Escape');
  r.push('openAfterEsc='+document.querySelector('#dlg').classList.contains('show'));
  document.title='KNAV|'+r.join('|');
 },250);
},500)}
if(DEMO&&q.get('knav3')){setTimeout(()=>{
 const txt=e=>e?String(e.textContent||e.tagName).trim():'-';
 const press=k=>{document.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));return txt(document.activeElement)};
 ask3('Unsaved','You have unsaved edits.',[{k:'save',label:'A'},{k:'discard',label:'B',on:1},{k:'keep',label:'C'}]).then(k=>{window.__k=k});
 setTimeout(()=>{
  const m=document.querySelector('#jpick');const bs=[...m.querySelectorAll('.rw button')];
  const order=bs.map(b=>b.textContent+'@'+Math.round(b.getBoundingClientRect().left)).join(',');
  const r=['dir='+document.documentElement.dir,'order='+order];
  try{bs[1].focus()}catch(e){}
  r.push('start='+txt(document.activeElement));
  r.push('right='+press('ArrowRight'));
  r.push('right2='+press('ArrowRight'));
  r.push('left='+press('ArrowLeft'));
  press('Enter');
  setTimeout(()=>{
   r.push('enterResolved='+String(window.__k));
   r.push('openAfterEnter='+document.querySelector('#jpick').classList.contains('show'));
   document.title='KNAV3|'+r.join('|');
  },120);
 },300);
},500)}
if(DEMO&&q.get('library')){const ar=lang==='ar',nm=ar?['رحلة','غروب','الأهرامات','عائلة','حفلة','سيوة','دهب','الجونة','القاهرة','مطروح','الأقصر','أسوان','رأس محمد','سانت كاترين']:['Trip','Sunset','Pyramids','Family','Party','Siwa','Dahab','Gouna','Cairo','Matrouh','Luxor','Aswan','Ras Mohamed','Catherine'];const base='file:///demo/s/';const arr=[];
 for(let k=0;k<84;k++){const it=mkItem(base+'d'+(k%14)+'.jpg',500000+((k*7919)%9000000),1790000000-k*86400*3);it.n=nm[k%14]+' '+(100+k)+(['.jpg','.jpg','.png','.webp'][k%4]);it.e=it.n.split('.').pop();it.rs=[k%3===0?0:(k%3===1?1:2)];if(k%5===0)it.rs.push(3);arr.push(it)}
 try{localStorage.setItem('libroots',JSON.stringify(['D:\\Trips']))}catch(e){}LIB.defs=[['pictures','C:\\Users\\User\\Pictures'],['desktop','C:\\Users\\User\\Desktop'],['downloads','C:\\Users\\User\\Downloads']];LIB.roots=[...LIB.defs.map(d=>({id:d[0],path:d[1],def:1,name:tt(d[0])})),{id:'x',path:'D:\\Trips',def:0,name:ar?'رحلاتي':'Trips'}];LIB.drv=[{path:'D:\\',name:(ar?'قرص محلي':'Local disk')+' (D:)',type:'fixed',sys:false,on:true},{path:'E:\\',name:(ar?'قرص محلي':'Data')+' (E:)',type:'fixed',sys:false,on:false}];LIB.roots.push({id:'drive',path:'D:\\',def:2,drive:1,name:LIB.drv[0].name});arr.forEach((it,k)=>{if(k%6===1)it.rs=[4]});LIB.all=arr;LIB.started=true;[2,9,15,30].forEach(k=>{const fk=favKey(arr[k].p);LIB.favs.add(fk);FAVM[fk]={p:arr[k].p,n:arr[k].n,e:arr[k].e,s:arr[k].s,m:arr[k].m}});LIB.status=tt('indexed').replace('{n}',arr.length);
 {lShow();if(q.get('lsel')){[3,4,11].forEach(k=>LIB.sel.add(LIB.view[k].p));lSelBar();lPaintAll()}if(q.get('lmenu')){setTimeout(()=>{const t=[...LIB.live.values()][2].getBoundingClientRect();ctxMenu(t.left+60,t.top+40,[LIB.view[2].p],{fromLib:true,idx:2})},80)}}}

// ---------- format conversion ----------
Object.assign(T.en,{cvT:'Change format',cvSaveT:'Save as',cvFmt:'Format',cvQ:'Quality',cvSize:'Size',cvKeep:'Keep original size',cvFit:'Fit within',cvOut:'Save to',cvSame:'Next to the original',cvDir:'Another folder',cvPick:'Choose folder…',cvGo:'Convert',cvSave:'Save as…',cvN:'{n} images',cvProg:'Converting {i} of {n}…',cvDone:'Done: {ok} converted, {bad} failed',cvNoDir:'Choose an output folder first.',cvNote:'Your original files are never changed. If the name already exists, "(converted)" is added.',cvWebp:'WebP is encoded by the built-in browser engine. Photo metadata (EXIF) is not kept for WebP.',cvGif:'GIF keeps only the first frame and 256 colors.',cvJpg:'Transparent areas become white in JPG and BMP.',cvClose:'Close',cvShow:'Show in Explorer',cvStop:'Stop',cvWhere:'Saved to: ',cvCancel:'Cancel',cvBig:'Image is too large to convert as WebP.',cvStopped:'Stopped.'});
Object.assign(T.ar,{cvT:'تغيير الصيغة',cvSaveT:'حفظ باسم',cvFmt:'الصيغة',cvQ:'الجودة',cvSize:'الحجم',cvKeep:'نفس الحجم الأصلي',cvFit:'ضمن حدود',cvOut:'مكان الحفظ',cvSame:'جنب الصورة الأصلية',cvDir:'فولدر تاني',cvPick:'اختار فولدر…',cvGo:'تحويل',cvSave:'حفظ باسم…',cvN:'{n} صورة',cvProg:'جاري تحويل {i} من {n}…',cvDone:'تمّ: {ok} اتحولت، {bad} فشلت',cvNoDir:'اختار فولدر الحفظ الأول.',cvNote:'ملفاتك الأصلية مبتتغيرش أبداً. لو الاسم موجود بنضيف "(converted)".',cvWebp:'WebP بيتحول بمحرك المتصفح الداخلي. بيانات الصورة (EXIF) مبتتحفظش في WebP.',cvGif:'GIF بياخد أول فريم بس و256 لون.',cvJpg:'المناطق الشفافة بتبقى بيضا في JPG وBMP.',cvClose:'إغلاق',cvShow:'إظهار في المستكشف',cvStop:'إيقاف',cvWhere:'اتحفظ في: ',cvCancel:'إلغاء',cvBig:'الصورة كبيرة قوي للتحويل لـ WebP.',cvStopped:'اتوقف.'});
// save a copy to a folder
Object.assign(T.en,{cSaveTo:'Save a copy to…',cCopyImg:'Copy image',cShare:'Share…',sharedOk:'Share sheet opened.',sharedAlt:'Explorer opened with the photo selected.',sharedCopied:'Image copied. Paste it where you want to send it (WhatsApp, Telegram, Explorer).',eCopied:'Copied.',eErrLoad:'Could not do that.',stoT:'Save a copy',stoTo:'Folder',stoPick:'Choose folder…',stoName:'File name',stoFmt:'Format',stoSave:'Save',stoNoDir:'Choose a folder first.',stoDone:'Saved to: ',stoProg:'Saving {i} of {n}…',stoKeep:'Keep original format',stoNote:'The original file is not changed. If the folder already has a file with this name, a number is added to the new copy.'});
Object.assign(T.ar,{cSaveTo:'حفظ نسخة في…',cCopyImg:'نسخ الصورة',cShare:'مشاركة…',sharedOk:'اتفتحت نافذة المشاركة.',sharedAlt:'فتحت المستكشف والصورة محددة.',sharedCopied:'الصورة اتنسخت. الصقها في المكان اللي عايز تبعتها فيه (واتساب، تيليجرام، المستكشف).',eCopied:'اتنسخت.',eErrLoad:'مقدرتش أعمل كده.',stoT:'حفظ نسخة',stoTo:'الفولدر',stoPick:'اختار فولدر…',stoName:'اسم الملف',stoFmt:'الصيغة',stoSave:'حفظ',stoNoDir:'اختار فولدر الأول.',stoDone:'اتحفظت في: ',stoProg:'جاري الحفظ {i} من {n}…',stoKeep:'نفس الصيغة الأصلية',stoNote:'الملف الأصلي مش بيتغير. لو الفولدر فيه ملف بنفس الاسم، بنضيف رقم للنسخة الجديدة.'});
const cvm=document.createElement('div');cvm.id='cvm';document.body.appendChild(cvm);
const CVF=[['jpg','JPG'],['png','PNG'],['webp','WebP'],['bmp','BMP'],['tiff','TIFF'],['gif','GIF']];
let CV={paths:[],fmt:'jpg',q:90,mode:'keep',w:1920,h:1080,where:'same',dir:'',save:false,busy:false,stop:false,res:null};
try{Object.assign(CV,JSON.parse(localStorage.getItem('cvset')||'{}'))}catch(e){}
const cvPend={};let cvId=0;
window.__convRes=(id,st,info)=>{const f=cvPend[id];if(f){delete cvPend[id];f({st,info})}};
window.__convDir=p=>{CV.dir=p;CV.where='dir';cvSavePrefs();if(cvm.classList.contains('show')&&!CV.busy&&!CV.res)cvBuild();if(ST.open){ST.dir=p;stoBuild()}};
const cvSavePrefs=()=>{try{localStorage.setItem('cvset',JSON.stringify({fmt:CV.fmt,q:CV.q,mode:CV.mode,w:CV.w,h:CV.h,where:CV.where,dir:CV.dir}))}catch(e){}};
window.__convOpen=function(paths,save){if(!paths||!paths.length)return;CV.paths=paths.slice();CV.save=!!save&&paths.length===1;CV.busy=false;CV.stop=false;CV.res=null;CV.prog='';cvm.classList.add('show');cvBuild()};
function cvBuild(){const n=CV.paths.length,nm=baseName(CV.paths[0]);const lossy=CV.fmt==='jpg'||CV.fmt==='webp';
 const notes=[tt('cvNote')];if(CV.fmt==='webp')notes.push(tt('cvWebp'));if(CV.fmt==='gif')notes.push(tt('cvGif'));if(CV.fmt==='jpg'||CV.fmt==='bmp')notes.push(tt('cvJpg'));
 let h='<div class="bx"><h3>'+esc(tt(CV.save?'cvSaveT':'cvT'))+'</h3><div class="cvn">'+esc(n===1?nm:tt('cvN').replace('{n}',n))+'</div>';
 if(CV.res){const r=CV.res;h+='<div class="cvs"><b>'+esc(tt('cvDone').replace('{ok}',r.ok).replace('{bad}',r.bad))+'</b>'+(r.last?'<div class="cvl">'+esc(tt('cvWhere')+r.last)+'</div>':'')+(r.stopped?'<div class="cvl">'+esc(tt('cvStopped'))+'</div>':'')+(r.errs.length?'<div class="cve">'+r.errs.slice(0,8).map(e=>'<div>'+esc(e)+'</div>').join('')+(r.errs.length>8?'<div>…</div>':'')+'</div>':'')+'</div><div class="rw">'+(r.last?'<button class="jb" data-k="show">'+esc(tt('cvShow'))+'</button>':'')+'<button class="jb on" data-k="close">'+esc(tt('cvClose'))+'</button></div></div>';cvm.innerHTML=h;cvWire();return}
 if(CV.busy){h+='<div class="cvs"><b id="cvp">'+esc(CV.prog||'')+'</b><div class="cvbar"><i id="cvbi" style="width:'+(CV.pct||0)+'%"></i></div></div><div class="rw"><button class="jb dng" data-k="stop">'+esc(tt('cvStop'))+'</button></div></div>';cvm.innerHTML=h;cvWire();return}
 h+='<div class="cvr"><label>'+esc(tt('cvFmt'))+'</label><div class="fb">'+CVF.map(f=>'<button class="jb'+(CV.fmt===f[0]?' on':'')+'" data-f="'+f[0]+'">'+f[1]+'</button>').join('')+'</div></div>';
 if(lossy)h+='<div class="cvr"><label>'+esc(tt('cvQ'))+'</label><input type="range" id="cvq" min="30" max="100" value="'+CV.q+'"><b id="cvqv">'+CV.q+'</b></div>';
 h+='<div class="cvr"><label>'+esc(tt('cvSize'))+'</label><select id="cvmode"><option value="keep"'+(CV.mode==='keep'?' selected':'')+'>'+esc(tt('cvKeep'))+'</option><option value="fit"'+(CV.mode==='fit'?' selected':'')+'>'+esc(tt('cvFit'))+'</option></select>'+(CV.mode==='fit'?'<input type="number" id="cvw" min="16" max="20000" value="'+CV.w+'"> × <input type="number" id="cvh" min="16" max="20000" value="'+CV.h+'"> px':'')+'</div>';
 if(!CV.save)h+='<div class="cvr"><label>'+esc(tt('cvOut'))+'</label><div class="fb"><span class="cvl" dir="ltr">'+esc(CV.where==='dir'&&CV.dir?CV.dir:tt('cvSame'))+'</span><button class="jb" data-k="pick">'+esc(tt('cvPick'))+'</button>'+(CV.where==='dir'?'<button class="jb" data-k="same">'+esc(tt('cvSame'))+'</button>':'')+'</div></div>';
 h+='<div class="cvnote">'+notes.map(esc).join('<br>')+'</div><div class="rw"><button class="jb" data-k="cancel">'+esc(tt('cvCancel'))+'</button><button class="jb on" data-k="go">'+esc(tt(CV.save?'cvSave':'cvGo'))+'</button></div></div>';
 cvm.innerHTML=h;cvWire()}
function cvWire(){cvm.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{CV.fmt=b.dataset.f;cvSavePrefs();cvBuild()});
 const q=$('#cvq');if(q)q.oninput=e=>{CV.q=+e.target.value;$('#cvqv').textContent=CV.q;cvSavePrefs()};
 const m=$('#cvmode');if(m)m.onchange=e=>{CV.mode=e.target.value;cvSavePrefs();cvBuild()};
 const w=$('#cvw');if(w){w.oninput=e=>{CV.w=bx(16,20000,+e.target.value||1920);cvSavePrefs()};$('#cvh').oninput=e=>{CV.h=bx(16,20000,+e.target.value||1080);cvSavePrefs()}}
 const wh=$('#cvwh');if(wh)wh.onchange=e=>{CV.where=e.target.value;cvSavePrefs();cvBuild();if(CV.where==='dir'&&!CV.dir)post('conv:pickdir')};
 cvm.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(k==='close'||k==='cancel'){cvm.classList.remove('show')}else if(k==='pick')post('conv:pickdir');else if(k==='same'){CV.where='same';cvSavePrefs();cvBuild()}else if(k==='go')cvRun();else if(k==='stop')CV.stop=true;else if(k==='show'&&CV.res&&CV.res.last)post('explorer:'+CV.res.last)})}
function cvOpts(){return [CV.fmt,CV.q,CV.mode,CV.mode==='fit'?CV.w:0,CV.mode==='fit'?CV.h:0]}
function cvAwait2(id){return new Promise(r=>{cvPend[id]=r})}
function cvAwait(id){return new Promise(r=>{cvPend[id]=r})}
function cvSend(id,where,dir,exact,src,b64){const CH=350000,head=where+'|'+dir+'|'+exact+'|'+src;
 if(!b64||b64.length<=CH){post('conv:wbytes:'+id+'|'+head+'|'+(b64||''));return}
 post('cv:b:'+id+'|'+head);for(let i=0;i<b64.length;i+=CH)post('cv:c:'+id+'|'+b64.slice(i,i+CH));post('cv:e:'+id)}
function spSend(name,data){const CH=350000;if(!data||data.length<=CH){post('savepng:'+name+'|'+(data||''));return}
 post('sp:b:'+name);for(let i=0;i<data.length;i+=CH)post('sp:c:'+name+'|'+data.slice(i,i+CH));post('sp:e:'+name)}
function cvWebp(path){return new Promise((res,rej)=>{const im=new Image();im.crossOrigin='anonymous';const ext=path.split('.').pop().toLowerCase();
 im.onload=()=>{try{let w=im.naturalWidth,h=im.naturalHeight;if(w*h>120e6){rej(new Error(tt('cvBig')));return}if(CV.mode==='fit'){const s=Math.min(1,CV.w/w,CV.h/h);w=Math.max(1,Math.round(w*s));h=Math.max(1,Math.round(h*s))}
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,w,h);
  c.toBlob(b=>{if(!b||b.type!=='image/webp'){rej(new Error('WebP encoder not available'));return}const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1].replace(/\s+/g,''));fr.onerror=()=>rej(new Error('read failed'));fr.readAsDataURL(b)},'image/webp',CV.q/100)}catch(e){rej(e)}};
 im.onerror=()=>rej(new Error(tt('broken')));im.src=pUrl(path,0,!NATIVE.has(ext))})}
async function cvOne(path,exact){const id='c'+(++cvId),pr=cvAwait(id);
 if(CV.fmt==='webp'||exact==='webp'){let b64;try{b64=await cvWebp(path)}catch(e){delete cvPend[id];return{st:'err',info:e.message||String(e)}}cvSend(id,CV.where,CV.dir||'',(typeof exact==='string'&&exact!=='webp'?exact:''),path,b64)}
 else post('conv:one:'+id+'|'+cvOpts().join('|')+'|'+CV.where+'|'+CV.dir+'\n'+path);
 return pr}
async function cvRun(){if(CV.where==='dir'&&!CV.dir&&!CV.save){toast(tt('cvNoDir'));return}
 cvSavePrefs();CV.stop=false;const res={ok:0,bad:0,errs:[],last:'',stopped:false};
 if(CV.save){const id='c'+(++cvId),pr=cvAwait(id);post('conv:saveas:'+id+'|'+cvOpts().join('|')+'\n'+CV.paths[0]);CV.busy=true;CV.prog=tt('cvSaveT');cvBuild();let r=await pr;
  if(r.st==='exists'){const orig=r.info.endsWith('|orig'),pth=r.info.replace(/\|orig$/,'');const yes=await askDlg({title:tt('cvSaveT'),msg:baseName(pth)+'\n'+tt('dReplaceQ')+(orig?'\n'+tt('dReplaceOrig'):''),ok:tt('dReplace'),danger:1});if(!yes){CV.busy=false;cvBuild();return}
   const id3=r.id||id;post('conv:saveas_go:'+id);r=await (cvAwait2(id))}
  if(r.st==='webp'){const r2=await (async()=>{const id2='c'+(++cvId),p2=cvAwait(id2);let b64;try{b64=await cvWebp(CV.paths[0])}catch(e){delete cvPend[id2];return{st:'err',info:e.message}}cvSend(id2,'same','',r.info,CV.paths[0],b64);return p2})();r=r2}
  CV.busy=false;if(r.st==='cancel'){cvBuild();return}if(r.st==='ok'){res.ok=1;res.last=r.info}else{res.bad=1;res.errs.push(baseName(CV.paths[0])+': '+r.info)}CV.res=res;cvBuild();return}
 CV.busy=true;const n=CV.paths.length;
 for(let i=0;i<n;i++){if(CV.stop){res.stopped=true;break}CV.prog=tt('cvProg').replace('{i}',i+1).replace('{n}',n);CV.pct=Math.round(i/n*100);cvBuild();
  const r=await cvOne(CV.paths[i]);if(r.st==='ok'){res.ok++;res.last=r.info}else{res.bad++;res.errs.push(baseName(CV.paths[i])+': '+r.info)}}
 CV.busy=false;CV.res=res;cvBuild()}
document.addEventListener('keydown',e=>{if(cvm.classList.contains('show')&&e.key==='Escape'&&!CV.busy){cvm.classList.remove('show');e.stopPropagation()}},true);
if(DEMO&&q.get('conv')){window.__convOpen([...Array(q.get('conv')==='3'?1:5)].map((_,i)=>'C:\\Users\\User\\Pictures\\Trip\\IMG_'+(1040+i)+'.jpg'),q.get('conv')==='3');
 if(q.get('conv')==='2'){CV.res={ok:4,bad:1,errs:['IMG_1044.jpg: The file is not a valid image'],last:'C:\\Users\\User\\Pictures\\Trip\\IMG_1043.png'};cvBuild()}if(q.get('cvf')){CV.fmt=q.get('cvf');CV.mode='fit';cvBuild()}}

// ---------- in-app dialogs (replace native confirm/alert) ----------
Object.assign(T.en,{dOk:'OK',dCancel:'Cancel',dYes:'Yes',dNo:'No',dDelete:'Delete',dReplace:'Replace',dDiscard:'Discard',dSet:'Set',dKeep:'Keep editing',dReplaceQ:'A file with this name already exists. Replace it?',dReplaceOrig:'This is the original file itself. Replacing it cannot be undone.'});
Object.assign(T.ar,{dOk:'تمام',dCancel:'إلغاء',dYes:'أيوه',dNo:'لأ',dDelete:'حذف',dReplace:'استبدال',dDiscard:'تجاهل',dSet:'تعيين',dKeep:'كمّل التعديل',dReplaceQ:'فيه ملف بنفس الاسم. تستبدله؟',dReplaceOrig:'ده الملف الأصلي نفسه. الاستبدال مش بيترجع.'});
function navBtns(root){try{return [...root.querySelectorAll('button')].filter(b=>!b.disabled&&b.getClientRects().length>0)}catch(e){return[]}}
function navMove(e,root,onCancel,onEnter){
 const k=e.key;
 if(k!=='ArrowLeft'&&k!=='ArrowRight'&&k!=='ArrowUp'&&k!=='ArrowDown'&&k!=='Tab'&&k!=='Enter'&&k!=='Escape')return false;
 const bs=navBtns(root);if(!bs.length)return false;
 const rtl=(getComputedStyle(root).direction==='rtl');
 if(k==='Escape'){e.preventDefault();e.stopPropagation();if(onCancel)onCancel();return true}
 if(k==='Enter'){e.preventDefault();e.stopPropagation();const f=bs.indexOf(document.activeElement)>=0?document.activeElement:(onEnter?onEnter(bs):bs[0]);if(f&&f.click)f.click();return true}
 let step;
 if(k==='Tab')step=e.shiftKey?-1:1;
 else if(k==='ArrowDown')step=1;
 else if(k==='ArrowUp')step=-1;
 else step=(k==='ArrowRight')?(rtl?-1:1):(rtl?1:-1);
 e.preventDefault();e.stopPropagation();
 let i=bs.indexOf(document.activeElement);
 i=(i<0)?(step>0?0:bs.length-1):(i+step+bs.length)%bs.length;
 try{bs[i].focus()}catch(err){}
 return true}
const dlg=document.createElement('div');dlg.id='dlg';document.body.appendChild(dlg);let dlgRes=null;
function askDlg(o){return new Promise(res=>{if(dlgRes)dlgRes(false);dlgRes=res;const ic=o.danger?'<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3zM12 10v4M12 17.500v.01"/></svg>':'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/></svg>';
 dlg.innerHTML='<div class="dbx'+(o.danger?' dg':'')+'" role="dialog" aria-modal="true"><div class="dic">'+ic+'</div><div class="dtx"><h3></h3><p></p></div><div class="dbt"></div></div>';dlg.querySelector('h3').textContent=o.title||'';dlg.querySelector('p').textContent=o.msg||'';
 const bt=dlg.querySelector('.dbt');const mk=(txt,cls,val)=>{const b=document.createElement('button');b.className='jb '+cls;b.textContent=txt;b.onclick=()=>done(val);bt.appendChild(b);return b};
 const cb=o.info?null:mk(o.cancel||tt('dCancel'),'',false),ok=mk(o.ok||tt('dOk'),o.danger?'dng2':'on',true);
 function done(v){dlg.classList.remove('show');document.removeEventListener('keydown',kd,true);dlgRes=null;res(v)}
 function kd(e){navMove(e,dlg,()=>done(false),bs=>(o.danger&&cb)?cb:ok)}
 document.addEventListener('keydown',kd,true);dlg.classList.add('show');(o.danger&&cb?cb:ok).focus()})}

// ---------- image editor ----------
Object.assign(T.en,{eTitle:'Edit',eCrop:'Crop & rotate',eAdj:'Adjust',eFil:'Filters',eTxt:'Text',eRes:'Resize',eUndo:'Undo',eRedo:'Redo',eSaveC:'Save a copy',eCopy:'Copy',eSaveTo:'Save…',eSaveO:'Save over the original…',eMore:'More',free:'Free',orig:'Original',rotL:'Rotate left',rotR:'Rotate right',flipH:'Flip horizontal',flipV:'Flip vertical',angle:'Straighten',resetC:'Reset crop',br:'Brightness',co:'Contrast',sa:'Saturation',ex:'Exposure',wa:'Warmth',sh:'Sharpen',reset:'Reset',f_none:'Original',f_bw:'Black & white',f_sepia:'Sepia',f_vivid:'Vivid',f_fade:'Fade',f_cool:'Cool',f_warm:'Warm',f_vintage:'Vintage',f_noir:'Noir',addTxt2:'Add text',txtSize:'Size',txtCol:'Color',txtShadow:'Shadow',noTxt:'No text yet. Press "Add text".',outSize:'Output size',keepAsp:'Keep proportions',pct:'Scale',fmtSame:'Same format',eSaved:'Saved: ',eAskOver:'Replace the original file with the edited version? The original cannot be recovered and photo metadata (EXIF) is lost.',eDiscard:'Discard your changes?',eRename:'Rename',eCopyP:'Copy path',eCopyI:'Copy image',eWall:'Set as wallpaper',eWallAsk:'Set this image as your desktop wallpaper?',eWallOk:'Wallpaper changed',eCopied:'Copied',eNoClip:'No image on the clipboard.',eErrLoad:'Could not open this image for editing.',eNote:'Edits are saved as a new file (name_edited). Photo metadata (EXIF) is not kept.',eSaving:'Saving…',eNoData:'The editor could not encode this image, so nothing was saved. Try a smaller crop or a different format.',eUnsaved:'You have unsaved edits. Save them before closing?',eDiscardExit:'Discard and exit',eKeepEdit:'Keep editing',tapT:'Drag the text to move it',f_punch:'Punchy',f_matte:'Matte',f_golden:'Golden',f_teal:'Teal',f_dram:'Dramatic',f_soft:'Soft',f_mono:'Mono',f_old:'Old photo',f_neon:'Neon',f_cold:'Cold blue',f_film:'Film'});
Object.assign(T.ar,{eTitle:'تعديل',eCrop:'قص وتدوير',eAdj:'ضبط',eFil:'فلاتر',eTxt:'نص',eRes:'تغيير الحجم',eUndo:'تراجع',eRedo:'إعادة',eSaveC:'حفظ نسخة',eCopy:'نسخ',eSaveTo:'حفظ…',eSaveO:'حفظ فوق الأصلية…',eMore:'المزيد',free:'حر',orig:'الأصلي',rotL:'تدوير لليسار',rotR:'تدوير لليمين',flipH:'قلب أفقي',flipV:'قلب رأسي',angle:'تعديل الميل',resetC:'إعادة القص',br:'السطوع',co:'التباين',sa:'التشبع',ex:'التعريض',wa:'الدفء',sh:'الحدة',reset:'إعادة ضبط',f_none:'الأصلي',f_bw:'أبيض وأسود',f_sepia:'سيبيا',f_vivid:'زاهي',f_fade:'باهت',f_cool:'بارد',f_warm:'دافئ',f_vintage:'قديم',f_noir:'نوار',addTxt2:'إضافة نص',txtSize:'الحجم',txtCol:'اللون',txtShadow:'ظل',noTxt:'مفيش نص لسه. دوس "إضافة نص".',outSize:'حجم الناتج',keepAsp:'الحفاظ على النسبة',pct:'النسبة',fmtSame:'نفس الصيغة',eSaved:'اتحفظ: ',eAskOver:'تستبدل الملف الأصلي بالنسخة المعدلة؟ الأصلي مش هيترجع وبيانات الصورة (EXIF) هتضيع.',eDiscard:'تتجاهل التعديلات؟',eRename:'تغيير الاسم',eCopyP:'نسخ المسار',eCopyI:'نسخ الصورة',eWall:'تعيين كخلفية',eWallAsk:'تخلي الصورة دي خلفية سطح المكتب؟',eWallOk:'اتغيرت الخلفية',eCopied:'اتنسخ',eNoClip:'مفيش صورة في الحافظة.',eErrLoad:'مقدرتش أفتح الصورة للتعديل.',eNote:'التعديلات بتتحفظ كملف جديد (اسم_edited). بيانات الصورة (EXIF) مبتتحفظش.',eSaving:'جاري الحفظ…',eNoData:'المحرر مقدرش يجهّز الصورة، فمفيش حاجة اتحفظت. جرّب قص أصغر أو صيغة تانية.',eUnsaved:'فيه تعديلات مش متحفظة. تحفظها قبل ما تقفل؟',eDiscardExit:'اتجاهل واقفل',eKeepEdit:'أكمل تعديل',tapT:'اسحب النص عشان تحركه',f_punch:'قوي',f_matte:'مطفي',f_golden:'ذهبي',f_teal:'أزرق مخضر',f_dram:'درامي',f_soft:'ناعم',f_mono:'مونو',f_old:'صورة قديمة',f_neon:'نيون',f_cold:'أزرق بارد',f_film:'فيلم'});
const BUILD='b2026-12-04-14';
// ctx.filter is supported in Chromium (WebView2), but never assume it: probe once and keep a
// pixel-math fallback so an export can never silently drop the filter or come out blank.
const CANFILTER=(()=>{try{const c=document.createElement('canvas').getContext('2d');c.filter='sepia(1)';const ok=c.filter==='sepia(1)';c.filter='none';return ok}catch(e){return false}})();
function fMatrix(list){
 const I=[[1,0,0],[0,1,0],[0,0,1]];let M=I.slice(),O=[0,0,0];
 const mul=(A,B)=>{const C=[[0,0,0],[0,0,0],[0,0,0]];for(let i=0;i<3;i++)for(let j=0;j<3;j++){let t=0;for(let k=0;k<3;k++)t+=A[i][k]*B[k][j];C[i][j]=t}return C};
 const apply=(A,o)=>{const N=mul(A,M);const n=[0,0,0];for(let i=0;i<3;i++){n[i]=A[i][0]*O[0]+A[i][1]*O[1]+A[i][2]*O[2]+o[i]}M=N;O=n};
 const lum=[.2126,.7152,.0722],sep=[[.393,.769,.189],[.349,.686,.168],[.272,.534,.131]];
 for(const fn of list){
  const m=/^\s*([a-z-]+)\s*\(\s*([-0-9.]+)\s*(deg)?\s*\)\s*$/i.exec(fn);if(!m)continue;
  const k=m[1].toLowerCase(),v=parseFloat(m[2]);const a=Math.max(0,Math.min(1,v));
  if(k==='grayscale'){const A=[[0,0,0],[0,0,0],[0,0,0]];for(let i=0;i<3;i++)for(let j=0;j<3;j++)A[i][j]=(i===j?1-a:0)+a*lum[j];apply(A,[0,0,0])}
  else if(k==='sepia'){const A=[[0,0,0],[0,0,0],[0,0,0]];for(let i=0;i<3;i++)for(let j=0;j<3;j++)A[i][j]=(i===j?1-a:0)+a*sep[i][j];apply(A,[0,0,0])}
  else if(k==='saturate'){const A=[[lum[0]+a*(1-lum[0]),lum[1]*(1-a),lum[2]*(1-a)],[lum[0]*(1-a),lum[1]+a*(1-lum[1]),lum[2]*(1-a)],[lum[0]*(1-a),lum[1]*(1-a),lum[2]+a*(1-lum[2])]];apply(A,[0,0,0])}
  else if(k==='brightness'){apply([[a,0,0],[0,a,0],[0,0,a]],[0,0,0])}
  else if(k==='contrast'){apply([[a,0,0],[0,a,0],[0,0,a]],[128*(1-a),128*(1-a),128*(1-a)])}
  else if(k==='hue-rotate'){const r=v*Math.PI/180,c=Math.cos(r),sn=Math.sin(r);apply([[lum[0]+c*(1-lum[0])+sn*-lum[0],lum[1]+c*-lum[1]+sn*-lum[1],lum[2]+c*-lum[2]+sn*(1-lum[2])],[lum[0]+c*-lum[0]+sn*.143,lum[1]+c*(1-lum[1])+sn*.14,lum[2]+c*-lum[2]+sn*-.283],[lum[0]+c*-lum[0]+sn*-.787,lum[1]+c*-lum[1]+sn*.715,lum[2]+c*(1-lum[2])+sn*.072]],[0,0,0])}
 }
 return {M,O};
}
function pxFilter(c,fstr){
 const {M,O}=fMatrix(fstr.split(/\s+(?=[a-z-]+\()/i));
 const out=mkc(c.width,c.height),x=out.getContext('2d');x.drawImage(c,0,0);
 const id=x.getImageData(0,0,out.width,out.height),d=id.data;
 for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];
  d[i]=M[0][0]*r+M[0][1]*g+M[0][2]*b+O[0];
  d[i+1]=M[1][0]*r+M[1][1]*g+M[1][2]*b+O[1];
  d[i+2]=M[2][0]*r+M[2][1]*g+M[2][2]*b+O[2];}
 x.putImageData(id,0,0);return out;
}
let edOn=false;const E={path:'',img:null,pv:null,st:null,undo:[],redo:[],tab:'crop',sel:null,dirty:false,fmt:'same',busy:false};
const FILT={none:'',bw:'grayscale(1) contrast(1.1)',sepia:'sepia(.85)',vivid:'saturate(1.5) contrast(1.1)',fade:'contrast(.85) brightness(1.1) saturate(.8)',cool:'saturate(1.05) hue-rotate(8deg)',warm:'sepia(.25) saturate(1.2)',vintage:'sepia(.45) contrast(.9) brightness(1.05) saturate(.85)',noir:'grayscale(1) contrast(1.4) brightness(.9)',punch:'saturate(1.35) contrast(1.2)',matte:'contrast(.82) brightness(1.08) saturate(.9) sepia(.08)',golden:'sepia(.3) saturate(1.35) brightness(1.06) hue-rotate(-6deg)',teal:'saturate(1.1) hue-rotate(-12deg) contrast(1.12)',dram:'contrast(1.35) brightness(.95) saturate(1.1)',soft:'brightness(1.06) contrast(.92) saturate(.95)',mono:'grayscale(1) brightness(1.05) contrast(.95)',old:'sepia(.7) contrast(.85) brightness(1.02)',neon:'saturate(1.8) hue-rotate(20deg) contrast(1.15)',cold:'saturate(.9) hue-rotate(-18deg) brightness(1.03)',film:'contrast(1.15) saturate(1.15) sepia(.12)'};
const newSt=()=>({rot:0,fh:0,fv:0,angle:0,crop:{x:0,y:0,w:1,h:1},ratio:'free',adj:{br:0,co:0,sa:0,ex:0,wa:0,sh:0},filter:'none',rw:0,texts:[]});
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
function edTrans(src,st){const sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height,odd=st.rot%2,tw=odd?sh:sw,th=odd?sw:sh,c=mkc(tw,th),x=c.getContext('2d');x.translate(tw/2,th/2);const A=Math.abs(st.angle)*Math.PI/180;x.rotate(st.angle*Math.PI/180);const s=A?Math.cos(A)+Math.sin(A)*Math.max(tw/th,th/tw):1;x.scale(s*(st.fh?-1:1),s*(st.fv?-1:1));x.rotate(st.rot*Math.PI/2);x.imageSmoothingQuality='high';x.drawImage(src,-sw/2,-sh/2);return c}
function edAdjust(c,st){const a=st.adj,f=[];const b=(1+a.br/100)*Math.pow(2,a.ex/100*.8);if(Math.abs(b-1)>.005)f.push('brightness('+b.toFixed(3)+')');if(a.co)f.push('contrast('+(1+a.co/100).toFixed(3)+')');if(a.sa)f.push('saturate('+(1+a.sa/100).toFixed(3)+')');if(FILT[st.filter])f.push(FILT[st.filter]);
 let out=c;if(f.length){if(CANFILTER){out=mkc(c.width,c.height);const x=out.getContext('2d');x.filter=f.join(' ');x.drawImage(c,0,0);x.filter='none'}else out=pxFilter(c,f.join(' '))}
 if(a.wa||a.sh){const x=out.getContext('2d'),id=x.getImageData(0,0,out.width,out.height),d=id.data;
  if(a.wa){const w=a.wa*.5;for(let i=0;i<d.length;i+=4){d[i]=d[i]+w;d[i+2]=d[i+2]-w}}
  if(a.sh){const k=a.sh/100*.9,W=out.width,H=out.height,s=new Uint8ClampedArray(d);for(let y=1;y<H-1;y++)for(let xx=1;xx<W-1;xx++){const p=(y*W+xx)*4;for(let ch=0;ch<3;ch++){const v=s[p+ch]*(1+4*k)-k*(s[p+ch-4]+s[p+ch+4]+s[p+ch-W*4]+s[p+ch+W*4]);d[p+ch]=v}}}
  x.putImageData(id,0,0)}
 return out}
function edRender(src,st,o){o=o||{};const T0=edTrans(src,st);let c=T0;if(!o.noCrop){const k=st.crop,cx=Math.round(k.x*T0.width),cy=Math.round(k.y*T0.height),cw=Math.max(1,Math.round(k.w*T0.width)),ch=Math.max(1,Math.round(k.h*T0.height));if(cw!==T0.width||ch!==T0.height||cx||cy){c=mkc(cw,ch);c.getContext('2d').drawImage(T0,cx,cy,cw,ch,0,0,cw,ch)}}
 c=edAdjust(c,st);return c}
function edFinal(){const c0=edRender(E.img,E.st);let c=c0;if(E.st.rw>0&&E.st.rw!==c0.width){const w=E.st.rw,h=Math.max(1,Math.round(c0.height*w/c0.width));c=mkc(w,h);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c0,0,0,w,h)}
 const x=c.getContext('2d');for(const t of E.st.texts)edDrawText(x,t,c.width,c.height);return c}
function edDrawText(x,t,W,H){const px=t.size*H,bw=t.w*W;x.save();x.font=(t.i?'italic ':'')+(t.b?'700 ':'400 ')+px+"px '"+t.font+"','Segoe UI','Tahoma',sans-serif";x.direction=t.dir;x.textBaseline='top';x.fillStyle=t.color;
 if(t.shadow){x.shadowColor='rgba(0,0,0,.65)';x.shadowBlur=px*.12;x.shadowOffsetY=px*.04}
 const lines=[];t.text.split('\n').forEach(par=>{let line='';par.split(/(\s+)/).forEach(w=>{const tt2=line+w;if(line&&x.measureText(tt2).width>bw&&w.trim()){lines.push(line.trimEnd());line=w.trimStart()}else line=tt2});lines.push(line.trimEnd())});
 const lh=px*1.3,left=t.x*W;x.textAlign=t.al==='center'?'center':(t.al==='right'?'right':'left');const ax=t.al==='center'?left+bw/2:(t.al==='right'?left+bw:left);lines.forEach((l,k)=>x.fillText(l,ax,t.y*H+k*lh+(lh-px)/2));x.restore()}
// ---- UI
const ied=document.createElement('div');ied.id='ied';document.body.appendChild(ied);
function edSnap(){E.undo.push(JSON.stringify(E.st));if(E.undo.length>80)E.undo.shift();E.redo=[];E.dirty=true}
function edDo(fn){edSnap();fn();edRefresh(true)}
function edUndo(){if(!E.undo.length)return;E.redo.push(JSON.stringify(E.st));E.st=JSON.parse(E.undo.pop());edRefresh(true)}
function edRedo(){if(!E.redo.length)return;E.undo.push(JSON.stringify(E.st));E.st=JSON.parse(E.redo.pop());edRefresh(true)}
window.__edit=function(path,textMode){if(DEMO&&!path)return;E.path=path;E.busy=true;const im=new Image();im.crossOrigin='anonymous';const ext=path.split('.').pop().toLowerCase();
 im.onload=()=>{E.img=im;const m=Math.max(im.naturalWidth,im.naturalHeight),f=Math.min(1,1600/m);E.pv=mkc(im.naturalWidth*f,im.naturalHeight*f);const x=E.pv.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,E.pv.width,E.pv.height);E.pf=f;
  E.st=newSt();E.undo=[];E.redo=[];E.dirty=false;E.sel=null;E.tab=textMode?'text':'crop';E.busy=false;edOn=true;cm.classList.remove('show');ied.classList.add('show');edBuild();if(textMode)edAddText(true);edRefresh(true)};
 im.onerror=()=>{E.busy=false;toast(tt('eErrLoad'))};im.src=pUrl(path,0,!NATIVE.has(ext))};
function ask3(title,msg,opts){return new Promise(res=>{
 let m=$('#jpick');if(!m){m=document.createElement('div');m.id='jpick';document.body.appendChild(m)}
 m.innerHTML='<div class="bx" style="width:min(470px,92vw)"><h3></h3><p class="a3m" style="margin:0;font-size:13px;line-height:1.6;opacity:.8"></p><div class="rw" style="flex-wrap:wrap;gap:8px;justify-content:flex-end"></div></div>';
 m.style.zIndex=300;m.classList.add('show');m.querySelector('h3').textContent=title;m.querySelector('.a3m').textContent=msg;
 const rw=m.querySelector('.rw');let done=false;
 const fin=k=>{if(done)return;done=true;m.classList.remove('show');document.removeEventListener('keydown',key,true);res(k)};
 opts.forEach(o=>{const b=document.createElement('button');b.className='jb'+(o.on?' on':'')+(o.danger?' dng':'');b.textContent=o.label;b.onclick=()=>fin(o.k);rw.appendChild(b)});
 const key=e=>{navMove(e,m,()=>fin('keep'),bs=>bs.find(b=>b.classList.contains('on'))||bs[0])};
 document.addEventListener('keydown',key,true);setTimeout(()=>{const f=rw.querySelector('.jb.on')||rw.querySelector('.jb');if(f)try{f.focus()}catch(e){}},40);})}
function edCloseNow(){edOn=false;ied.classList.remove('show');ied.innerHTML='';E.img=null;E.pv=null}
function edClose(force){if(force||!E.dirty){edCloseNow();return}
 ask3(tt('eTitle'),tt('eUnsaved'),[{k:'save',label:tt('eSaveTo'),on:1},{k:'discard',label:tt('eDiscardExit'),danger:1},{k:'keep',label:tt('eKeepEdit')}]).then(k=>{
  if(k==='save'){Promise.resolve(edSave('to')).then(()=>{if(!E.dirty)edCloseNow()}).catch(()=>{})}
  else if(k==='discard')edCloseNow()})}
const ICN=p=>'<svg viewBox="0 0 24 24">'+p+'</svg>';
function edBuild(){const tabs=[['crop','eCrop','<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>'],['adj','eAdj','<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'],['fil','eFil','<circle cx="9" cy="10" r="5.500"/><circle cx="15" cy="10" r="5.500"/><circle cx="12" cy="15" r="5.500"/>'],['text','eTxt','<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'],['res','eRes','<path d="M4 4h6M4 4v6M20 20h-6M20 20v-6M4 4l7 7M20 20l-7-7"/>']];
 ied.innerHTML='<div id="etop"><button class="rb" id="ex" title="'+esc(tt('close'))+'">'+ICN('<path d="M6 6l12 12M18 6L6 18"/>')+'</button><b id="enm"></b><span class="sp"></span><button class="jb" id="eun">'+esc(tt('eUndo'))+'</button><button class="jb" id="ere">'+esc(tt('eRedo'))+'</button><select id="efmt"></select><button class="jb" id="ecp">'+esc(tt('eCopy'))+'</button><button class="jb on" id="esv">'+esc(tt('eSaveTo'))+'</button><button class="rb" id="emo" title="'+esc(tt('eMore'))+'">'+ICN('<circle cx="5.5" cy="12" r="1.600"/><circle cx="12" cy="12" r="1.600"/><circle cx="18.500" cy="12" r="1.600"/>')+'</button></div><div id="ebody"><div id="etabs">'+tabs.map(t=>'<button data-t="'+t[0]+'" title="'+esc(tt(t[1]))+'">'+ICN(t[2])+'<span>'+esc(tt(t[1]))+'</span></button>').join('')+'</div><div id="earea"><div id="ewrap"><canvas id="ecv"></canvas><div id="etx"></div><div id="ecb"></div></div></div><div id="epan"></div></div>';
 $('#enm').textContent=baseName(E.path);$('#ex').onclick=()=>edClose();$('#eun').onclick=edUndo;$('#ere').onclick=edRedo;$('#ecp').onclick=edCopy;$('#esv').onclick=()=>edSave('to');
 const ext=E.path.split('.').pop().toLowerCase();$('#efmt').innerHTML=[['same',tt('fmtSame')],['jpg','JPG'],['png','PNG'],['webp','WebP']].map(a=>'<option value="'+a[0]+'"'+(E.fmt===a[0]?' selected':'')+'>'+esc(a[1])+'</option>').join('');$('#efmt').onchange=e=>{E.fmt=e.target.value};
 $('#emo').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();edMore(r.left,r.bottom+6)};
 ied.querySelectorAll('#etabs button').forEach(b=>b.onclick=()=>{E.tab=b.dataset.t;edRefresh(true)});
 const ea=$('#earea');new ResizeObserver(()=>{if(edOn)edLayout()}).observe(ea);edBindCrop();edBindText()}
let edRaf=0;
function edRefresh(panel){if(!edOn)return;ied.querySelectorAll('#etabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===E.tab));$('#eun').disabled=!E.undo.length;$('#ere').disabled=!E.redo.length;if(panel)edPanel();if(!edRaf)edRaf=requestAnimationFrame(()=>{edRaf=0;edDraw()})}
function edDraw(){if(!edOn||!E.pv)return;const cropTab=E.tab==='crop';const c=edRender(E.pv,E.st,{noCrop:cropTab});const cv=$('#ecv');cv.width=c.width;cv.height=c.height;cv.getContext('2d').drawImage(c,0,0);E.dispW=c.width;E.dispH=c.height;edLayout()}
function edLayout(){const a=$('#earea'),cv=$('#ecv');if(!a||!cv||!E.dispW)return;const aw=a.clientWidth-40,ah=a.clientHeight-40,s=Math.min(aw/E.dispW,ah/E.dispH);const w=Math.max(20,E.dispW*s),h=Math.max(20,E.dispH*s);const wr=$('#ewrap');wr.style.width=w+'px';wr.style.height=h+'px';cv.style.width=w+'px';cv.style.height=h+'px';E.cw=w;E.ch=h;
 const cropTab=E.tab==='crop';$('#ecb').style.display=cropTab?'block':'none';$('#etx').style.display=cropTab?'none':'block';if(cropTab)edDrawCrop();else edDrawTexts()}

const ED_RATIOS=[['free','free'],['orig','orig'],['1:1',1],['4:3',4/3],['3:2',1.5],['16:9',16/9],['3:4',3/4],['2:3',2/3],['9:16',9/16]];
function ratioNum(){const k=E.st.ratio;if(k==='free')return null;if(k==='orig')return E.dispW/E.dispH;const r=ED_RATIOS.find(a=>a[0]===k);return r?r[1]:null}
function edTrackStart(){if(E.slide==null)E.slide=JSON.stringify(E.st)}
function edTrackEnd(){if(E.slide!=null){if(E.slide!==JSON.stringify(E.st)){E.undo.push(E.slide);if(E.undo.length>80)E.undo.shift();E.redo=[];E.dirty=true}E.slide=null;const u=$('#eun');if(u){u.disabled=!E.undo.length;$('#ere').disabled=!E.redo.length}}}
// crop overlay
function edBindCrop(){const cb=$('#ecb');cb.innerHTML='<div class="cbx"><i data-h="nw"></i><i data-h="n"></i><i data-h="ne"></i><i data-h="e"></i><i data-h="se"></i><i data-h="s"></i><i data-h="sw"></i><i data-h="w"></i></div>';
 let drag=null;cb.addEventListener('pointerdown',e=>{const h=e.target.dataset.h||(e.target.classList.contains('cbx')?'mv':null);if(!h)return;edTrackStart();drag={h,x:e.clientX,y:e.clientY,o:{...E.st.crop}};cb.setPointerCapture(e.pointerId);e.preventDefault()});
 cb.addEventListener('pointermove',e=>{if(!drag)return;const s=E.st.crop,o=drag.o,h=drag.h,dx=(e.clientX-drag.x)/E.cw,dy=(e.clientY-drag.y)/E.ch,r=ratioNum();
  if(h==='mv'){s.x=bx(0,1-o.w,o.x+dx);s.y=bx(0,1-o.h,o.y+dy)}else{let x1=o.x,y1=o.y,x2=o.x+o.w,y2=o.y+o.h;if(h.includes('w'))x1=bx(0,x2-.04,o.x+dx);if(h.includes('e'))x2=bx(x1+.04,1,x2+dx);if(h.includes('n'))y1=bx(0,y2-.04,o.y+dy);if(h.includes('s'))y2=bx(y1+.04,1,y2+dy);
   if(r&&h.length===2){const k=r*E.dispH/E.dispW;let nw=x2-x1,nh=y2-y1;if(nw/nh>k)nw=nh*k;else nh=nw/k;if(h.includes('w'))x1=x2-nw;else x2=x1+nw;if(h.includes('n'))y1=y2-nh;else y2=y1+nh}
   s.x=x1;s.y=y1;s.w=x2-x1;s.h=y2-y1}edDrawCrop()});
 cb.addEventListener('pointerup',()=>{if(drag){drag=null;edTrackEnd()}})}
function edDrawCrop(){const b=$('#ecb .cbx');if(!b)return;const c=E.st.crop;b.style.left=c.x*E.cw+'px';b.style.top=c.y*E.ch+'px';b.style.width=c.w*E.cw+'px';b.style.height=c.h*E.ch+'px';$('#ecb').classList.toggle('fixr',E.st.ratio!=='free')}
function edSetRatio(k){edSnap();E.st.ratio=k;const r=ratioNum();if(r){const kk=r*E.dispH/E.dispW;let w=1,h=1;if(kk>=1)h=1/kk;else w=kk;E.st.crop={x:(1-w)/2,y:(1-h)/2,w,h}}edRefresh(true)}
// text layers
function edAddText(silent){if(!silent)edSnap();const t={id:uid(),x:.1,y:.4,w:.8,size:.07,text:tt('defTxt'),font:lang==='ar'?'Cairo':'Segoe UI',color:'#ffffff',b:1,i:0,al:'center',dir:lang==='ar'?'rtl':'ltr',shadow:1};E.st.texts.push(t);E.sel=t.id;E.tab='text';edRefresh(true)}
function edDrawTexts(){const box=$('#etx');if(!box)return;box.innerHTML='';for(const t of E.st.texts){const d=document.createElement('div');d.className='etxi'+(E.sel===t.id?' sel':'');d.dataset.id=t.id;d.textContent=t.text;
  d.style.cssText='left:'+t.x*E.cw+'px;top:'+t.y*E.ch+'px;width:'+t.w*E.cw+'px;font-size:'+t.size*E.ch+'px;line-height:1.3;color:'+t.color+';font-family:\''+t.font+'\',\'Segoe UI\',\'Tahoma\',sans-serif;font-weight:'+(t.b?700:400)+';font-style:'+(t.i?'italic':'normal')+';text-align:'+t.al+';direction:'+t.dir+(t.shadow?';text-shadow:0 '+(t.size*E.ch*.04)+'px '+(t.size*E.ch*.12)+'px rgba(0,0,0,.65)':'');
  if(E.sel===t.id){const h=document.createElement('i');h.className='tw';d.appendChild(h)}box.appendChild(d)}}
function edBindText(){const box=$('#etx');let dr=null;box.addEventListener('pointerdown',e=>{const d=e.target.closest('.etxi');if(!d){if(E.sel){E.sel=null;edDrawTexts();if(E.tab==='text')edPanel()}return}const t=E.st.texts.find(x=>x.id===d.dataset.id);if(!t)return;const was=E.sel;E.sel=t.id;edTrackStart();dr={t,rs:e.target.classList.contains('tw'),x:e.clientX,y:e.clientY,ox:t.x,oy:t.y,ow:t.w};box.setPointerCapture(e.pointerId);e.preventDefault();if(was!==t.id){edDrawTexts();edPanel()}});
 box.addEventListener('pointermove',e=>{if(!dr)return;const dx=(e.clientX-dr.x)/E.cw,dy=(e.clientY-dr.y)/E.ch;if(dr.rs)dr.t.w=bx(.08,1-dr.t.x,dr.ow+dx);else{dr.t.x=bx(-.2,1-.05,dr.ox+dx);dr.t.y=bx(-.1,1-.03,dr.oy+dy)}edDrawTexts()});
 box.addEventListener('pointerup',()=>{if(dr){dr=null;edTrackEnd()}})}
// panels
function edSlider(k,label,min,max,val,unit){return '<div class="erow"><label>'+esc(label)+'<b id="v_'+k+'">'+val+(unit||'')+'</b></label><input type="range" data-k="'+k+'" min="'+min+'" max="'+max+'" value="'+val+'"></div>'}
function edBindSliders(root,get,set){root.querySelectorAll('input[type=range][data-k]').forEach(r=>{r.addEventListener('input',()=>{edTrackStart();set(r.dataset.k,+r.value);const v=$('#v_'+r.dataset.k);if(v)v.textContent=r.value+(r.dataset.u||'');edRefresh(false)});r.addEventListener('change',edTrackEnd)})}
function edDims(){const odd=E.st.rot%2,tw=odd?E.img.naturalHeight:E.img.naturalWidth,th=odd?E.img.naturalWidth:E.img.naturalHeight;return{w:Math.max(1,Math.round(tw*E.st.crop.w)),h:Math.max(1,Math.round(th*E.st.crop.h))}}
function edPanel(){const p=$('#epan');if(!p)return;const st=E.st;let h='';
 if(E.tab==='crop'){h='<h4>'+esc(tt('eCrop'))+'</h4><div class="chips">'+ED_RATIOS.map(r=>'<button class="jb'+(st.ratio===r[0]?' on':'')+'" data-r="'+r[0]+'">'+esc(r[0]==='free'?tt('free'):r[0]==='orig'?tt('orig'):r[0])+'</button>').join('')+'</div><div class="chips"><button class="jb" data-a="rl">⟲ '+esc(tt('rotL'))+'</button><button class="jb" data-a="rr">⟳ '+esc(tt('rotR'))+'</button><button class="jb" data-a="fh">⇋ '+esc(tt('flipH'))+'</button><button class="jb" data-a="fv">⇵ '+esc(tt('flipV'))+'</button></div>'+edSlider('angle',tt('angle'),-45,45,st.angle,'°').replace('data-k="angle"','data-k="angle" data-u="°"')+'<div class="chips"><button class="jb" data-a="rc">'+esc(tt('resetC'))+'</button></div>'}
 else if(E.tab==='adj'){h='<h4>'+esc(tt('eAdj'))+'</h4>'+[['br','br'],['co','co'],['sa','sa'],['ex','ex'],['wa','wa'],['sh','sh']].map(a=>edSlider(a[0],tt(a[1]),a[0]==='sh'?0:-100,100,st.adj[a[0]])).join('')+'<div class="chips"><button class="jb" data-a="ra">'+esc(tt('reset'))+'</button></div>'}
 else if(E.tab==='fil'){h='<h4>'+esc(tt('eFil'))+'</h4><div class="fgrid">'+Object.keys(FILT).map(k=>'<button class="fb2'+(st.filter===k?' on':'')+'" data-fl="'+k+'"><canvas width="96" height="72"></canvas><span>'+esc(tt('f_'+k))+'</span></button>').join('')+'</div>'}
 else if(E.tab==='text'){const t=st.texts.find(x=>x.id===E.sel);h='<h4>'+esc(tt('eTxt'))+'</h4><div class="chips"><button class="jb on" data-a="at">+ '+esc(tt('addTxt2'))+'</button></div>'+(st.texts.length?'':'<p class="eh">'+esc(tt('noTxt'))+'</p>');
  if(t){h+='<textarea id="etxa" rows="3" dir="auto"></textarea><div class="erow"><button class="fbtn" id="etf" style="font-family:&quot;'+t.font+'&quot;">'+esc(t.font)+'</button><input type="color" id="etc" value="'+t.color+'"></div>'+edSlider('tsize',tt('txtSize'),2,30,Math.round(t.size*100),'%')+'<div class="chips"><button class="jb'+(t.b?' on':'')+'" data-a="tb"><b>B</b></button><button class="jb'+(t.i?' on':'')+'" data-a="ti"><i>I</i></button><button class="jb'+(t.al==='left'?' on':'')+'" data-a="tl">⟸</button><button class="jb'+(t.al==='center'?' on':'')+'" data-a="tc">≡</button><button class="jb'+(t.al==='right'?' on':'')+'" data-a="tr">⟹</button><button class="jb" data-a="td">'+(t.dir==='rtl'?'RTL ⇄':'LTR ⇄')+'</button><button class="jb'+(t.shadow?' on':'')+'" data-a="ts">'+esc(tt('txtShadow'))+'</button><button class="jb dng" data-a="tx">'+esc(tt('del'))+'</button></div>'}
  else if(st.texts.length)h+='<div class="chips">'+st.texts.map((x,i)=>'<button class="jb" data-sel="'+x.id+'">'+esc((x.text||'').slice(0,14)||('#'+(i+1)))+'</button>').join('')+'</div>'}
 else{const d=edDims(),w=st.rw||d.w,hh=Math.round(d.h*w/d.w);h='<h4>'+esc(tt('eRes'))+'</h4><div class="erow"><label>'+esc(tt('outSize'))+'</label></div><div class="erow"><input type="number" id="erw" min="16" max="20000" value="'+w+'"> × <input type="number" id="erh" min="16" max="20000" value="'+hh+'"> px</div><div class="chips">'+[25,50,75,100].map(v=>'<button class="jb" data-pc="'+v+'">'+v+'%</button>').join('')+'</div><p class="eh">'+esc(tt('keepAsp'))+'</p>'}
 h+='<p class="eh en">'+esc(tt('eNote'))+'</p>';p.innerHTML=h;
 p.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>edSetRatio(b.dataset.r));
 p.querySelectorAll('[data-fl]').forEach(b=>{b.onclick=()=>edDo(()=>{E.st.filter=b.dataset.fl});const c=b.querySelector('canvas'),x=c.getContext('2d');x.filter=FILT[b.dataset.fl]||'none';const s=Math.max(c.width/E.pv.width,c.height/E.pv.height);x.drawImage(E.pv,(c.width-E.pv.width*s)/2,(c.height-E.pv.height*s)/2,E.pv.width*s,E.pv.height*s)});
 p.querySelectorAll('[data-sel]').forEach(b=>b.onclick=()=>{E.sel=b.dataset.sel;edPanel();edDrawTexts()});
 p.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>edAct(b.dataset.a));
 if(E.tab==='crop')edBindSliders(p,null,(k,v)=>{E.st.angle=v});
 if(E.tab==='adj')edBindSliders(p,null,(k,v)=>{E.st.adj[k]=v});
 if(E.tab==='text'){const t=st.texts.find(x=>x.id===E.sel);if(t){const ta=$('#etxa');ta.value=t.text;ta.addEventListener('input',()=>{edTrackStart();t.text=ta.value;edDrawTexts()});ta.addEventListener('change',edTrackEnd);ta.addEventListener('blur',edTrackEnd);
   const _fb=$('#etf');if(_fb)fontBtn(_fb,()=>t.font,{preview:f=>{t.font=f;edDrawTexts()},restore:()=>{t.font=_fb.__orig||t.font;edDrawTexts()},commit:f=>{t.font=_fb.__orig||t.font;edDo(()=>{const x=E.st.texts.find(y=>y.id===t.id);if(x)x.font=f})}});
   if(_fb)_fb.addEventListener('mouseenter',()=>{_fb.__orig=t.font},{once:true});const c=$('#etc');c.addEventListener('input',()=>{edTrackStart();t.color=c.value;edDrawTexts()});c.addEventListener('change',edTrackEnd);
   edBindSliders(p,null,(k,v)=>{t.size=v/100;edDrawTexts()})}}
 if(E.tab==='res'){const d=edDims();const set=w=>{w=bx(16,20000,Math.round(+w||d.w));edDo(()=>{E.st.rw=(w===d.w?0:w)})};$('#erw').onchange=e=>set(e.target.value);$('#erh').onchange=e=>set(Math.round(+e.target.value*d.w/d.h));p.querySelectorAll('[data-pc]').forEach(b=>b.onclick=()=>set(Math.round(d.w*b.dataset.pc/100)))}}
function edAct(a){const st=E.st,t=st.texts.find(x=>x.id===E.sel);
 if(a==='rl')edDo(()=>{st.rot=(st.rot+3)%4;st.crop={x:0,y:0,w:1,h:1};st.ratio='free'});else if(a==='rr')edDo(()=>{st.rot=(st.rot+1)%4;st.crop={x:0,y:0,w:1,h:1};st.ratio='free'});
 else if(a==='fh')edDo(()=>{st.fh=st.fh?0:1});else if(a==='fv')edDo(()=>{st.fv=st.fv?0:1});else if(a==='rc')edDo(()=>{st.crop={x:0,y:0,w:1,h:1};st.ratio='free'});
 else if(a==='ra')edDo(()=>{st.adj={br:0,co:0,sa:0,ex:0,wa:0,sh:0}});else if(a==='at')edAddText();
 else if(t){if(a==='tb')edDo(()=>{t.b=t.b?0:1});else if(a==='ti')edDo(()=>{t.i=t.i?0:1});else if(a==='tl')edDo(()=>{t.al='left'});else if(a==='tc')edDo(()=>{t.al='center'});else if(a==='tr')edDo(()=>{t.al='right'});else if(a==='td')edDo(()=>{t.dir=t.dir==='rtl'?'ltr':'rtl';t.al=t.dir==='rtl'?'right':'left'});else if(a==='ts')edDo(()=>{t.shadow=t.shadow?0:1});else if(a==='tx')edDo(()=>{st.texts=st.texts.filter(x=>x!==t);E.sel=null})}}
// save / more
const EXT_MIME={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
async function edSave(mode,tgt){if(E.busy||!E.img)return;const oext=E.path.split('.').pop().toLowerCase();
 if(mode==='to'&&!tgt){if(window.__saveTo)window.__saveTo([E.path],{cb:t=>edSave('to',t)});return}
 if(mode==='over'&&!EXT_MIME[oext]){await askDlg({title:tt('eSaveC'),msg:'JPG, PNG, WebP only.',info:1});return}
 if(mode==='over'){const ok=await askDlg({title:tt('eSaveO').replace('…',''),msg:baseName(E.path)+'\n'+tt('eAskOver'),ok:tt('dReplace'),danger:1});if(!ok)return}
 let ext=mode==='to'?(tgt&&tgt.fmt?tgt.fmt:'png'):(E.fmt==='same'?(EXT_MIME[oext]?oext:'png'):E.fmt);if(mode==='over')ext=oext;if(ext==='jpeg')ext='jpg';if(!EXT_MIME[ext])ext='png';const mime=EXT_MIME[ext];
 E.busy=true;toast(tt('eSaving'));await new Promise(r=>setTimeout(r,30));
 try{try{await document.fonts.ready}catch(_e){}const c=edFinal();if(c.width>16000||c.height>16000||c.width*c.height>200e6)throw new Error('Image too large');
  let blob=await edBlobOf(c,mime);
  if(!blob||!blob.size){const c2=document.createElement('canvas');c2.width=Math.max(1,Math.round(c.width/2));c2.height=Math.max(1,Math.round(c.height/2));c2.getContext('2d').drawImage(c,0,0,c2.width,c2.height);blob=await edBlobOf(c2,mime)}
  if(!blob||!blob.size)throw new Error(tt('eNoData'));
  if(ext==='webp'&&blob.type!=='image/webp')throw new Error('WebP encoder not available');
  const b64=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1].replace(/\s+/g,''));fr.onerror=()=>rej(new Error('read failed'));fr.readAsDataURL(blob)});
  const id='e'+(++cvId),pr=cvAwait(id);
  edSend(id,mode,ext,E.path,b64,mode==='to'?(tgt.dir||''):'',mode==='to'?(tgt.name||''):'');
  const r=await pr;E.busy=false;
  if(r.st==='ok'){E.dirty=false;toast(tt('eSaved')+r.info);window.__bust=window.__bust||{};window.__bust[E.path]=Date.now()}else await askDlg({title:tt('eSaveC'),msg:r.info,info:1})}
 catch(e){E.busy=false;await askDlg({title:tt('eSaveC'),msg:(e.message||String(e))+' ['+BUILD+']',info:1})}}
function edSend(id,mode,ext,src,b64,dir,name){
 if(!b64||!b64.length)throw new Error(tt('eNoData'));
 const CH=350000,head=mode+'|.'+ext+'|'+src+'|'+dir+'|'+name;
 if(b64.length<=CH){post('ed:save:'+id+'|'+mode+'|.'+ext+'|'+src+'|'+b64+(mode==='to'?'|'+dir+'|'+name:''));return}
 post('ed:b:'+id+'|'+head);
 for(let i=0;i<b64.length;i+=CH)post('ed:c:'+id+'|'+b64.slice(i,i+CH));
 post('ed:e:'+id)}
function edBlobOf(c,mime){return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error(tt('eNoData'))),mime,.92))}
async function edCopy(){if(E.busy||!E.img)return;E.busy=true;toast(tt('eCopied'));
 try{const c=edFinal();const blob=await new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('encode failed')),'image/png'));
  const b64=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1].replace(/\s+/g,''));fr.onerror=()=>rej(new Error('read failed'));fr.readAsDataURL(blob)});
  if(!b64||!b64.length)throw new Error(tt('eNoData'));
  post('clip:b64:'+b64)}catch(e){await askDlg({title:tt('eSaveC'),msg:(e.message||String(e))+' ['+BUILD+']',info:1})}
 E.busy=false}
function edMore(x,y){const it=(a,k,c)=>'<button data-a="'+a+'"'+(c?' class="'+c+'"':'')+'>'+esc(tt(k))+'</button>';cm.innerHTML=it('so','eSaveO')+'<hr>'+it('rn','eRename')+it('cp','eCopyP')+it('ci','eCopyI')+it('wp','eWall')+it('ex','cExp')+'<hr>'+it('del','cDel','dng');cm.classList.add('show');const w=cm.offsetWidth;cm.style.left=Math.max(4,Math.min(x-w+40,innerWidth-w-4))+'px';cm.style.top=y+'px';cm.style.zIndex=400;
 cm.querySelectorAll('button').forEach(b=>b.onclick=async()=>{cm.classList.remove('show');const a=b.dataset.a;
  if(a==='so')edSave('over');else if(a==='rn'){const n=baseName(E.path),d=n.lastIndexOf('.');jAsk(tt('eRename'),d>0?n.slice(0,d):n,v=>post('file:rename:'+E.path+'|'+v))}
  else if(a==='cp')post('clip:text:'+E.path);else if(a==='ci')post('clip:img:'+E.path);else if(a==='ex')post('explorer:'+E.path);
  else if(a==='wp'){if(await askDlg({title:tt('eWall'),msg:tt('eWallAsk'),ok:tt('dSet')}))post('wall:'+E.path)}else if(a==='del')ctxDo('del',[E.path])})}
window.__wall=ok=>toast(ok?tt('eWallOk'):tt('eErrLoad'));window.__clip=()=>toast(tt('eCopied'));
window.__pasted=p=>{if(!p){toast(tt('eNoClip'));return}window.__edit(p,false)};
window.__renamed=function(old,np){const n=baseName(np),d=n.lastIndexOf('.'),e=d>=0?n.slice(d+1).toLowerCase():'';const fix=it=>{if(it.p===old){it.p=np;it.n=n;it.e=e}};LIB.all.forEach(fix);items.forEach(fix);const ok=favKey(old),nk=favKey(np);if(LIB.favs.has(ok)){LIB.favs.delete(ok);LIB.favs.add(nk);const m0=FAVM[ok]||{};delete FAVM[ok];FAVM[nk]={p:np,n:n,e:e,s:m0.s||0,m:m0.m||0};favSaveList()}if(E.path===old){E.path=np;const m=$('#enm');if(m)m.textContent=n}if(lOn)lRefresh(false);else{updateHeader();rebuildGrid()}toast(n)};
function edKey(e){const tg=e.target&&e.target.tagName,typing=/INPUT|TEXTAREA|SELECT/.test(tg||'');
 if(e.ctrlKey&&(e.code==='KeyZ')&&!typing){e.preventDefault();e.shiftKey?edRedo():edUndo()}else if(e.ctrlKey&&(e.code==='KeyY')&&!typing){e.preventDefault();edRedo()}
 else if(e.ctrlKey&&(e.code==='KeyS')){e.preventDefault();edSave('to')}else if((e.code==='Escape')&&!typing){edClose()}
 else if((e.code==='Delete'||e.code==='Backspace')&&!typing&&E.sel&&E.tab!=='crop'){edAct('tx')}}
if(DEMO&&q.get('edit')){setTimeout(()=>{window.__edit(q.get('media')?('file:///demo/g/'+('0'+(3+(q.get('edit')|0))).slice(-2)+'.jpg'):('file:///demo/s/d'+(q.get('edit')|0)+'.jpg'),q.get('etab')==='text');setTimeout(()=>{if(q.get('etab')&&q.get('etab')!=='text'){E.tab=q.get('etab');edRefresh(true)}if(q.get('efx')){E.st.filter=q.get('efx');edRefresh(true)}if(q.get('efont')){E.st.texts[0].font=q.get('efont');edRefresh(true)}if(q.get('etab')==='crop'){E.st.crop={x:.12,y:.1,w:.7,h:.75};edDrawCrop()}if(q.get('etab')==='text'){const t=E.st.texts[0];t.text=lang==='ar'?'رحلة الإسكندرية ٢٠٢٦':'Alexandria 2026';t.size=.09;t.y=.62;edRefresh(true)}},300)},50)}

// ---------- boot ----------
try{const o=q.get('o');if(o&&!DEMO)window.__fastopen(b64dec(o))}catch(e){}
applyLang();try{applyTheme()}catch(e){}try{gbarWire();if(FAST)setTimeout(()=>{try{gbarTheme()}catch(e){}},700);else gbarTheme()}catch(e){}$('#play').innerHTML=ICON_PLAY;$('#vplay').innerHTML=ICON_PLAY;
try{if(window.chrome&&chrome.webview)post('cfg:load')}catch(e){}
if(DEMO){const meta=[[1600,1067,[231,162,60]],[1067,1600,[60,140,220]],[1600,900,[120,190,110]],[1200,1200,[220,100,130]],[1600,1067,[160,130,230]],[1400,1000,[240,200,90]],[1000,1500,[90,200,200]],[1600,1067,[230,120,70]],[1500,1000,[150,200,240]],[1200,1600,[200,170,120]],[1600,1000,[100,160,100]],[1300,1300,[250,150,180]],[1600,1067,[70,90,200]],[1100,1500,[210,90,60]]];
 const names=lang==='ar'||q.has('arnames')?['رحلة الإسكندرية 01','غروب النيل','الأهرامات','عائلة','حفلة 2026','سيوة','دهب','الجونة','القاهرة القديمة','شاطئ مطروح','الأقصر','أسوان','رأس محمد','سانت كاترين']:['Alexandria 01','Nile sunset','Pyramids','Family','Party 2026','Siwa','Dahab','El Gouna','Old Cairo','Matrouh beach','Luxor','Aswan','Ras Mohamed','Saint Catherine'];
 const base=q.get('base')||'file:///demo/';items=meta.map((m,i)=>({n:names[i]+'.jpg',e:'jpg',s:1e6,u:base+'d'+i+'.jpg',asp:m[0]/m[1],col:m[2]}));dirName=lang==='ar'?'رحلاتي':'Trips';dirPath='C:\\Demo';
 if(q.get('n'))items=items.slice(0,+q.get('n'));applyFilter();cur=+(q.get('cur')||5);if(q.get('grid')){rebuildGrid()}rebuildGrid();updateHeader();layout();paint();if(q.get('grid'))setView('grid');if(q.get('viewer'))setTimeout(()=>{openViewer();if(q.get('z')){vv.z=+q.get('z');layoutViewer()}if(q.get('rot')){rotMap.set(L[cur],+q.get('rot'));layoutViewer()}},50);
 if(q.get('open')==='menu')$('#menu').classList.add('show');if(q.get('setw'))setTimeout(()=>setOpen(q.get('setw')),250);if(q.get('fpop')){setTimeout(()=>{const b=$('#etf')||$('#jf');if(b)b.click()},700);setTimeout(()=>{const it=document.querySelectorAll('#fpop .fi')[5];if(it)it.dispatchEvent(new MouseEvent('mouseenter'))},1100)};
if(q.get('edclose')){setTimeout(()=>{try{E.dirty=true;const b=$('#ex');if(b)b.click()}catch(e){document.title='ERR '+e.message}},900)};
if(q.get('jfpop')){setTimeout(()=>{try{const t=(jEd.items||[]).find(x=>x.t==='txt');if(t){jSelect(t.id);setTimeout(()=>{const b=$('#jf');if(b)b.click();setTimeout(()=>{const it=document.querySelectorAll('#fpop .fi')[3];if(it)it.dispatchEvent(new MouseEvent('mouseenter'))},350)},300)}}catch(e){document.title='ERR '+e.message}},800)};
if(q.get('favcur'))setTimeout(()=>{const p=curPath();if(p)favToggle(p)},500);if(q.get('favtog'))setTimeout(()=>{const p=curPath();if(p)favToggle(p)},700);if(q.get('z')&&!q.get('viewer')){cv.z=+q.get('z');layout()}
}else{post('ready:'+(localStorage.getItem('last')||''))}
if(DEMO&&q.get('media')){const base='file:///demo/g/';
 const nm=['Alexandria','Nile sunset','Siwa','Dahab','El Gouna','Cairo','Matrouh','Luxor','Aswan','Ras Mohamed','St Catherine','Pyramids','Family','Sunrise','Old town','Harbour','Garden','Desert','Sea','Lake'];
 const arr=[];
 for(let k=0;k<60;k++){const f=base+('0'+(k+1)).slice(-2)+'.jpg';const it=mkItem(f,1200000+((k*7919)%9000000),1790000000-k*86400);
  it.n=nm[k%20]+' '+('0'+(1+((k/20)|0))).slice(-2)+'.jpg';it.e='jpg';it.rs=[k%3];arr.push(it)}
 LIB.all=arr;LIB.hadCache=true;
 LIB.defs=[['pictures','C:\\Users\\User\\Pictures'],['desktop','C:\\Users\\User\\Desktop'],['downloads','C:\\Users\\User\\Downloads']];
 LIB.roots=[{id:'pictures',path:'C:\\Users\\User\\Pictures',def:1,name:tt('pictures')},{id:'desktop',path:'C:\\Users\\User\\Desktop',def:1,name:tt('desktop')},{id:'downloads',path:'C:\\Users\\User\\Downloads',def:1,name:tt('downloads')},{id:'trips',path:'D:\\Trips',def:0,name:'Trips'}];
 items=arr.map(x=>({n:x.n,e:x.e,s:x.s,p:x.p}));dirName='Trips';dirPath='D:\\Trips';
 lAssign();
 const favN=+(q.get('mfav')||0);for(let k=0;k<favN;k++){const it=arr[2+k*4]||arr[k];LIB.favs.add(favKey(it.p));FAVM[favKey(it.p)]={p:it.p,n:it.n,e:it.e,s:it.s,m:it.m}}
 const hidN=+(q.get('mhid')||0);for(let k=0;k<hidN;k++){const it=arr[arr.length-1-k*3];HID.add(favKey(it.p))}
 if(hidN){HL.salt='AAAA';HL.hash='x';HL.unlocked=true}
 applyFilter();cur=Math.min(+(q.get('cur')||3),Math.max(0,L.length-1));
 if(q.get('mgrp'))LIB.grp=q.get('mgrp');
 try{clearCards();gcSync()}catch(e){}
 if(!q.get('mnolib'))lShow();if(q.get('mgrid'))setView('grid');if(q.get('hook'))window.__h={LIB,HID,setView,openViewer,closeViewer,go,goTo,favToggle,hidDo,lShow,setTheme,lRefresh,layout,paint,showViewer,lPack};

 document.title='MEDIA|all='+LIB.all.length+'|fav='+LIB.favs.size+'|hid='+HID.size+'|grp='+LIB.grp+'|L='+L.length;
}


// demo journal
if(DEMO&&q.get('journal')){const D=i=>(q.get('base')||'file:///demo/')+'d'+i+'.jpg';const ar=lang==='ar';
 const txt=(o)=>Object.assign({id:uid(),t:'txt',r:0,z:9,font:'Cairo',size:40,color:'#3a2f25',b:0,i:0,al:'left',dir:'ltr'},o);
 const im=(i,x,y,w,h,r,z,f,rd)=>({id:uid(),t:'img',p:D(i),x,y,w,h,r,z,frame:f,round:rd});
 const p1={id:uid(),name:ar?'رحلة الإسكندرية':'Alexandria trip',bg:'#fbf7ee',items:[im(0,70,90,470,313,-4,1,1,0),im(2,500,330,430,242,3,2,1,0),im(4,120,470,330,220,5,3,1,1),im(1,880,70,230,345,6,4,1,0),
  txt({x:555,y:80,w:320,h:250,font:'Amiri',size:34,al:'right',dir:'rtl',text:'يوم جميل على الكورنيش\nالبحر هادي والجو لطيف، وكل الصور دي من أحلى يوم في الرحلة.',z:6,color:'#5a3d2b'}),
  txt({x:700,y:620,w:440,h:120,font:'Segoe UI',size:30,i:1,text:'Sunset on the corniche, July 2026',z:7,color:'#7a5a3a'})]};
 const mk=(n,c)=>({id:uid(),name:n,bg:c,items:[im(n.length%10,200,120,520,347,-2,1,1,0),im((n.length+3)%10,640,300,400,267,4,2,1,1)]});
 J={pages:[mk(ar?'سيوة':'Siwa','#f3efe6'),p1,mk(ar?'دهب':'Dahab','#eaf1f4'),mk(ar?'الأقصر':'Luxor','#f6ece4'),mk(ar?'العائلة':'Family','#f1f0f6')],cur:1};
 setTimeout(()=>{jEnter();if(q.get('jedit')){jOpen(1);if(q.get('jsel')==='t'){jSelect(p1.items[4].id)}else if(q.get('jsel')==='i'){jSelect(p1.items[0].id)}}},60)}

// ---------- save a copy to a folder the user picks ----------
const ST={open:false,paths:[],dir:'',name:'',fmt:'',busy:false};
const sto=document.createElement('div');sto.id='sto';document.body.appendChild(sto);
function stoExt(p){const e=(String(p).split('.').pop()||'').toLowerCase();return e==='jpeg'?'jpg':e==='tif'?'tiff':e}
function stoNoExt(p){return baseName(p).replace(/\.[^.]+$/,'')}
window.__saveTo=function(paths,opts){ST.cb=(opts&&opts.cb)||null;if(!paths||!paths.length)return;ST.open=true;ST.paths=paths.slice();ST.name=paths.length>1?'':stoNoExt(paths[0]);
 const se=stoExt(paths[0]);ST.fmt=CVF.some(f=>f[0]===se)?se:'jpg';
 if(!ST.dir)ST.dir=CV.where==='dir'&&CV.dir?CV.dir:(paths[0].replace(/[\\\/][^\\\/]*$/,'')||'');
 ST.busy=false;sto.classList.add('show');stoBuild()};
function stoBuild(){const many=ST.paths.length>1;let h='<div class="bx"><h3>'+esc(tt('stoT'))+'</h3><div class="cvn">'+esc(many?tt('cvN').replace('{n}',ST.paths.length):baseName(ST.paths[0]))+'</div>';
 h+='<div class="cvr"><label>'+esc(tt('stoTo'))+'</label><div class="fb"><span class="cvl" dir="ltr">'+esc(ST.dir||'—')+'</span><button class="jb" data-k="pick">'+esc(tt('stoPick'))+'</button></div></div>';
 h+='<div class="cvr"><label>'+esc(tt('stoName'))+'</label><input type="text" id="stnm" dir="ltr" value="'+esc(ST.name)+'"'+(many?' disabled':'')+'></div>';
 h+='<div class="cvr"><label>'+esc(tt('stoFmt'))+'</label><div class="fb">'+CVF.map(f=>'<button class="jb'+(ST.fmt===f[0]?' on':'')+'" data-f="'+f[0]+'">'+f[1]+'</button>').join('')+'</div></div>';
 h+='<div class="cvnote">'+esc(tt('stoNote'))+'</div><div class="rw"><button class="jb" data-k="cancel">'+esc(tt('cvCancel'))+'</button><button class="jb on" data-k="go">'+esc(tt('stoSave'))+'</button></div></div>';
 sto.innerHTML=h;
 sto.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{ST.fmt=b.dataset.f;stoBuild()});
 const nm=$('#stnm');if(nm)nm.oninput=e=>{ST.name=e.target.value};
 sto.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(k==='cancel'){sto.classList.remove('show');ST.open=false}else if(k==='pick')post('conv:pickdir');else if(k==='go')stoGo()});
 const g=sto.querySelector('[data-k="go"]');if(g)g.focus()}
async function stoOne(p){const id='s'+(++cvId);const nm=ST.paths.length>1?stoNoExt(p):(ST.name||stoNoExt(p));
 if(ST.fmt==='webp'){let b64;try{b64=await cvWebp(p)}catch(e){return{st:'err',info:e.message||String(e)}}
  const pr=cvAwait(id);const exact=ST.dir.replace(/[\\\/]+$/,'')+'\\'+nm+'.webp';cvSend(id,'dir',ST.dir,exact,p,b64);return pr}
 const pr=cvAwait(id);post('save:to:'+id+'|'+ST.fmt+'|'+ST.dir+'\n'+nm+'|'+p);return pr}
async function stoGo(){if(!ST.dir){toast(tt('stoNoDir'));return}if(ST.busy)return;
 if(ST.cb){const cb=ST.cb;ST.cb=null;ST.open=false;sto.classList.remove('show');cb({dir:ST.dir,name:ST.name||stoNoExt(ST.paths[0]),fmt:ST.fmt});return}
 ST.busy=true;const many=ST.paths.length>1;let ok=0,bad=0,last='',errs=[];
 for(let i=0;i<ST.paths.length;i++){if(many){const h3=sto.querySelector('h3');if(h3)h3.textContent=tt('stoProg').replace('{i}',i+1).replace('{n}',ST.paths.length)}
  const r=await stoOne(ST.paths[i]);if(r.st==='ok'){ok++;last=r.info}else{bad++;errs.push(baseName(ST.paths[i])+': '+(r.info||''))}}
 ST.busy=false;ST.open=false;sto.classList.remove('show');
 toast(ok?tt('stoDone')+last:(errs[0]||tt('broken')));if(bad&&ok===0&&errs.length)askDlg({title:tt('stoT'),msg:errs.slice(0,4).join('\n'),info:1})}
document.addEventListener('keydown',e=>{if(sto.classList.contains('show')&&e.key==='Escape'){sto.classList.remove('show');ST.open=false;e.stopPropagation()}},true);
if(q.has('demo')&&q.get('saveto')){setTimeout(()=>window.__saveTo(['C:\\Users\\User\\Pictures\\Trip\\IMG_1043.jpg']),60);if(q.get('stoDir'))ST.dir=q.get('stoDir')}
window.__shared=ok=>toast(ok===2?tt('sharedCopied'):(ok?tt('sharedOk'):tt('sharedAlt')));window.__clip=ok=>toast(ok===false?tt('eErrLoad'):tt('eCopied'));
window.__dbg=function(){try{return [typeof CVF,typeof baseName,typeof post,typeof toast,typeof cvWebp,typeof tt,typeof cvAwait,typeof cvId,typeof q].join(',')}catch(e){return 'X:'+e.message}};

// ---------- people: face detection and grouping ----------
Object.assign(T.en,{pplScan:'Find faces',pplScanning:'Scanning {i} of {n}…',pplNone:'No faces found yet. Press "Find faces" to scan your photos.',pplName:'Name this person',pplShow:'Show photos',pplCount:'{n} photos',pplUnknown:'Unknown',pplDone:'Scanned {n} photos, found {f} faces',pplStop:'Stop',pplClose:'Close',pplDel:'Forget this person',pplHint:'Names stay on this PC only. Faces are grouped by similarity, so a group may need one correction.',pplNoModel:'The face model is missing from the app folder.',pplErrs:'{n} photos could not be read.'});
Object.assign(T.ar,{pplScan:'دور على الوجوه',pplScanning:'جاري الفحص {i} من {n}…',pplNone:'لسه مفيش وجوه. اضغط "دور على الوجوه" عشان يفحص صورك.',pplName:'سمّي الشخص ده',pplShow:'اعرض الصور',pplCount:'{n} صورة',pplUnknown:'من غير اسم',pplDone:'اتفحصت {n} صورة، ولقى {f} وجه',pplStop:'إيقاف',pplClose:'إغلاق',pplDel:'امسح الشخص ده',pplHint:'الأسماء بتتخزن على الجهاز ده بس. التجميع بالتشابه، فممكن مجموعة تحتاج تصحيح مرة.',pplNoModel:'موديل الوجوه مش موجود في فولدر التطبيق.',pplErrs:'{n} صورة مقدرتش أقراها.'});
const FA={ready:false,loaded:false,data:{v:1,photos:{},people:[],assign:{}},on:false,scanning:false,stop:false,filter:null,api:null,pending:null};
function faSave(){try{post('faces:save:'+JSON.stringify(FA.data))}catch(e){}}
window.__facesData=function(j){let d=null;try{d=JSON.parse(j)}catch(e){}if(d&&d.photos)FA.data=d;FA.loaded=true;if(FA.on)faBuild()};
async function faLoad(){if(FA.loaded)return;post('faces:load');await new Promise(r=>{FA.pending=r;setTimeout(r,4000)});FA.loaded=true}
async function faApi(){if(FA.api)return FA.api;
 if(!window.faceapi){await new Promise((res,rej)=>{const s=document.createElement('script');s.src='faces/face-api.min.js';s.onload=res;s.onerror=()=>rej(new Error(tt('pplNoModel')));document.head.appendChild(s)})}
 const a=window.faceapi;await a.nets.tinyFaceDetector.loadFromUri('faces/models');await a.nets.faceLandmark68Net.loadFromUri('faces/models');await a.nets.faceRecognitionNet.loadFromUri('faces/models');FA.api=a;return a}
function faImg(p){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('img'));im.src=pUrl(p,640,false)})}
function faDetect(api,im){return api.detectAllFaces(im,new api.TinyFaceDetectorOptions({inputSize:416,scoreThreshold:0.45})).withFaceLandmarks().withFaceDescriptors()}
function faRound(v){return Math.round(v*1000)/1000}
async function faScan(){if(FA.scanning)return;const todo=LIB.all.filter(it=>!FA.data.photos[it.p]);
 if(!todo.length){toast(tt('pplDone').replace('{n}',0).replace('{f}',0));return}
 let api;try{api=await faApi()}catch(e){toast(e.message||tt('pplNoModel'));return}
 FA.scanning=true;FA.stop=false;let i=0,faces=0,errs=0;const n=todo.length;
 while(i<n){if(FA.stop)break;const it=todo[i++];FA.prog=tt('pplScanning').replace('{i}',i).replace('{n}',n);faHead();
  try{const im=await faImg(it.p);const r=await faDetect(api,im);const W=im.naturalWidth||1,H=im.naturalHeight||1;
   FA.data.photos[it.p]=r.map(x=>({d:x.descriptor.map(faRound),b:[faRound(x.detection.box.x/W),faRound(x.detection.box.y/H),faRound(x.detection.box.width/W),faRound(x.detection.box.height/H)]}));
   faces+=r.length}catch(e){errs++;FA.data.photos[it.p]=[]}
  if(i%25===0){faSave();faHead()}
  await new Promise(r=>setTimeout(r,0))}
 FA.scanning=false;faSave();faCluster();faBuild();toast(tt('pplDone').replace('{n}',i).replace('{f}',faces)+(errs?' '+tt('pplErrs').replace('{n}',errs):''))}
function faDist(a,b){let s=0;for(let i=0;i<a.length;i++){const d=a[i]-b[i];s+=d*d}return Math.sqrt(s)}
function faCentroid(list){const c=new Array(128).fill(0);for(const f of list)for(let i=0;i<128;i++)c[i]+=f[i];for(let i=0;i<128;i++)c[i]/=list.length;return c}
function faCluster(){const people=FA.data.people||[];const named=people.map(p=>({p,c:faCentroid(p.faces)}));
 const clusters=[];const assign={};
 for(const path in FA.data.photos){const fs=FA.data.photos[path];assign[path]=fs.map(()=>null);
  for(let k=0;k<fs.length;k++){const f=fs[k].d;let best=null,bd=1e9;
   for(const nm of named){const d=faDist(f,nm.c);if(d<bd){bd=d;best={id:nm.p.id}}}
   for(let ci=0;ci<clusters.length;ci++){const d=faDist(f,clusters[ci].c);if(d<bd){bd=d;best={ci}}}
   if(best&&bd<0.5){if(best.id)assign[path][k]=best.id;else{const c=clusters[best.ci];c.faces.push(f);c.c=faCentroid(c.faces);c.n++;assign[path][k]='g'+best.ci}}
   else{const ci=clusters.length;clusters.push({faces:[f],c:f.slice(),n:1});assign[path][k]='g'+ci}}}
 FA.data.assign=assign;FA.clusters=clusters.filter(c=>c.n>=2).map((c,i)=>({id:'g'+clusters.indexOf(c),n:c.n}))}
function faCover(gid){for(const path in FA.data.assign){const a=FA.data.assign[path];for(let k=0;k<a.length;k++){if(a[k]===gid){const b=FA.data.photos[path][k].b;return{path,b}}}}
 return null}
function faCount(gid){let n=0;for(const path in FA.data.assign){if((FA.data.assign[path]||[]).includes(gid))n++}return n}
function faFaceStyle(cv){if(!cv||!cv.b)return '';const b=cv.b;const cx=Math.min(100,Math.max(0,(b[0]+b[2]/2)*100)),cy=Math.min(100,Math.max(0,(b[1]+b[3]/2)*100));return 'background-image:url('+pUrl(cv.path,320,false)+');background-size:cover;background-position:'+cx.toFixed(1)+'% '+cy.toFixed(1)+'%'}
let pplEl=null;
function faHead(){if(!pplEl)return;const p=pplEl.querySelector('.ph');if(p)p.textContent=FA.scanning?FA.prog:''}
function faBuild(){if(!pplEl)return;
 if(!FA.loaded){pplEl.innerHTML='<div class="pbx"><h3>'+esc(tt('pplT'))+'</h3><div class="pst">…</div></div>';return}
 const people=FA.data.people||[],clusters=(FA.clusters||[]);
 const card=(id,name,cv,n,isNamed)=>'<div class="pcard" data-id="'+id+'" data-named="'+(isNamed?1:0)+'"><div class="pface" style="'+faFaceStyle(cv)+'"></div><div class="pname">'+esc(name||tt('pplUnknown'))+'</div><div class="pcount">'+esc(tt('pplCount').replace('{n}',n))+'</div></div>';
 let h='<div class="pbx"><div class="phd"><h3>'+esc(tt('pplT'))+'</h3><button class="jb" data-k="close">'+esc(tt('pplClose'))+'</button></div><div class="ph">'+esc(FA.scanning?FA.prog:'')+'</div>';
 h+='<div class="prow"><button class="jb on" data-k="scan">'+esc(tt('pplScan'))+'</button>'+(FA.scanning?'<button class="jb" data-k="stop">'+esc(tt('pplStop'))+'</button>':'')+'</div>';
 if(!people.length&&!clusters.length)h+='<div class="pst">'+esc(tt('pplNone'))+'</div>';
 else{h+='<div class="pgrid">';
  for(const p of people){const cv=p.cover||faCover(p.id);h+=card(p.id,p.name,cv,faCount(p.id),true)}
  for(const c of clusters){if(people.some(p=>p.id===c.id))continue;h+=card(c.id,'',faCover(c.id),faCount(c.id),false)}
  h+='</div>';}
 h+='<div class="pnote">'+esc(tt('pplHint'))+'</div></div>';
 pplEl.innerHTML=h;
 pplEl.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;
  if(k==='close')faClose();else if(k==='scan')faScan();else if(k==='stop')FA.stop=true});
 pplEl.querySelectorAll('.pcard').forEach(el=>{
  el.onclick=()=>{const id=el.dataset.id,named=el.dataset.named==='1';
   if(named)faFilter(id);else faNameGroup(id)};
  el.oncontextmenu=e=>{e.preventDefault();const id=el.dataset.id;const p=(FA.data.people||[]).find(x=>x.id===id);
   if(p)jAsk(tt('pplName'),p.name,v=>{if(v){p.name=v;faSave();faBuild()}});
   else faNameGroup(id)}})}
function faNameGroup(gid){const cv=faCover(gid);jAsk(tt('pplName'),'',name=>{if(!name)return;
 const faces=[];for(const path in FA.data.assign){const a=FA.data.assign[path];for(let k=0;k<a.length;k++){if(a[k]===gid)faces.push(FA.data.photos[path][k].d)}}
 if(!faces.length)return;const id='p'+Date.now().toString(36);
 FA.data.people.push({id,name,faces,cover:cv});faSave();faCluster();faBuild()})}
function faFilter(id){FA.filter=id;faClose();if(!lOn)lShow();else{lRefresh(true)}}
function faOpen(){if(!pplEl){pplEl=document.createElement('div');pplEl.id='ppl';document.body.appendChild(pplEl)}
 FA.on=true;pplEl.classList.add('show');faLoad().then(()=>{faBuild();if(!FA.loaded)faBuild()})}
function faClose(){if(pplEl)pplEl.classList.remove('show');FA.on=false}
window.__people=faOpen;window.__FA=FA;

if(q.get('ftest')){setTimeout(()=>{try{
 const src=document.createElement('canvas');src.width=240;src.height=160;const sx=src.getContext('2d');
 const g=sx.createLinearGradient(0,0,240,160);g.addColorStop(0,'#c04020');g.addColorStop(.5,'#2060a0');g.addColorStop(1,'#e0d060');sx.fillStyle=g;sx.fillRect(0,0,240,160);
 sx.fillStyle='#f0f0f0';sx.fillRect(20,20,60,40);sx.fillStyle='#101010';sx.fillRect(140,90,70,50);
 let out='CANFILTER='+CANFILTER+'\n';
 for(const n in FILT){const f=FILT[n];if(!f)continue;
  const a=mkc(240,160),ax=a.getContext('2d');ax.filter=f;ax.drawImage(src,0,0);ax.filter='none';
  const b=pxFilter(src,f);
  const A=ax.getImageData(0,0,240,160).data,B=b.getContext('2d').getImageData(0,0,240,160).data;
  let s2=0,mx=0;for(let i=0;i<A.length;i+=4)for(let c=0;c<3;c++){const d=Math.abs(A[i+c]-B[i+c]);s2+=d;if(d>mx)mx=d}
  out+=n+' mean='+(s2/(A.length/4*3)).toFixed(2)+' max='+mx+'\n';}
 document.body.insertAdjacentHTML('beforeend','<pre id="ft">'+out+'</pre>');document.title='FTEST_DONE';
}catch(e){document.title='ERR '+e.message}},300)}
if(q.get('expt')){setTimeout(async()=>{try{
 const big=document.createElement('canvas');big.width=+(q.get('exptw')||6000);big.height=Math.round(big.width*2/3);
 const bx=big.getContext('2d');const g2=bx.createLinearGradient(0,0,big.width,big.height);g2.addColorStop(0,'#c04020');g2.addColorStop(1,'#2060a0');bx.fillStyle=g2;bx.fillRect(0,0,big.width,big.height);
 E.img=big;if(!E.st)E.st=newSt();E.st.filter=q.get('efx')||'sepia';E.st.adj={br:0,co:0,sa:0,ex:0,wa:0,sh:0};
 const t0=Date.now();const c=edFinal();const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));
 document.body.insertAdjacentHTML('beforeend','<pre id="xt">canvas='+c.width+'x'+c.height+' blob='+(b?b.size:0)+' filter='+E.st.filter+' CANFILTER='+CANFILTER+' ms='+(Date.now()-t0)+'</pre>');
}catch(e){document.body.insertAdjacentHTML('beforeend','<pre id="xt">ERR '+e.message+'</pre>')}},1500)}
if(q.get('favfol'))setTimeout(()=>{
 const s0=LIB.favs.size;
 window.__folder({gen:1,dir:'file:///demo',name:'Inbox',sel:0,items:items.slice(0,4).map(x=>({n:x.n,e:x.e,s:x.s}))});
 setTimeout(()=>{const p=curPath();if(p)favToggle(p);
   // the same photo written with forward slashes and a different case must count as one favorite
   window.__favVar=p.replace(/\\/g,'/').toUpperCase();},400);
 setTimeout(()=>{lShow();setTimeout(()=>{LIB.grp='fav';lSide();lSelBar();lRefresh(true);
   document.body.insertAdjacentHTML('beforeend','<pre id="fv">start='+s0+' favcount='+(LIB.cnt.fav)+' viewlen='+LIB.view.length+' variantCounts='+(window.__favVar?favIs(window.__favVar):'-')+' first='+(LIB.view[0]?LIB.view[0].p:'-')+'</pre>')},200)},900)},200);
if(q.get('cfgtest')){setTimeout(()=>{try{
 let out='';
 window.chrome={webview:{postMessage:m=>{window.__lastPost=m}}};
 const p='C:\\Users\\User\\Pictures\\Trip\\IMG_1.jpg';
 favToggle(p);
 setTimeout(()=>{
  out+='posted='+String(window.__lastPost||'').slice(0,140)+'\n';
  out+='favsNow='+LIB.favs.size+'\n';
  const file=JSON.stringify({favs:JSON.stringify(['D:\\Other\\b.jpg']),lang:'ar',speed:'5000'});
  window.__cfg(file);
  out+='afterLoad favs='+LIB.favs.size+' lang='+lang+' speed='+speed+' first='+((Object.values(FAVM)[0]||{}).p)+'\n';
  window.__cfg('');
  out+='emptyCfg kept='+LIB.favs.size;
  document.body.insertAdjacentHTML('beforeend','<pre id="ct">'+out+'</pre>');
 },400);
}catch(e){document.body.insertAdjacentHTML('beforeend','<pre id="ct">ERR '+e.message+'</pre>')}},600)}
if(q.get('restart'))setTimeout(()=>{
 const p=curPath();
 const file=JSON.stringify({favs:JSON.stringify([p]),favlock:JSON.stringify({s:'AAAA',h:'demo'}),lang:'en'});
 window.__cfg(file);
 setTimeout(()=>{const b=$('#afav');
  document.body.insertAdjacentHTML('beforeend','<pre id="rt">p='+p+' favIs='+favIs(p)+' locked='+favLocked()+' heartOn='+(b?b.classList.contains('on'):'?')+' filled='+(b?/fill="currentColor"/.test(b.innerHTML):'?')+'</pre>')},400);
},900);
if(q.get('gtheme'))setTimeout(()=>{try{setTheme('glass')}catch(e){document.title='ERR '+e.message}},150);
if(q.has('demo')){
 if(q.get('rail'))setTimeout(()=>{const b=$('#lsidet');if(b)b.click()},90);
 if(q.get('pplfake')){FA.loaded=true;FA.data={v:1,photos:{},people:[],assign:{}};
  const box=[0.34,0.18,0.26,0.3];const d=()=>Array.from({length:128},(_,i)=>Math.sin(i));
  const paths=[0,1,2,4,5,7,9,11,13].map(k=>items[k].p||('C:\\Users\\User\\Pictures\\Trip\\IMG_'+(1040+k)+'.jpg'));
  paths.forEach((p,k)=>{FA.data.photos[p]=[{d:d(),b:box}];FA.data.assign[p]=[k<4?'p1':k<7?'p2':'g2']});
  FA.data.people=[{id:'p1',name:lang==='ar'?'أحمد':'Ahmed',faces:[],cover:{path:paths[0],b:box}},{id:'p2',name:lang==='ar'?'سارة':'Sara',faces:[],cover:{path:paths[5],b:box}}];
  FA.clusters=[{id:'g2',n:2}];if(lOn){lRefresh(true)}}
 if(q.get('ppl'))setTimeout(()=>faOpen(),120);
}
// ---------- favorites lock (local password, not file encryption) ----------
Object.assign(T.en,{favLock:'Locked',favAsk:'Favorites password',favAskMsg:'Enter the password to open Favorites.',favSet:'Set password…',favChange:'Change password…',favRemove:'Remove password',favLockNow:'Lock now',favNew:'New password',favNew2:'Repeat the password',favWrong:'Wrong password.',favShort:'Use at least 4 characters.',favMismatch:'The two passwords are not the same.',favSetOk:'Password set. Favorites is locked now.',favRemoved:'Password removed.',favRemovedQ:'Remove the Favorites password? Favorites will open without a password.',favHints:'The password is stored only on this PC, as a salted hash. It locks the Favorites section inside the app; it does not encrypt the image files on disk.'});
Object.assign(T.ar,{favLock:'مقفول',favAsk:'كلمة سر المفضلة',favAskMsg:'اكتب كلمة السر عشان تفتح المفضلة.',favSet:'حط كلمة سر…',favChange:'تغيير كلمة السر…',favRemove:'مسح كلمة السر',favLockNow:'اقفل دلوقتي',favNew:'كلمة السر الجديدة',favNew2:'أعد كلمة السر',favWrong:'كلمة السر غلط.',favShort:'استخدم 4 حروف على الأقل.',favMismatch:'الكلمتين مش زي بعض.',favSetOk:'اتحطت كلمة السر. المفضلة اتقفلت.',favRemoved:'اتمسحت كلمة السر.',favRemovedQ:'تمسح كلمة سر المفضلة؟ المفضلة هتفتح من غير كلمة سر.',favHints:'كلمة السر بتتخزن على الجهاز ده بس، مشفّرة كـ hash. هي بتقفل قسم المفضلة جوه التطبيق؛ مش بتشفّر ملفات الصور على الهارد.'});
const FL={salt:'',hash:'',on:false,unlocked:false};
try{const o=JSON.parse(localStorage.getItem('favlock')||'{}');if(o&&o.s&&o.h){FL.salt=o.s;FL.hash=o.h}}catch(e){}
function favLocked(){try{return !!FL.hash&&!FL.unlocked}catch(e){return false}}
function favRelock(quiet){if(!FL.hash||!FL.unlocked)return;FL.unlocked=false;if(LIB.grp==='fav')LIB.grp='all';if(lOn){lSide();lSelBar();lRefresh(true)}if(!quiet)toast(tt('favLock'))}
const flB64=b=>{let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s)};
const flUnb64=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u};
async function favDerive(pw,salt){if(!(window.crypto&&crypto.subtle))return 'plain:'+pw+'|'+salt;
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:flUnb64(salt),iterations:120000,hash:'SHA-256'},k,256);return flB64(bits)}
function favSaveLock(){try{if(FL.hash)localStorage.setItem('favlock',JSON.stringify({s:FL.salt,h:FL.hash}));else localStorage.removeItem('favlock')}catch(e){}}
function pwAsk(title,msg,cb){let m=$('#jpick');if(!m){m=document.createElement('div');m.id='jpick';document.body.appendChild(m)}
 m.innerHTML='<div class="bx" style="width:min(420px,92vw)"><h3></h3><div class="jtb" style="border:0;background:none;padding:0"><input type="password" style="flex:1;height:38px" autocomplete="off"></div><div class="rw"><button class="jb" data-k="c"></button><button class="jb on" data-k="o"></button></div></div>';
 m.classList.add('show');m.querySelector('h3').textContent=title;const inp=m.querySelector('input');inp.value='';setTimeout(()=>inp.focus(),30);
 if(msg){const p=document.createElement('div');p.className='jtb';p.style.cssText='border:0;background:none;padding:0 0 6px;font-size:13px;opacity:.75';p.textContent=msg;m.querySelector('.bx').insertBefore(p,m.querySelector('.jtb'))}
 const done=ok=>{m.classList.remove('show');if(ok)cb(inp.value)};m.querySelector('[data-k=c]').textContent=tt('dCancel');m.querySelector('[data-k=o]').textContent=tt('dOk');
 m.querySelector('[data-k=c]').onclick=()=>done(0);m.querySelector('[data-k=o]').onclick=()=>done(1);inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();done(1)}else if(e.key==='Escape'){e.preventDefault();done(0)}else if(e.key.indexOf('Arrow')===0){navMove(e,m,()=>done(0),bs=>bs[0])}else e.stopPropagation()}}
function favPrompt(){if(!favLocked())return;pwAsk(tt('favAsk'),tt('favAskMsg'),async v=>{if(!v)return;const h=await favDerive(v,FL.salt);
 if(h===FL.hash){FL.unlocked=true;if(lOn){LIB.grp='fav';lSide();lSelBar();lRefresh(true);$('#lgrid').scrollTop=0}}
 else toast(tt('favWrong'))})}
function favSetPw(change){const step1=v=>{if(!v||v.length<4){toast(tt('favShort'));return}
 pwAsk(tt('favNew2'),'',async v2=>{if(v2!==v){toast(tt('favMismatch'));return}
  const salt=flB64(crypto.getRandomValues(new Uint8Array(16)));FL.salt=salt;FL.hash=await favDerive(v,salt);FL.unlocked=true;favSaveLock();lSide();lRefresh(false);toast(tt('favSetOk'))})};
 if(change&&FL.hash){pwAsk(tt('favAsk'),tt('favAskMsg'),async v=>{if(!v)return;const h=await favDerive(v,FL.salt);if(h!==FL.hash){toast(tt('favWrong'));return}step1(v)})}
 else pwAsk(tt('favNew'),tt('favHints'),step1)}
if(q.has('demo')&&q.get('favrelock')){FL.salt='AAAAAAAAAAAAAAAAAAAAAA==';FL.hash='demo';FL.unlocked=true;if(lOn)setTimeout(()=>{LIB.grp='fav';lSide();lSelBar();lRefresh(true);setTimeout(()=>{LIB.grp='recent';favRelock()},500)},80)}
if(q.has('demo')&&q.get('favlock')){FL.salt='AAAAAAAAAAAAAAAAAAAAAA==';FL.hash='demo';FL.unlocked=false;if(lOn)setTimeout(()=>lRefresh(true),40);if(q.get('favask'))setTimeout(()=>favPrompt(),200)}
function favMenu(x,y){const it=(a,k)=>'<button data-a="'+a+'">'+esc(tt(k))+'</button>';
 cm.innerHTML=(FL.hash?it('chg','favChange')+it('lock','favLockNow')+it('rem','favRemove'):it('set','favSet'))+'<hr><div class="cmn">'+esc(tt('favHints'))+'</div>';
 cm.classList.add('show');const w=cm.offsetWidth,hh=cm.offsetHeight;cm.style.left=Math.max(4,Math.min(x,innerWidth-w-4))+'px';cm.style.top=Math.max(4,Math.min(y,innerHeight-hh-4))+'px';
 cm.querySelectorAll('button').forEach(b=>b.onclick=()=>{cm.classList.remove('show');const a=b.dataset.a;
  if(a==='set')favSetPw(false);else if(a==='chg')favSetPw(true);
  else if(a==='lock'){FL.unlocked=false;if(LIB.grp==='fav')LIB.grp='all';lSide();lRefresh(true);toast(tt('favLock'))}
  else if(a==='rem'){askDlg({title:tt('favRemove'),msg:tt('favRemovedQ'),ok:tt('favRemove'),danger:1}).then(ok=>{if(!ok)return;FL.hash='';FL.salt='';FL.unlocked=true;favSaveLock();lSide();lRefresh(false);toast(tt('favRemoved'))})}})}
// ---------- settings window ----------
Object.assign(T.en,{setThemeT:'Theme',setThemeDark:'Dark',setThemeGlass:'Glass',setThemeH:'Glass is the frosted, see-through look. Dark is the original. The background behind the glass is a blurred copy of the current photo, drawn inside the app; the window itself stays solid, so nothing from your desktop shows through. The Windows title bar is tinted to match the glass colour; it is a solid tint, not real transparency.',set:'Settings',setGen:'General',setLib:'Library',setFav:'Favorites',setAbt:'About',setLangT:'Language',setSpeedT:'Slideshow speed',setOFT:'Open from Explorer',setOn:'On',setOFH:'When you open a photo from Explorer (double click or Open with), it opens full screen. Left and right arrows move through the other photos in the same folder. Esc returns to the app. Off opens it in the carousel.',setPST:'Photo display',setPSCar:'Carousel',setPSCards:'Glass cards',setPSH:'How photos are shown outside the library. Carousel is the angled cover-flow view. Glass cards shows one large frosted card with the photo, its name, folder, position and date, with the neighbours as side cards.',setSpeedH:'How long each photo stays on screen during a slideshow.',setLibH:'The folders and drives the Library scans. Scanning only reads file names on this PC; nothing is uploaded anywhere.',setFavH:'The password locks the Favorites section inside the app. It is stored on this PC as a salted hash. It does not encrypt the image files.',setAbtH:'Free and local. No account, no cloud, no ads.',setFontsT:'Bundled fonts',setFontsH:'These fonts ship inside the app under the SIL Open Font License 1.1:',setLic:'Open the license file',setPwOn:'A password is set.',setPwOff:'No password is set.',setAddF:'+ Add folder…',setResc:'Rescan now',setDriveH:'Drives',setFoldH:'Folders',setVer:'Version',setIncl:'Included',setOff:'Off',setNone:'Nothing here yet.'});
Object.assign(T.ar,{setThemeT:'الشكل',setThemeDark:'غامق',setThemeGlass:'زجاج',setThemeH:'الزجاج هو الشكل الشفاف الضبابي، والغامق هو الأصلي. الخلفية ورا الزجاج صورة الصورة الحالية مضببة ومترسومة جوه البرنامج؛ إطار البرنامج نفسه مش شفاف، فمفيش حاجة من سطح المكتب هتبان من وراه. شريط العنوان بتاع ويندوز بياخد لون قريب من لون الزجاج، بس ده لون مصمت مش شفافية حقيقية.',set:'الإعدادات',setGen:'عام',setLib:'المكتبة',setFav:'المفضلة',setAbt:'حول',setLangT:'اللغة',setSpeedT:'سرعة عرض الشرائح',setOFT:'الفتح من الإكسبلورر',setOn:'مفعّل',setOFH:'لما تفتح صورة من الإكسبلورر (دبل كليك أو Open with) بتتفتح ملء الشاشة. الأسهم يمين وشمال بتنقلك بين باقي صور الفولدر، وEsc يرجعك للبرنامج. لو مقفول بتتفتح في الكاروسيل.',setPST:'شكل عرض الصور',setPSCar:'كاروسيل',setPSCards:'كروت زجاج',setPSH:'شكل عرض الصور بره المكتبة. الكاروسيل هو العرض المائل الحالي. كروت زجاج بيعرض كارت زجاج كبير فيه الصورة واسمها والفولدر ورقمها والتاريخ، والصور اللي جنبها ككروت على الجانبين.',setSpeedH:'مدة بقاء كل صورة على الشاشة في عرض الشرائح.',setLibH:'الفولدرات والهاردات اللي المكتبة بتفحصها. الفحص بيقرأ أسماء الملفات على الجهاز بس، ومفيش أي حاجة بتترفع على النت.',setFavH:'كلمة السر بتقفل قسم المفضلة جوه التطبيق. بتتخزن على الجهاز كـ hash، ومش بتشفّر ملفات الصور.',setAbtH:'مجاني وشغال على جهازك. من غير حساب ولا كلاود ولا إعلانات.',setFontsT:'الخطوط المضمنة',setFontsH:'الخطوط دي جوه البرنامج بترخيص SIL Open Font License 1.1:',setLic:'افتح ملف الترخيص',setPwOn:'فيه كلمة سر متحطة.',setPwOff:'مفيش كلمة سر.',setAddF:'+ إضافة فولدر…',setResc:'إعادة فحص دلوقتي',setDriveH:'الهاردات',setFoldH:'الفولدرات',setVer:'الإصدار',setIncl:'مفعّل',setOff:'مقفول',setNone:'مفيش حاجة هنا لسه.'});
const SWCSS=`
#setw{position:fixed;inset:0;z-index:70;display:none;background:rgba(6,7,10,.6);backdrop-filter:blur(6px);align-items:center;justify-content:center;padding:24px}
#setw.show{display:flex}
#setw .swb{width:min(900px,96vw);height:auto;max-height:92vh;background:#15161b;border:1px solid rgba(255,255,255,.12);border-radius:18px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.65)}
#setw .swh{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.08)}
#setw .swh b{font-size:15px;font-weight:600}
#setw .swm{flex:1;display:flex;min-height:0}
#setw nav{width:206px;padding:10px;border-inline-end:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:4px}
#setw nav button{display:flex;align-items:center;gap:9px;width:100%;padding:10px 12px;border-radius:10px;background:none;border:0;color:#e9e9ee;font:inherit;font-size:13.5px;cursor:pointer;text-align:start}
#setw nav button:hover{background:rgba(255,255,255,.07)}
#setw nav button.on{background:rgba(90,140,255,.2);color:#d3ddff}
#setw #swp{flex:1;padding:18px 22px;overflow:auto}
#setw h3{font-size:16px;margin:0 0 6px;font-weight:600}
#setw p.h{font-size:12.5px;opacity:.6;margin:0 0 16px;line-height:1.65}
#setw .fld{margin:0 0 20px}
#setw .fld>label{display:block;font-size:13px;margin:0 0 8px;opacity:.85}
#setw .seg{display:inline-flex;background:rgba(255,255,255,.07);border-radius:10px;padding:3px;gap:3px}
#setw .seg button{border:0;background:none;color:#e9e9ee;font:inherit;font-size:13px;padding:7px 18px;border-radius:8px;cursor:pointer}
#setw .seg button.on{background:#3d5afe;color:#fff}
#setw select{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:#e9e9ee;border-radius:10px;padding:9px 12px;font:inherit;font-size:13px}
#setw select option{color:#000}
#setw .lst{display:flex;flex-direction:column;gap:6px;margin:0 0 12px}
#setw .li{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,.05);font-size:13px}
#setw .li span.n{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#setw .li .x{border:0;background:none;color:#ff8a8a;cursor:pointer;font-size:16px;padding:0 4px;line-height:1}
#setw .tg{border:1px solid rgba(255,255,255,.16);background:none;color:#9aa0ad;font:inherit;font-size:12px;padding:5px 12px;border-radius:8px;cursor:pointer;min-width:78px}
#setw .tg.on{border-color:rgba(90,140,255,.5);background:rgba(90,140,255,.18);color:#cfd9ff}
#setw .btns{display:flex;gap:8px;flex-wrap:wrap}
#setw .btns button{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#e9e9ee;font:inherit;font-size:13px;padding:9px 15px;border-radius:10px;cursor:pointer}
#setw .btns button:hover{background:rgba(255,255,255,.12)}
#setw .btns button.dng{color:#ff9b9b;border-color:rgba(255,120,120,.35)}
#setw .fname{font-size:15px;opacity:.9;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.06);display:flex;justify-content:space-between;gap:14px}
#setw .fname i{font-family:system-ui,sans-serif;font-size:11.5px;opacity:.45;font-style:normal}
#setw .stat{font-size:12.5px;opacity:.55;margin-top:12px}
`;
let SETS='gen';
const SET_FONTS=[['Cairo','القاهرة'],['Amiri','أميري'],['Tajawal','تجوال'],['Noto Naskh Arabic','نسخ'],['Noto Kufi Arabic','كوفي'],['Reem Kufi','ريم كوفي'],['Lateef','لطيف'],['Markazi Text','مركزي'],['El Messiri','المسيري'],['Lemonada','ليمونادا'],['Harmattan','هرمتان'],['Scheherazade New','شهرزاد']];
function swAppDir(){try{let p=decodeURIComponent(location.pathname).replace(/^\/+/,'').replace(/\//g,'\\');return p.replace(/\\[^\\]*$/,'')}catch(e){return ''}}
function swMake(){let w=$('#setw');if(w)return w;
 const st=document.createElement('style');st.id='swcss';st.textContent=SWCSS;document.head.appendChild(st);
 w=document.createElement('div');w.id='setw';
 w.innerHTML='<div class="swb"><div class="swh"><b id="swt"></b><span style="flex:1"></span><button class="rb" id="swx"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="swm"><nav id="swnav"></nav><div id="swp"></div></div></div>';
 document.body.appendChild(w);
 w.addEventListener('mousedown',e=>{if(e.target===w)w.classList.remove('show')});
 w.querySelector('#swx').onclick=()=>w.classList.remove('show');
 w.querySelector('#swnav').onclick=e=>{const b=e.target.closest('button');if(!b)return;SETS=b.dataset.s;setPaint()};
 return w}
function setOpen(sec){const w=swMake();if(sec)SETS=sec;w.classList.add('show');setPaint()}
function setPaint(){const w=$('#setw');if(!w||!w.classList.contains('show'))return;
 w.querySelector('#swt').textContent=tt('set');
 w.querySelector('#swnav').innerHTML=[['gen','setGen'],['lib','setLib'],['fav','setFav'],['abt','setAbt']].map(a=>'<button data-s="'+a[0]+'"'+(SETS===a[0]?' class="on"':'')+'><span>'+esc(tt(a[1]))+'</span></button>').join('');
 const p=w.querySelector('#swp');
 if(SETS==='gen'){
  p.innerHTML='<h3>'+esc(tt('setGen'))+'</h3>'
  +'<div class="fld"><label>'+esc(tt('setLangT'))+'</label><div class="seg"><button data-l="en"'+(lang==='en'?' class="on"':'')+'>English</button><button data-l="ar"'+(lang==='ar'?' class="on"':'')+'>العربية</button></div></div>'
  +'<div class="fld"><label>'+esc(tt('setThemeT'))+'</label><div class="seg"><button data-t="dark"'+(THEME==='dark'?' class="on"':'')+'>'+esc(tt('setThemeDark'))+'</button><button data-t="glass"'+(THEME==='glass'?' class="on"':'')+'>'+esc(tt('setThemeGlass'))+'</button></div><p class="h" style="margin:8px 0 0">'+esc(tt('setThemeH'))+'</p></div>'
  +'<div class="fld"><label>'+esc(tt('setPST'))+'</label><div class="seg"><button data-ps="carousel"'+(PSTYLE==='carousel'?' class="on"':'')+'>'+esc(tt('setPSCar'))+'</button><button data-ps="cards"'+(PSTYLE==='cards'?' class="on"':'')+'>'+esc(tt('setPSCards'))+'</button></div><p class="h" style="margin:8px 0 0">'+esc(tt('setPSH'))+'</p></div>'
  +'<div class="fld"><label>'+esc(tt('setHidT'))+'</label><div class="seg">'+(HL.hash?'<button data-hp="chg">'+esc(tt('hidChange'))+'</button><button data-hp="lock">'+esc(tt('hidLockNow'))+'</button><button data-hp="rem">'+esc(tt('hidRemove'))+'</button>':'<button data-hp="set">'+esc(tt('hidSet'))+'</button>')+'</div><p class="h" style="margin:8px 0 0">'+esc(tt('setHidH'))+'</p></div>'
  +'<div class="fld"><label>'+esc(tt('setOFT'))+'</label><div class="seg"><button data-of="1"'+(localStorage.getItem('openfs')!=='0'?' class="on"':'')+'>'+esc(tt('setOn'))+'</button><button data-of="0"'+(localStorage.getItem('openfs')==='0'?' class="on"':'')+'>'+esc(tt('setOff'))+'</button></div><p class="h" style="margin:8px 0 0">'+esc(tt('setOFH'))+'</p></div>'
  +'<div class="fld"><label>'+esc(tt('setSpeedT'))+'</label><select id="sspd">'+[2,3,5,8].map(s=>'<option value="'+(s*1000)+'"'+(s*1000===speed?' selected':'')+'>'+s+' '+tt('sec')+'</option>').join('')+'</select><p class="h" style="margin:8px 0 0">'+esc(tt('setSpeedH'))+'</p></div>';
  p.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{lang=b.dataset.l;try{localStorage.setItem('lang',lang)}catch(e){}applyLang();layout();setPaint()});
  p.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>setTheme(b.dataset.t));
  p.querySelectorAll('[data-hp]').forEach(b=>b.onclick=()=>hidAct(b.dataset.hp));
  p.querySelectorAll('[data-of]').forEach(b=>b.onclick=()=>{try{localStorage.setItem('openfs',b.dataset.of)}catch(e){}p.querySelectorAll('[data-of]').forEach(x=>x.classList.toggle('on',x.dataset.of===b.dataset.of))});
  p.querySelectorAll('[data-ps]').forEach(b=>b.onclick=()=>{setPStyle(b.dataset.ps);p.querySelectorAll('[data-ps]').forEach(x=>x.classList.toggle('on',x.dataset.ps===PSTYLE))});
  const sp=p.querySelector('#sspd');if(sp)sp.onchange=e=>{speed=+e.target.value;try{localStorage.setItem('speed',speed)}catch(er){}if(playing){stopShow();startShow()}};
 }else if(SETS==='lib'){
  try{if(typeof lRoots==='function'&&!LIB.roots.length)lRoots()}catch(e){}
  const drv=(LIB.drv||[]),roots=(LIB.roots||[]).filter(r=>!r.drive);
  const drow=drv.map((d,i)=>'<div class="li"><span class="n">'+esc(d.name||d.path)+'</span><button class="tg'+(drvOn(d)?' on':'')+'" data-d="'+i+'">'+esc(drvOn(d)?tt('setIncl'):tt('setOff'))+'</button></div>').join('');
  const rrow=roots.map((r,i)=>'<div class="li"><span class="n">'+esc(r.name||r.path)+'</span>'+(r.def===0?'<button class="x" data-r="'+i+'">×</button>':'')+'</div>').join('');
  p.innerHTML='<h3>'+esc(tt('setLib'))+'</h3><p class="h">'+esc(tt('setLibH'))+'</p>'
  +'<div class="fld"><label>'+esc(tt('setDriveH'))+'</label><div class="lst">'+(drow||'<div class="li"><span class="n">'+esc(tt('setNone'))+'</span></div>')+'</div></div>'
  +'<div class="fld"><label>'+esc(tt('setFoldH'))+'</label><div class="lst">'+(rrow||'<div class="li"><span class="n">'+esc(tt('setNone'))+'</span></div>')+'</div>'
  +'<div class="btns"><button id="sadd">'+esc(tt('setAddF'))+'</button><button id="sresc">'+esc(tt('setResc'))+'</button></div><div class="stat">'+esc(LIB.status||'')+'</div></div>';
  p.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const d=drv[+b.dataset.d];if(!d)return;const on=!drvOn(d);drvSet(d,on);lRoots();LIB.hadCache=LIB.all.length>0;lScan();if(lOn)lSide();setPaint()});
  p.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const k=+b.dataset.r;lRemoveRoot(k);setPaint()});
  const ad=p.querySelector('#sadd');if(ad)ad.onclick=()=>{post('lib:add');setTimeout(()=>{if($('#setw')&&$('#setw').classList.contains('show'))setPaint()},900)};
  const rs=p.querySelector('#sresc');if(rs)rs.onclick=()=>{lScan();setPaint()};
 }else if(SETS==='fav'){
  const on=!!FL.hash;
  p.innerHTML='<h3>'+esc(tt('setFav'))+'</h3><p class="h">'+esc(tt('setFavH'))+'</p>'
  +'<div class="fld"><div class="li"><span class="n">'+esc(on?tt('setPwOn'):tt('setPwOff'))+'</span></div></div>'
  +'<div class="btns">'+(on?'<button id="fchg">'+esc(tt('favChange'))+'</button><button id="flock">'+esc(tt('favLockNow'))+'</button><button id="frem" class="dng">'+esc(tt('favRemove'))+'</button>':'<button id="fset">'+esc(tt('favSet'))+'</button>')+'</div>';
  const later=()=>setTimeout(()=>{if($('#setw')&&$('#setw').classList.contains('show'))setPaint()},1500);
  const fs=p.querySelector('#fset');if(fs)fs.onclick=()=>{favSetPw(false);later()};
  const fc=p.querySelector('#fchg');if(fc)fc.onclick=()=>{favSetPw(true);later()};
  const fl=p.querySelector('#flock');if(fl)fl.onclick=()=>{FL.unlocked=false;if(LIB.grp==='fav')LIB.grp='all';if(lOn){lSide();lRefresh(true)}toast(tt('favLock'));setPaint()};
  const fr=p.querySelector('#frem');if(fr)fr.onclick=()=>askDlg({title:tt('favRemove'),msg:tt('favRemovedQ'),ok:tt('favRemove'),danger:1}).then(ok=>{if(!ok)return;FL.hash='';FL.salt='';FL.unlocked=true;favSaveLock();if(lOn){lSide();lRefresh(false)}toast(tt('favRemoved'));setPaint()});
 }else{
  p.innerHTML='<h3>'+esc(tt('setAbt'))+'</h3><p class="h">'+esc(tt('setAbtH'))+'</p>'
  +'<div class="fld"><label>Gebalis Image Viewer · عارض الصور</label><div style="font-size:12.5px;opacity:.6">'+esc(tt('setVer'))+' 1.0.9 · '+BUILD+'</div></div>'
  +'<div class="fld"><label>'+esc(tt('setFontsT'))+'</label><p class="h" style="margin:0 0 6px">'+esc(tt('setFontsH'))+'</p>'
  +SET_FONTS.map(f=>'<div class="fname"><span style="font-family:\''+f[0]+'\'">'+esc(f[0])+' — رحلة الإسكندرية ٢٠٢٦</span><i>'+esc(f[1])+'</i></div>').join('')
  +'<p class="h" style="margin:12px 0 6px">'+esc(tt('fontsEn'))+'</p>'
  +FONT_EN.map(f=>'<div class="fname"><span style="font-family:\''+f+'\'">'+esc(f)+' — Alexandria 2026</span><i>OFL 1.1</i></div>').join('')
  +'<div class="btns" style="margin-top:14px"><button id="slic">'+esc(tt('setLic'))+'</button><button id="slic2">OFL · English</button></div></div>';
  const lc=p.querySelector('#slic');if(lc)lc.onclick=()=>{const d=swAppDir();if(d)post('openpath:'+d+'\\fonts\\ar\\OFL-ar.txt')};
  const lc2=p.querySelector('#slic2');if(lc2)lc2.onclick=()=>{const d=swAppDir();if(d)post('openpath:'+d+'\\fonts\\en\\OFL-en.txt')};
 }}
document.addEventListener('keydown',e=>{const w=$('#setw');if(!w||!w.classList.contains('show'))return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();w.classList.remove('show')}},true);
// ---------- font picker with live preview ----------
Object.assign(T.en,{fontsAr:'Arabic fonts',fontsEn:'English fonts',fontsSys:'System fonts',pickFont:'Choose a font'});
Object.assign(T.ar,{fontsAr:'خطوط عربية',fontsEn:'خطوط إنجليزي',fontsSys:'خطوط النظام',pickFont:'اختار خط'});
const FONT_AR=['Cairo','Amiri','Tajawal','Noto Naskh Arabic','Noto Kufi Arabic','Reem Kufi','Lateef','Markazi Text','El Messiri','Lemonada','Harmattan','Scheherazade New'];
const FONT_EN=['Inter','Montserrat','Poppins','Playfair Display','Lora','Libre Baskerville','Dancing Script','Caveat','Great Vibes','Pacifico','Bebas Neue','Anton','JetBrains Mono','Space Mono'];
const FONT_SYS=['Segoe UI','Tahoma','Arial','Traditional Arabic','Sakkal Majalla'];
const FPCSS=`
.fbtn{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#e9e9ee;border-radius:10px;padding:8px 12px;font-size:13.5px;cursor:pointer;max-width:190px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.fbtn:hover{background:rgba(255,255,255,.14)}
.fbtn:after{content:"";margin-inline-start:auto;border:4px solid transparent;border-top-color:#9aa0ad;margin-top:4px}
.fbtn.open{border-color:rgba(90,140,255,.55)}
#fpop{position:fixed;z-index:90;background:#1b1c22;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:6px;box-shadow:0 22px 60px rgba(0,0,0,.65);max-height:min(74vh,560px);overflow:auto;direction:ltr}
#fpop .fgh{font-size:11px;letter-spacing:.02em;opacity:.5;padding:8px 10px 4px;font-family:system-ui,sans-serif;position:sticky;top:-6px;background:#1b1c22}
#fpop .fi{display:flex;align-items:baseline;gap:12px;width:100%;border:0;background:none;color:#e9e9ee;padding:8px 10px;border-radius:8px;cursor:pointer;text-align:start;font-size:16px;line-height:1.5}
#fpop .fi span{white-space:nowrap;font-family:system-ui,sans-serif;font-size:12.5px;opacity:.75;min-width:112px}
#fpop .fi i{font-size:15px;opacity:.85;font-style:normal}
#fpop .fi:hover,#fpop .fi.hl{background:rgba(90,140,255,.22)}
#fpop .fi.on{box-shadow:inset 0 0 0 1px rgba(90,140,255,.55)}
`;
function fpStyle(){if($('#fpcss'))return;const s=document.createElement('style');s.id='fpcss';s.textContent=FPCSS;document.head.appendChild(s)}
try{fpStyle()}catch(e){}   // the font buttons are styled from FPCSS: inject it at startup, not on first open
function fontPick(anchor,cur,api){fpStyle();
 const old=$('#fpop');if(old)old.remove();
 const p=document.createElement('div');p.id='fpop';document.body.appendChild(p);
 const grp=(list,label,sample,rtl)=>{const h=document.createElement('div');h.className='fgh';h.textContent=label;p.appendChild(h);
  list.forEach(f=>{const b=document.createElement('button');b.type='button';b.className='fi'+(f===cur?' on':'');b.dataset.f=f;
   b.innerHTML='<span>'+esc(f)+'</span><i dir="'+(rtl?'rtl':'ltr')+'" style="font-family:\''+f+'\'">'+esc(sample)+'</i>';p.appendChild(b)})};
 grp(FONT_AR,tt('fontsAr'),'رحلة الإسكندرية ٢٠٢٦',1);grp(FONT_EN,tt('fontsEn'),'Alexandria 2026');grp(FONT_SYS,tt('fontsSys'),'Alexandria 2026');
 const r=anchor.getBoundingClientRect();const w=Math.max(250,Math.min(340,r.width+130));
 p.style.width=w+'px';p.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';
 p.style.top=Math.min(r.bottom+6,Math.max(8,innerHeight-140))+'px';
 const items=[...p.querySelectorAll('.fi')];
 let idx=Math.max(0,items.findIndex(b=>b.dataset.f===cur)),done=false;
 const hl=i=>{idx=Math.max(0,Math.min(items.length-1,i));items.forEach((b,k)=>b.classList.toggle('hl',k===idx));const b=items[idx];if(!b)return;
  try{b.scrollIntoView({block:'nearest'})}catch(e){}try{api.preview(b.dataset.f)}catch(e){}};
 const off=()=>{document.removeEventListener('mousedown',out,true);document.removeEventListener('keydown',key,true)};
 const shut=restore=>{if(done)return;done=true;off();if(restore){try{api.restore()}catch(e){}}p.remove();try{anchor.classList.remove('open')}catch(e){}};
 const out=e=>{if(p.contains(e.target))return;if(anchor.contains(e.target)){anchor.__skip=1}shut(true)};
 const pick=b=>{done=true;off();p.remove();try{anchor.classList.remove('open')}catch(e){}try{api.commit(b.dataset.f)}catch(e){}};
 const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();shut(true)}
  else if(e.key==='ArrowDown'){e.preventDefault();e.stopPropagation();hl(idx+1)}
  else if(e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();hl(idx-1)}
  else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(items[idx])pick(items[idx])}};
 items.forEach((b,k)=>{b.addEventListener('mouseenter',()=>hl(k));b.addEventListener('focus',()=>hl(k));b.addEventListener('click',ev=>{ev.preventDefault();pick(b)})});
 document.addEventListener('mousedown',out,true);document.addEventListener('keydown',key,true);
 anchor.classList.add('open');
 try{items[idx].scrollIntoView({block:'nearest'})}catch(e){}
}
function fontBtn(anchor,get,api){if(!anchor)return;anchor.onclick=()=>{if(anchor.__skip){anchor.__skip=0;return}const cur=get();anchor.__orig=cur;fontPick(anchor,cur,api)}}
})();