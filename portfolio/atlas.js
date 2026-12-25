const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog'),view=$('#view'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let key,items=projects,group='',urls=[],seq=0
const owners=['Мои','Чужие работы','Музыка','Сохранённое']
async function read(id){
 const res=await fetch('/storage/'+id)
 if(!res.ok)throw Error('HTTP '+res.status)
 const x=new Uint8Array(await res.arrayBuffer())
 return crypto.subtle.decrypt({name:'AES-GCM',iv:x.slice(0,12)},key,x.slice(12))
}
function login(){
 main.innerHTML='<form><h1>Личный архив</h1><p>Файлы расшифровываются в этом браузере. Пароль остаётся на устройстве.</p><div class="row"><input type=password required autocomplete=current-password placeholder="Пароль архива"><button class="primary">Открыть</button></div><p id="err" role="alert"></p></form>'
 $('form').onsubmit=async e=>{
 e.preventDefault();$('#err').textContent='Открываю…'
 try{
 const b=await crypto.subtle.importKey('raw',new TextEncoder().encode($('input').value.trim()),'PBKDF2',false,['deriveKey'])
 key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:Uint8Array.from(meta[0].match(/../g),h=>parseInt(h,16)),iterations:600000,hash:'SHA-256'},b,{name:'AES-GCM',length:256},false,['decrypt'])
 items=JSON.parse(new TextDecoder().decode(await read(meta[1])))
 $('#gate').textContent='Выйти';$('#gate').href='/';$('#gate').onclick=e=>{e.preventDefault();history.replaceState(null,'','/');location.reload()}
 catalog();route()
 }catch(e){key=null;$('#err').textContent=e.name==='OperationError'?'Не удалось расшифровать архив. Проверьте пароль.':'Ошибка загрузки. Попробуйте ещё раз.'}
 }
}
function catalog(){
 group=''
 main.innerHTML='<h1>'+(key?'Личный архив':'Атлас проектов')+' <sup>'+items.length+'</sup></h1><div class="row"><input type=search aria-label="Поиск" placeholder="Найти проект, тему или формат…">'+(key?'<select id="owner"><option value="">Все разделы</option>'+owners.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')+'</select>':'<button id="live">С демо и слайдами</button>')+'</div><nav></nav><section></section>'
 $('input').oninput=render
 if(key)$('#owner').onchange=render
 else $('#live').onclick=e=>{e.target.classList.toggle('active');render()}
 for(const g of ['',...new Set(items.map(o=>o.g))]){
 let b=document.createElement('button');b.textContent=g||'Все';b.onclick=()=>{group=g;render()};$('nav').append(b)
 }
 render()
}
function render(){
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.textContent===(group||'Все')))
 let q=$('input').value.trim().toLowerCase(),a=items.filter(o=>(!group||o.g===group)&&(!key?(!$('#live').classList.contains('active')||o.links.length||o.slides):(!$('#owner').value||o.a===$('#owner').selectedIndex-1))&&[o.t,o.d,o.g,o.formats,...(o.f||[]).map(f=>f.name)].join(' ').toLowerCase().includes(q))
 $('section').innerHTML=a.map(o=>'<a class="card" href="#'+(key?'archive/':'p/')+o.id+'">'+(o.img?'<img class="art" loading="lazy" src="'+o.img+'" alt="">':'')+'<div class="copy"><small>'+esc(key?owners[o.a]+' · '+o.g:o.g)+'</small><strong>'+esc(o.t)+'</strong><p>'+esc(o.d)+'</p><span>'+(key?'Материалы · '+o.f.length:o.links.length?'Открыть проект':o.slides?'Листать слайды':'О проекте')+'</span></div></a>').join('')||'<p>Ничего не найдено</p>'
}
function clearView(){seq++;view.replaceChildren();urls.forEach(u=>URL.revokeObjectURL(u));urls=[]}
function closeCard(){history.replaceState(null,'',key?'#archive':'/');dlg.close();clearView()}
dlg.oncancel=e=>{e.preventDefault();closeCard()}
function card(o){
 clearView();$('#label').textContent=o.g
 $('article').innerHTML='<h2>'+esc(o.t)+'</h2><p>'+esc(o.d)+'</p>'
 if(!key){
 $('article').innerHTML+='<p><small>Материалы проекта · '+esc(o.formats.join(' / '))+'</small></p><div class="row">'+o.links.map(([u,t])=>'<a class="btn primary" target="_blank" rel="noopener noreferrer" href="'+u+'">'+t+' ↗</a>').join('')+(!o.links.length&&!o.slides?'<a class="btn" href="#archive/'+o.id+'">Материалы под паролем</a>':'')+'</div>'
 view.innerHTML=(o.slides||[]).map((u,i)=>'<img loading="lazy" src="'+u+'" alt="Слайд '+(i+1)+'">').join('')
 }else{
 $('article').innerHTML+='<select id="files">'+o.f.map((f,i)=>'<option>'+ (i+1)+'. '+esc(f.name)+'</option>').join('')+'</select>'
 $('#files').onchange=()=>show(o.f[$('#files').selectedIndex]);$('#files').onchange()
 }
 dlg.showModal();dlg.scrollTop=0
}
function url(b){let u=URL.createObjectURL(b);urls.push(u);return u}
function show(f){
 clearView();let n=seq
 view.innerHTML=(f.parts?'<button class="primary">Загрузить и открыть · '+(f.size/1048576).toFixed(2)+' МБ</button>':'<p>Оригинал недоступен</p>')+(f.tree?.length?'<details><summary>Исходники · '+f.tree.length+'</summary><pre>'+esc(f.tree.join('\n'))+'</pre></details>':'')+'<div id="body"></div>'
 const target=$('#body')
 if(f.parts)$(' #view button').onclick=async e=>{
 const b=e.target;b.disabled=true
 try{
 const parts=[];for(const id of f.parts){b.textContent='Загрузка '+(parts.length+1)+' / '+f.parts.length;parts.push(await read(id));if(n!==seq)return}
 const ext=f.ext.toUpperCase(),blob=new Blob(parts,{type:({HTML:'text/html',PDF:'application/pdf',MP4:'video/mp4',PNG:'image/png',JPG:'image/jpeg'})[ext]||'application/octet-stream'}),u=url(blob)
 b.remove();const a=document.createElement('a');a.className='btn';a.download=f.name;a.href=u;a.textContent='Скачать файл';view.prepend(a)
 if(ext==='HTML'){
 const frame=document.createElement('iframe');frame.sandbox='allow-scripts';frame.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; font-src data:; form-action \'none\'; base-uri \'none\'">'+await blob.text();target.replaceChildren(frame)
 }else if(ext==='PDF')target.innerHTML='<iframe src="'+u+'"></iframe>'
 else if(ext==='MP4')target.innerHTML='<video controls src="'+u+'"></video>'
 else if(['JPG','PNG'].includes(ext))target.innerHTML='<img src="'+u+'">'
 else if(!f.tree&&['TXT','MD','PY','TS','TSX','JS','JSON','GS'].includes(ext))target.innerHTML='<pre>'+esc(await blob.text())+'</pre>'
 else a.click()
 }catch{b.disabled=false;b.textContent='Ошибка загрузки · повторить'}
 }
 ;(async()=>{for(const id of f.slides||[]){try{let x=await read(id);if(n!==seq||!target.isConnected||!$('#view button')&&f.parts)return;let im=new Image();im.src=url(new Blob([x],{type:'image/jpeg'}));target.append(im)}catch{return}}})()
}
function route(){
 if(dlg.open){dlg.close();clearView()}
 let [mode,id]=location.hash.slice(1).split('/')
 if(mode==='archive'&&!key)return login()
 if(key&&mode!=='archive')return location.reload()
 if(!$('section'))catalog()
 const o=items.find(o=>String(o.id)===id);if(o)card(o)
}
onhashchange=route;route()
