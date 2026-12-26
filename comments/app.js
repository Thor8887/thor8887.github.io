(()=>{
'use strict';
const talk=document.getElementById('talk');
if(!talk)return;
const admin=talk.dataset.review==='true';
const entry=admin?new URLSearchParams(location.search).get('id')||'001':talk.dataset.entry;
if(!/^\d{3,5}$/.test(entry))return;
const endpoint='https://akanomad-comments.akanomad.workers.dev/v1/';
const siteKey='0x4AAAAAAG6tnMpagyink6Tt';
const langs=['fr','en','ja'];
const ui={
comments:['Commentaires','Comments','コメント'],write:['Écrire un commentaire','Leave a comment','コメントを書く'],
reply:['Répondre','Reply','返信'],author:['Auteur','Author','管理人'],show:['Afficher l’original','Show original','原文を表示'],
translate:['Traduire en français','Translate into English','日本語に翻訳'],
machine:['Traduction automatique','Machine translation','自動翻訳'],
working:['Traduction en cours…','Translating…','翻訳中…'],
quota:['Limite de traduction atteinte. Réessayez plus tard.','Translation limit reached. Please try again later.','翻訳の利用上限に達しました。しばらくしてからもう一度お試しください。'],
noTranslation:['Traduction indisponible pour le moment.','Translation temporarily unavailable.','現在、翻訳をご利用いただけません。'],
moderated:['Votre message paraîtra après approbation. Aucun compte ni courriel requis.','Comments appear after approval. No account or email required.','コメントは承認後に掲載されます。登録やメールアドレスは不要です。'],
name:['Pseudonyme','Name','お名前'],site:['Site personnel (facultatif)','Website (optional)','ウェブサイト（任意）'],body:['Commentaire','Comment','コメント'],preview:['Prévisualiser','Preview','プレビュー'],send:['Soumettre','Submit','送信'],
language:['Langue du message','Comment language','コメントの言語'],
reserved:['Ce nom est réservé à l’auteur.','This name is reserved for the author.','この名前は管理人専用です。'],
invalid:['Vérifiez votre nom et votre commentaire.','Please check your name and comment.','お名前とコメントをご確認ください。'],
badurl:['Utilisez une adresse commençant par https:// ou http://.','Enter an address starting with https:// or http://.','https:// または http:// から始まるURLを入力してください。'],
thanks:['Merci ! Votre commentaire attend l’approbation de l’auteur.','Thank you! Your comment is awaiting approval.','ありがとうございます。コメントは承認待ちです。'],
back:['Modifier','Edit','編集に戻る'],cancel:['Annuler','Cancel','キャンセル'],closed:['Les commentaires sont fermés pour ce billet.','Comments are closed for this entry.','この記事のコメント受付は終了しました。'],
none:['Aucun commentaire pour le moment.','No comments yet.','まだコメントはありません。'],
notfound:['Commentaire indisponible','Comment unavailable','コメントは表示できません'],
parent:['En réponse à','Replying to','返信先'],duplicate:['Ce message a déjà été soumis.','This comment has already been submitted.','このコメントはすでに送信されています。'],
retry:['Service momentanément indisponible. Réessayez dans un instant.','Service temporarily unavailable. Please try again shortly.','現在ご利用いただけません。しばらくしてからもう一度お試しください。'],
rate:['Trop de tentatives. Réessayez dans une heure.','Too many attempts. Please try again in an hour.','送信回数が上限に達しました。1時間ほどお待ちください。'],
challenge:['La vérification antispam a échoué. Veuillez réessayer.','Spam check failed. Please try again.','認証に失敗しました。もう一度お試しください。'],
sending:['Envoi en cours…','Sending…','送信中…'],
refresh:['La discussion a changé. Rechargez la page.','The discussion has changed. Please reload.','コメントが更新されました。ページを再読み込みしてください。'],
again:['Réessayer','Retry','再試行'],
};
const $=s=>document.querySelector(s),by=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const blank=l=>({name:'',site:'',lang:l,text:'',parent:null});
let lang=document.documentElement.lang,tab='pending',closed=true,rows=[],notice='',draft=blank(lang),adminDraft=blank(lang);
let credential='',busy=false,widgetId=null,scriptReady=null;
const t=k=>ui[k][langs.indexOf(lang)],find=n=>rows.find(c=>c.n===n),current=()=>admin?adminDraft:draft;
const count=s=>rows.filter(c=>c.state===s).length;
const act=(key,txt,n='',cls='',attr='')=>'<button type="button" class="'+cls+'" data-act="'+key+'" data-n="'+n+'" '+attr+'>'+txt+'</button>';
const pressed=v=>'aria-pressed="'+v+'"';
const popup=by('modal');
async function call(action,data,after=0){
 const headers={};
 if(admin&&action!=='translate')headers.Authorization='Bearer '+credential;
 if(data)headers['Content-Type']='application/json';
 const response=await fetch(endpoint+action+'/'+entry+(after?'?after='+after:''),{headers,method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(action==='translate'?65000:15000)});
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'retry');
 return result;
}
const errorText=e=>['invalid','closed','challenge','reserved','badurl','rate','refresh'].includes(e.message)?t(e.message):t('retry');
function login(msg=''){
 credential='';rows=[];notice='';adminDraft=blank(lang);tab='pending';
 if(popup.open)popup.close();popup.replaceChildren();
 talk.innerHTML='<div class="bar">Modération · '+entry+'</div><div class="paper login"><h2>Commentaires</h2><form><label class="field">Clé de modération (ADMIN_TOKEN)<br><input type="password" id="credential" required autocomplete="off"></label><p class="hint">La clé reste en mémoire dans cet onglet. N’utilisez pas votre jeton GitHub.</p><button class="cta" type="submit">Se connecter</button></form><div class="note warn" role="alert">'+esc(msg)+'</div></div>';
 talk.querySelector('form').onsubmit=e=>{
   e.preventDefault();if(busy)return;
   credential=by('credential').value.trim();by('credential').value='';
   if(!/^[\x21-\x7e]{32,256}$/.test(credential)||/^(github_pat_|ghp_)/.test(credential)){login('Vérifiez votre clé ADMIN_TOKEN.');return}
   run(()=>loadRows());
 };
}
async function loadRows(){
 const gathered=[];let cursor=0;
 do{
   const data=await call(admin?'review':'thread',null,cursor);
   if(admin&&!credential)return;
   gathered.push(...data.rows.map(r=>({...r,state:admin?r.state:'visible'})));
   closed=data.closed;cursor=data.next;
 }while(cursor);
 rows=gathered;talk.hidden=false;
 if(admin){if(closed||find(adminDraft.parent)?.state!=='visible')adminDraft.parent=null;review()}
 else thread();
}
async function run(fn){
 if(busy)return;busy=true;talk.setAttribute('aria-busy','true');
 try{await fn()}catch(err){
   if(admin){
     if(!rows.length&&!by('review')||['locked','unauthorized'].includes(err.message)){
       login(({unauthorized:'Clé de modération incorrecte.',missing:'Le fil de ce billet n’a pas encore été créé.',locked:'Modération désactivée.'})[err.message]||errorText(err));
     }else{
       notice=err.message==='replies'?'Ce message a des réponses. Sa suppression est bloquée.':errorText(err);
       review();
     }
   }else if(by('error')){by('error').textContent=errorText(err)}
   else if(err.message!=='missing'){
    talk.hidden=false;talk.innerHTML='<div class="paper note">'+t('retry')+' '+act('reload',t('again'))+'</div>';
   }
 }finally{busy=false;talk.removeAttribute('aria-busy');const btn=by('post')?.querySelector('[type=submit]');if(btn)btn.disabled=false}
}
function getScript(){
 if(!scriptReady)scriptReady=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const fail=()=>{script.remove();scriptReady=null;reject(Error('challenge'))};
  const timer=setTimeout(fail,18000);
  script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.async=true;
  script.onload=()=>{clearTimeout(timer);resolve()};
  script.onerror=()=>{clearTimeout(timer);fail()};document.head.append(script);
 });
 return scriptReady;
}
async function challenge(){
 await getScript();
 return new Promise((resolve,reject)=>{
   let finished=false;
   const finish=token=>{if(finished)return;finished=true;clearTimeout(timer);token?resolve(token):reject(Error('challenge'))};
   const timer=setTimeout(()=>finish(),120000);
   widgetId=window.turnstile.render('#guard',{sitekey:siteKey,action:'comment',language:lang,appearance:'interaction-only',size:'flexible',retry:'never',
     callback:finish,'error-callback':()=>{finish();return true},'expired-callback':()=>finish(),'timeout-callback':()=>finish()});
 });
}
function clearWidget(){
 if(widgetId!==null){window.turnstile?.remove(widgetId);widgetId=null}
}
function excerpt(p){
 if(!p||p.state!=='visible')return t('notfound');
 const s=Array.from(p.text);return esc(p.who)+'　·　'+esc(s.slice(0,68).join(''))+(s.length>68?'…':'')
}
function date(at){
 return new Date(at).toLocaleString({fr:'fr-FR',ja:'ja-JP',en:'en-GB'}[lang],{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
}
async function translate(c,b){
 const box=b.closest('.msg'),words=box.querySelector('.words'),label=box.querySelector('.translation');
 const restore=b.getAttribute('aria-pressed')==='true';
 if(!restore&&!c.translation){
   b.disabled=true;label.textContent=t('working');
   try{
    for(let i=0;i<4;i++){
     try{
       const result=await call('translate',{n:c.n,target:lang});
       if(!result.text)throw Error('retry');
       c.translation=result.text;break;
     }catch(e){
       if(e.message!=='busy'||i===3)throw e;
       await new Promise(resolve=>setTimeout(resolve,1300*(i+1)));
     }
    }
   }catch(e){label.textContent=t(e.message==='quota'?'quota':'noTranslation');return}
   finally{b.disabled=false}
 }
 if(!b.isConnected)return;
 words.textContent=restore?c.text:c.translation;
 words.lang=restore?c.lang:lang;
 label.textContent=restore?'':t('machine');
 b.textContent=t(restore?'translate':'show');
 b.setAttribute('aria-pressed',String(!restore));
 b.focus({preventScroll:true});
}
function msg(c,mode='public'){
 const m=c.n,parent=find(c.parent);
 const name=c.site&&mode==='public'?'<a target="_blank" rel="noopener noreferrer nofollow ugc" href="'+esc(c.site)+'">'+esc(c.who)+' ↗</a>':esc(c.who);
 const context=c.parent?(parent?.state==='visible'&&mode==='public'?act('jump','↳ '+excerpt(parent),c.parent,'parent'):'<div class="parent">↳ '+excerpt(parent)+'</div>'):'';
 let actions='';
 if(mode!=='preview'&&c.state==='visible'&&c.lang!==lang)actions+=act('translate',t('translate'),m,'',pressed(false));
 if(!closed&&mode==='public')actions+=act('reply',t('reply'),m);
 const no=mode==='public'?act('jump','#'+c.order,m,'no'):'';
 return '<div class="msg" id="m'+m+'"><div class="who"><b>'+name+'</b>'+(c.author?'<i>'+t('author')+'</i>':'')+'<time datetime="'+esc(c.at)+'">'+date(c.at)+'</time>'+no+'</div>'+context+
 '<p class="words" dir="auto" lang="'+c.lang+'">'+esc(c.text)+'</p>'+
 (mode!=='public'&&c.site?'<p class="quiet">'+esc(c.site)+'</p>':'')+

 '<div class="quiet translation" role="status"></div><div class="actions">'+actions+'</div></div>'
}
function thread(){
 const visible=rows.filter(c=>c.state==='visible').sort((a,b)=>a.order-b.order);
 by('talk').innerHTML='<div class="bar">'+t('comments')+' ('+visible.length+')'+(closed?'':act('write',t('write')+' ↓'))+'</div><div class="paper" id="stream">'+(visible.map(c=>msg(c)).join('')||'<div id="empty">'+t('none')+'</div>')+'</div><div class="paper" id="compose"></div>';
 form()
}
function form(){
 let box=by('compose'),v=current();
 if(!admin&&closed){box.textContent=t('closed');return}
 if(!box)return;
 box.innerHTML='<h2>'+(v.parent?t('parent')+' '+esc(find(v.parent)?.who||''):t('write'))+'</h2>'+
 (v.parent?'<div class="row">'+act('cancelReply',t('cancel'))+'</div>':'')+
 '<div class="hint">'+(admin?'Réponse signée Akanomad, soumise à votre approbation.':t('moderated'))+'</div>'+
 '<form id="post" novalidate>'+(admin?'':'<div class="grid"><label class="field">'+t('name')+'<input autocomplete="off" id="nick" required maxlength="40" value="'+esc(v.name)+'"></label><label class="field">'+t('site')+'<input id="web" type="url" maxlength="300" placeholder="https://" value="'+esc(v.site)+'"></label></div>')+
 '<label class="field">'+t('body')+'<textarea id="words" required dir="auto" maxlength="2000" lang="'+v.lang+'">'+esc(v.text)+'</textarea></label>'+
 '<div class="row quiet"><label>'+t('language')+' <select id="writing">'+langs.map((l,i)=>'<option value="'+l+'" '+(l===v.lang?'selected':'')+'>'+['Français','English','日本語'][i]+'</option>').join('')+'</select></label><span class="right" id="length">'+v.text.length+' / 2 000</span></div>'+
 (admin?'':'<div class="trap" aria-hidden="true"><label>Company<input id="company" tabindex="-1" autocomplete="off"></label></div><div class="guard" id="guard"></div>')+
 '<div class="row" style="margin-top:12px"><span class="quiet warn" id="error" role="alert"></span>'+act('preview',t('preview'),'','minor right')+'<button class="cta" type="submit">'+t('send')+'</button></div></form>';
 by('post').oninput=()=>{if(!admin){v.name=by('nick').value;v.site=by('web').value}v.text=by('words').value;v.lang=by('writing').value;by('words').lang=v.lang;by('length').textContent=v.text.length+' / 2 000';by('error').textContent=''};
 by('post').onsubmit=e=>{e.preventDefault();if(!busy)submit(false)}
}
function modal(heading,html,buttons){
 popup.innerHTML='<h2>'+esc(heading)+'</h2>'+html+'<div class="row">'+buttons+'</div>';
 if(!popup.open)popup.showModal()
}
function submit(isPreview){
 const v=current(),who=admin?'Akanomad':by('nick').value.trim(),text=by('words').value.trim(),site=admin?'':by('web').value.trim();
 function bad(s,field){by('error').textContent=t(s);by(field).focus()}
 const key=s=>s.normalize('NFKC').toLowerCase().replace(/[\p{Z}\p{C}\p{P}\p{S}]/gu,'');
 if(!key(who)||!text)return bad('invalid',!key(who)?'nick':'words');
 if(!admin&&['akanomad','アカノマド','あかのまど'].includes(key(who)))return bad('reserved','nick');
 if(site)try{const u=new URL(site);if(!/^https?:\/\//i.test(site)||u.username||u.password||/\s/.test(site))throw Error()}catch{return bad('badurl','web')}
 if(rows.some(c=>key(c.who)===key(who)&&c.text===text&&c.parent==v.parent))return bad('duplicate','words');
 const c={n:rows.length+1,who,text,lang:by('writing').value,site,author:admin,parent:v.parent,state:'pending',at:new Date().toISOString()};
 if(isPreview){modal(t('preview'),msg(c,'preview'),act('close',t('back'),'','minor')+act('send',t('send'),'','cta right'));return}
 run(async()=>{
  by('post').querySelector('[type=submit]').disabled=true;
  by('error').textContent=t('sending');
  const data={who:c.who,text:c.text,site:c.site,lang:c.lang,parent:c.parent};
  if(admin){
    await call('reply',data);adminDraft=blank(lang);tab='pending';notice='Réponse placée dans la file d’attente.';await loadRows();
  }else{
    data.company=by('company').value;
    try{
     data.token=await challenge();
     if(by('words').value.trim()!==text||by('nick').value.trim()!==who||by('web').value.trim()!==site||by('writing').value!==data.lang)throw Error('invalid');
     await call('submit',data)
    }finally{clearWidget()}
    draft={...draft,text:'',parent:null};form();
    modal(t('thanks'),'',act('close','OK','','cta'));
  }
 })
}
const tabs={pending:'En attente',visible:'Publiés',rejected:'Refusés',spam:'Indésirables'};
function review(){
 const items=rows.filter(c=>c.state===tab).sort((a,b)=>tab==='visible'?a.order-b.order:a.n-b.n);
 by('talk').innerHTML='<div class="bar">Modération · '+entry+'<span>'+act('reload','Actualiser')+act('logout','Déconnexion')+'</span></div><div class="paper" id="review"><div class="tools">'+Object.entries(tabs).map(([k,label])=>act('tab',label+' ('+count(k)+')',k,'',pressed(k===tab))).join('')+act('toggle',closed?'Ouvrir les commentaires':'Fermer les commentaires','','right')+'</div><div class="note" role="status">'+esc(notice)+'</div>'+
 (items.map(c=>{
 let controls=tab==='pending'?act('allow','Approuver',c.n,'cta')+act('deny','Refuser',c.n,'minor')+act('spam','Indésirable',c.n,'warn'):tab==='visible'?act('author','Répondre en tant qu’auteur',c.n,'minor')+act('hold','Masquer',c.n,'warn'):act('hold','Remettre en attente',c.n,'minor');
 if(tab==='rejected')controls+=act('delete','Supprimer définitivement',c.n,'minor warn');
 if(tab==='visible'&&closed)controls=act('hold','Masquer',c.n,'warn');
 return '<div>'+msg(c,'admin')+'<div class="row">'+controls+'</div></div>'
 }).join('')||'<div id="empty">Aucun message dans cette rubrique.</div>')+'</div>'+(adminDraft.parent&&!closed?'<div id="compose" class="paper"></div>':'');
 if(by('compose'))form()
}
function jump(target){
 const el=by(target);if(!el)return;
 el.scrollIntoView({block:'center'});
 if(el.classList.contains('msg')){el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1200)}
}
async function moderate(c,state){
 await call('moderate',{n:c.n,from:c.state,state});
 notice=({visible:'Commentaire approuvé. Il est visible dans les trois langues.',rejected:'Commentaire refusé.',spam:'Message classé comme indésirable.',pending:'Message remis en attente.'})[state];
 await loadRows();
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-zoom'))talk.classList.toggle('large',!!document.querySelector('article.large'));
 if(!b.dataset.act||busy||(!talk.contains(b)&&!popup.contains(b)))return;
 const a=b.dataset.act,n=Number(b.dataset.n),c=find(n);
 switch(a){
 case 'translate':translate(c,b);break;
 case 'reload':notice='';run(loadRows);break;
 case 'logout':login();break;
 case 'jump':jump('m'+n);break;
 case 'write':case 'reply':case 'author':case 'cancelReply':
  current().parent=(a==='reply'||a==='author')?n:null;
  if(admin)review();else form();
  if(by('compose')){jump('compose');(a==='write'&&!by('nick').value?by('nick'):by('words')).focus({preventScroll:true})}break;
 case 'preview':submit(true);break;
 case 'send':popup.close();submit(false);break;
 case 'close':popup.close();break;
 case 'tab':tab=b.dataset.n;notice='';review();by('talk').scrollIntoView();break;

 case 'delete':{
   if(!admin||tab!=='rejected'||c?.state!=='rejected')return;
   if(!window.confirm('Supprimer définitivement le message n° '+n+' de « '+c.who+' » ?\nCette action est irréversible.'))return;
   run(async()=>{
     try{await call('delete',{n})}
     catch(err){
       if(err.message!=='missing')throw err;
       notice='La suppression définitive est indisponible sur le serveur. Le message est conservé.';
       review();return;
     }
     notice='Message supprimé définitivement.';
     await loadRows();
   });break}
 case 'toggle':{
   const next=!closed;
   if(!window.confirm(next?'Fermer les commentaires de ce billet ? Les messages publiés resteront visibles.':'Ouvrir les commentaires de ce billet dans les trois langues ?'))return;
   run(async()=>{await call('close',{closed:next});notice=next?'Commentaires fermés.':'Commentaires ouverts.';await loadRows()});break}
 case 'allow':case 'hold':case 'deny':case 'spam':run(()=>moderate(c,({allow:'visible',hold:'pending',deny:'rejected',spam:'spam'})[a]));break;
 }
});
if(admin){login();window.addEventListener('pagehide',()=>login())}
else{run(loadRows);window.addEventListener('pageshow',e=>{if(e.persisted)run(loadRows)})}
})();
