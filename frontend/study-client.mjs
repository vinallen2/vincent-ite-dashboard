export function studyClient(){
 const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=d=>d?new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/New_York'}):'No date';
 let data,selectedId=new URLSearchParams(location.search).get('session'),manualSession=false,view=location.hash==='#bank'?'bank':location.hash==='#articles'?'articles':'today',bankQuery='';
 function selectView(v){view=v;document.body.dataset.view=v;document.querySelectorAll('[data-view]').forEach(a=>{if(a.tagName==='A')a.classList.toggle('active',a.dataset.view===v);});}
 document.querySelectorAll('a[data-view]').forEach(a=>a.onclick=()=>{if(a.dataset.view==='today'){manualSession=false;selectedId=null;}selectView(a.dataset.view);});
 const outstandingDaily=()=>data.sessions.filter(s=>s.kind==='daily'&&!s.attempt).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const active=()=>(manualSession&&selectedId?data.sessions.find(s=>s.id===selectedId):null)||outstandingDaily()||
  data.sessions.find(s=>s.kind==='daily'&&s.attempt?.result?.completionDate===data.today)||
  data.sessions.find(s=>s.kind==='daily'&&s.date===data.today)||
  data.sessions.find(s=>s.kind==='daily');
 function openSession(id){if(active()&&!active().attempt&&document.querySelector('input[type=radio]:checked')){const msg=document.createElement('p');msg.className='error';msg.textContent='Submit your current answers before opening another session.';$('sessionArea').prepend(msg);return;}selectedId=id;manualSession=Boolean(id);view='today';render();window.scrollTo({top:0,behavior:'smooth'});}
 function analyze(performance){
  const rows=performance?.tabs?.Sessions?.slice(1)||[];
  const verified=rows.filter(r=>r[2]==='Verified');
  const total=verified.reduce((n,r)=>n+(Number(r[3])||0),0);
  const correct=verified.reduce((n,r)=>n+(Number(r[4])||0),0);
  const days=[...new Set(verified.filter(r=>r[5]==='Yes').map(r=>r[0]).filter(Boolean))].sort();
  const daySet=new Set(days);
  let current=0;
  const cursor=new Date((data?.today||new Date().toISOString().slice(0,10))+'T12:00:00Z');
  if(!daySet.has(cursor.toISOString().slice(0,10)))cursor.setUTCDate(cursor.getUTCDate()-1);
  while(daySet.has(cursor.toISOString().slice(0,10))){current++;cursor.setUTCDate(cursor.getUTCDate()-1);}
  return {total,correct,days,current};
 }
 function render(){
  const m=analyze(data.performance),session=active(),done=m.days.includes(data.today),bonus=data.sessions.find(s=>s.kind==='bonus'&&s.date===data.today);
  const stat=(a,b,c)=>'<div class="stat"><span>'+a+'</span><b>'+b+'</b><small>'+c+'</small></div>';
  const articleList=data.articles.length?data.articles.map(a=>'<div class="card"><div class="heading"><h2>'+esc(a.title)+'</h2><span class="pill">'+esc(a.status)+'</span></div><p class="sub">'+esc(a.authors)+' · '+esc(a.journal)+' · '+esc(a.year)+'</p><p class="note">'+esc(a.takeaway)+'</p><a href="'+esc(a.url)+'" target="_blank" rel="noopener">Read article ↗</a><p class="note">'+esc(a.topic)+' · '+date(a.date)+(a.doi?' · DOI '+esc(a.doi):'')+'</p></div>').join(''):'<div class="empty">The verified article for today will appear after the morning generation run.</div>';
  const weekDays=Array.from({length:7},(_,i)=>{const d=new Date(data.today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-6+i);return d.toISOString().slice(0,10);});
  const milestones=[3,7,14,30,60,100].map(n=>'<span class="milestone '+(m.days.length>=n?'earned':'')+'">'+(m.days.length>=n?'✓ ':'○ ')+n+' days</span>').join('');
  const nextMilestone=[3,7,14,30,60,100].find(n=>m.days.length<n);
  const remaining=nextMilestone-m.days.length;
  const nextMessage=nextMilestone?(remaining+' more study '+(remaining===1?'day':'days')+' until your '+nextMilestone+'-day milestone'):'Over 100 study days logged. Keep learning at your pace.';
  const ringValue=done?3:0;
  const mission='<section class="mission" aria-label="Daily consistency">'+
    '<div class="mission-topline"><div class="mission-lead"><div class="kicker">TODAY’S FOCUS</div>'+
    '<h2>'+(done?'Daily round complete':'Three questions. One focused win.')+'</h2>'+
    '<p id="missionHelper">'+(done?'Your daily score is safely recorded. More practice is optional.':'Read the review, choose your answers, then reveal the explanations.')+'</p></div>'+
    '<div class="mission-ring" id="missionRing" style="--fill:'+(done?'100%':'0%')+'" role="progressbar" aria-label="Daily question selections" aria-valuemin="0" aria-valuemax="3" aria-valuenow="'+ringValue+'">'+
    '<div class="mission-ring-inner"><strong id="missionCount">'+ringValue+'/3</strong><small>'+(done?'saved':'chosen')+'</small></div></div></div>'+
    '<div class="mission-progress" aria-hidden="true">'+[0,1,2].map(()=>'<span class="'+(done?'done':'')+'"></span>').join('')+'</div>'+
    '<div class="week-strip">'+weekDays.map(d=>'<div class="week-day '+(m.days.includes(d)?'done ':'')+(d===data.today?'today':'')+'"><span>'+new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'})+'</span><b>'+(m.days.includes(d)?'✓':new Date(d+'T12:00:00Z').getUTCDate())+'</b></div>').join('')+'</div>'+
    '<div class="momentum-footer"><span class="momentum-next">'+esc(nextMessage)+'</span><div class="milestones">'+milestones+'</div></div></section>';
  const todaysArticle=data.articles.find(a=>a.date===data.today);
  const articlePeek=todaysArticle?'<section class="card article-peek"><div class="kicker">TODAY’S MUST-READ</div><h3>'+esc(todaysArticle.title)+'</h3><p class="note">'+esc(todaysArticle.journal)+' · '+esc(todaysArticle.year)+'</p><button class="row-link" type="button" id="todayArticleLink">Open reading note →</button></section>':'';
  $('app').innerHTML=mission+(done?'<div class="completion"><strong>✓ Daily practice complete</strong><div class="completion-detail">3 ITE questions practiced today. Your answers are saved, and bonus sessions are optional.</div></div>':'')+'<div class="stats">'+stat('Combined accuracy',(m.total?100*m.correct/m.total:0).toFixed(1)+'%',m.correct+' correct / '+m.total+' questions')+stat('Daily study streak',m.current+' days','Each completed daily date counts once')+'</div>'+
  '<div class="today-view grid"><div><div class="bonus-bar"><div><strong>Extra time?</strong><span>3 optional questions · one combined score</span></div><button class="btn secondary" id="bonus" '+'>'+'Generate new bonus session'+'</button></div>'+'<p class="note">Each click creates a new three-question bonus set.</p>'+'<div id="sessionArea">'+(session?sessionHtml(session):'<section class="card"><div class="kicker">'+date(data.today)+'</div><h2 style="margin-top:12px">'+(done?'Today’s daily session is complete.':'Your daily session will appear here.')+'</h2><p class="note">'+(done?'You can review your history or take the optional bonus above.':'Your daily questions will appear here after they are prepared. Check again shortly.')+'</p></section>')+'</div></div><aside>'+articlePeek+'<details class="card" id="reviews"><summary>Upcoming reviews ('+data.reviews.filter(r=>r.status==='Planned').length+')</summary>'+data.reviews.filter(r=>r.status==='Planned').sort((a,b)=>(a.due_date||'').localeCompare(b.due_date||'')).slice(0,8).map(r=>'<div class="list-row"><h3>'+esc(r.topic)+'</h3><p>'+date(r.due_date)+' · '+esc(r.reason)+'</p></div>').join('')+'</details>'+(data.pipeline?.status==='error'?'<p class="error">'+esc(data.pipeline.message)+'</p>':'')+'</aside></div>'+
  '<section class="bank-view"><div class="heading"><h2>Question bank</h2><span class="pill">First attempts preserved</span></div><p class="note">Full question wording is saved for every session published here. Historical item records are listed separately.</p><div class="search-row"><input id="bankSearch" type="search" placeholder="Search saved questions, topics, or domains" value="'+esc(bankQuery)+'"><button class="btn secondary" id="search">Search</button></div><div id="bankResults" class="question-bank"></div><details class="card"><summary>Earlier verified item records ('+data.performance.tabs['Question Log'].slice(1).filter(r=>!String(r[10]||'').includes('site_session=')).length+')</summary><p class="note">Original stems and options were not stored in the Sheet. These records retain the verified topic, answer and score; no missing wording has been reconstructed.</p>'+data.performance.tabs['Question Log'].slice(1).filter(r=>!String(r[10]||'').includes('site_session=')).map(r=>'<div class="list-row"><h3>'+esc(r[4])+'</h3><p>'+date(r[0])+' · '+esc(r[1])+' Q'+esc(r[2])+' · '+(String(r[7])==='1'?'Correct':'Incorrect')+' · Your answer '+esc(r[5])+' / key '+esc(r[6])+'</p></div>').join('')+'</details></section>'+
  '<section class="articles-view"><div class="heading"><h2>Article library</h2><span class="pill">'+data.articles.length+' saved</span></div><p class="note">One high-yield anesthesiology paper is selected each morning from PubMed-verified publications, with an OpenAI abstract-based reading note. Previously selected papers are not repeated.</p>'+articleList+'</section>';
  document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===view);b.onclick=()=>{selectView(b.dataset.tab);document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));};});
  selectView(view);renderBank();$('search').onclick=()=>{bankQuery=$('bankSearch').value;renderBank();};$('bankSearch').onkeydown=e=>{if(e.key==='Enter'){bankQuery=$('bankSearch').value;renderBank();}};
  if($('answers')){$('answers').onsubmit=submit;$('answers').addEventListener('change',updateAnswerProgress);updateAnswerProgress();}
  const articleAction=$('todayArticleLink');
  if(articleAction)articleAction.onclick=()=>{window.location.hash='#articles';selectView('articles');window.scrollTo({top:0,behavior:'smooth'});};if($('bonus'))$('bonus').onclick=async()=>{const b=$('bonus');b.disabled=true;b.textContent='Generating bonus questions…';try{const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),135000);let response;try{response=await fetch('/api/generate-draft',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind:'bonus'}),signal:controller.signal});}finally{clearTimeout(timeout);}const result=await response.json();if(!response.ok)throw Error(result.error||'Generation failed');selectedId=result.sessionId;manualSession=true;await load();}catch(e){b.disabled=false;b.textContent='Retry bonus generation';const msg=document.createElement('p');msg.className='error';msg.textContent=e.name==='AbortError'?'Generation took too long. Refresh to check whether the session was saved before retrying.':e.message;b.parentElement.parentElement.append(msg);}};if($('backToDaily'))$('backToDaily').onclick=()=>openSession(null);
 }
 function sessionHtml(s){
  const a=s.attempt,carryover=s.kind==='daily'&&s.date<data.today&&!s.attempt;
  return (carryover?'<div class="completion"><strong>Unfinished daily set from '+date(s.date)+'</strong><div class="completion-detail">Finish these questions whenever you can. No new daily questions are generated while this set is unfinished; study credit follows the date you submit.</div></div>':'')+(s.kind==='bonus'?'<button class="row-link" id="backToDaily">← Back to daily session</button>':'')+'<section class="card"><div class="heading"><div><div class="kicker">'+date(s.date)+' · '+(s.kind==='bonus'?'OPTIONAL BONUS':'DAILY ITE')+'</div><h2 style="margin-top:10px">'+esc(s.title)+'</h2></div><span class="pill">'+(a?'Saved · '+a.result.correct+'/3':'3 new questions')+'</span></div><p class="sub">'+(a?'First attempt saved '+esc(new Date(a.result.submittedAt).toLocaleString())+' · '+(a.status==='reviewed'?'GPT planning review complete':'Ready for the next GPT planning review'):'About 4–5 minutes. Read the teaching review below, then answer all three questions. Answer explanations appear after submission.')+'</p>'+ (a?'<div class="feedback">'+a.result.correct+' / 3 correct. Your first choices are preserved. Review dates are listed below.</div>':'')+
  (a?'':'<div class="answer-tracker" aria-live="polite"><div class="answer-tracker-heading"><strong id="answeredStatus">0 of 3 answers selected</strong><span id="trackerPrompt">Your progress appears as you answer.</span></div><div class="answer-track" aria-hidden="true"><span id="answerTrackFill"></span></div></div>')+
  '<div class="q-card"><div class="kicker">FOCUSED REVIEW</div><p class="teaching">'+esc(s.teaching||'')+'</p></div><form id="answers">'+s.questions.map(q=>{const result=a?.result.questions.find(r=>r.questionId===q.id);return '<div class="q-card"><div class="q-number">QUESTION '+esc(q.id)+(result?' · '+esc(q.difficulty)+' · '+esc(q.domain):'')+'</div><fieldset><legend>'+esc(q.stem)+'</legend><div class="options">'+q.options.map(o=>'<label class="option"><input type="radio" name="q'+esc(q.id)+'" value="'+o.id+'" '+(result?.choice===o.id?'checked':'')+' '+(a?'disabled':'required')+'><b>'+o.id+'</b><span>'+esc(o.text)+'</span></label>').join('')+'</div></fieldset>'+(a?'<div class="feedback '+(!result.correct?'wrong':'')+'">'+(result.correct?'Correct':'Incorrect')+' · Your answer '+result.choice+' · Correct answer '+result.key+'<br>Confidence: '+esc(result.confidence)+' · Next review: '+date(result.nextReview)+'</div>'+q.options.map(o=>'<div class="explanation"><strong>'+o.id+' · '+esc(o.id===result.key?'Best answer':'Why this option does not fit')+'</strong>'+esc(o.explanation)+'</div>').join(''):'<label class="confidence">Confidence (optional)<select name="c'+esc(q.id)+'"><option value="">Not provided</option><option value="sure">Sure</option><option value="unsure">Unsure</option><option value="guessed">Guessed</option></select></label>')+'</div>';}).join('')+(a?'':'<div class="submit-row"><button class="btn" id="submitAnswers" type="submit">Submit all 3 answers</button><p class="note">Your first submitted answers are final.<br>Retries won’t replace the original score.</p></div><div id="submitError"></div>')+'</form>'+
  (a?'<div class="q-card"><div class="kicker">SEPARATE SPACED REVIEW</div><p class="note">These prompts do not change your new-question score. Viewing an explanation does not establish recall.</p>'+s.review.map(r=>'<div class="review"><h3>'+esc(r.topic)+'</h3><p>'+esc(r.prompt)+'</p><details><summary>Show explanation</summary><p>'+esc(r.explanation)+'</p></details></div>').join('')+'</div>'+(a.receipt?'<p class="note">GPT planning note: '+esc(a.receipt.summary)+'</p>':''):'')+'</section>';
 }
 function renderBank(){
  const q=bankQuery.toLowerCase().trim(),sessions=data.sessions.filter(s=>!q||s.title.toLowerCase().includes(q)||s.questions.some(x=>(x.stem+' '+(x.topic||'')+' '+(x.domain||'')).toLowerCase().includes(q)));
  $('bankResults').innerHTML=sessions.length?sessions.map(s=>'<section class="card"><div class="heading"><div><h3>'+esc(s.title)+'</h3><p class="sub">'+date(s.date)+' · '+(s.attempt?'Saved first attempt '+s.attempt.result.correct+'/3':'Unanswered; explanations hidden')+'</p></div><button class="btn secondary" data-open="'+esc(s.id)+'">'+(s.attempt?'Review questions':'Resume session')+'</button></div>'+s.questions.map(x=>'<div class="list-row"><h3>Q'+esc(x.id)+' · '+esc(x.stem.slice(0,170))+(x.stem.length>170?'…':'')+'</h3>'+(s.attempt?'<p>'+esc(x.domain)+' · '+esc(x.topic)+' · '+esc(x.difficulty)+'</p>':'')+'</div>').join('')+'</section>').join(''):'<div class="empty">No full sessions match this search. Future daily sessions will be stored here.</div>';
  document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{openSession(b.dataset.open);});
 }
 function updateAnswerProgress(){
  const form=$('answers'),s=active();
  if(!form||!s||s.attempt)return;
  const selected=s.questions.filter(q=>form.querySelector('input[name="q'+q.id+'"]:checked')).length;
  const status=$('answeredStatus'),prompt=$('trackerPrompt'),fill=$('answerTrackFill'),button=$('submitAnswers');
  if(status)status.textContent=selected+' of 3 answers selected';
  if(prompt)prompt.textContent=selected===3?'Ready to reveal explanations':'Take your time. Confidence ratings are optional.';
  if(fill)fill.style.width=(selected/3*100)+'%';
  if(button)button.textContent=selected===3?'Submit answers · Reveal explanations':'Submit all 3 answers';
  if(s.kind==='daily'&&!s.attempt&&!analyze(data.performance).days.includes(data.today)){
   const ring=$('missionRing'),count=$('missionCount');
   if(ring){ring.style.setProperty('--fill',(selected/3*100)+'%');ring.setAttribute('aria-valuenow',String(selected));}
   if(count)count.textContent=selected+'/3';
   document.querySelectorAll('.mission-progress span').forEach((node,i)=>node.classList.toggle('done',i<selected));
  }
 }
 function showCompletionToast(kind,score){
  const prior=document.querySelector('.study-toast');if(prior)prior.remove();
  const box=document.createElement('div');box.className='study-toast';box.setAttribute('role','status');
  const title=document.createElement('strong');title.textContent=kind==='bonus'?'Bonus round saved!':'Daily practice complete!';
  const note=document.createElement('span');
  note.textContent=(Number.isInteger(score)?score+' of 3 correct. ':'')+'Your explanations are ready below.';
  box.append(title,note);document.body.appendChild(box);
  setTimeout(()=>{if(box.isConnected)box.remove();},4500);
 }
 async function submit(e){
  e.preventDefault();const s=active(),form=new FormData(e.target),answers=s.questions.map(q=>({questionId:q.id,choice:form.get('q'+q.id),confidence:form.get('c'+q.id)||''})),b=$('submitAnswers');
  if(answers.some(a=>!a.choice))return;b.disabled=true;b.textContent='Saving your answers…';
  try{const r=await fetch('/api/submit',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sessionId:s.id,answers})});const x=await r.json();if(!r.ok)throw new Error(x.error||'Answers could not be saved.');selectedId=s.id;manualSession=true;data.sessions=data.sessions.map(old=>old.id===s.id?x:old);render();await load();const area=$('sessionArea');if(area)area.scrollIntoView({behavior:'smooth'});showCompletionToast(s.kind,x.attempt?.result?.correct);}catch(err){b.disabled=false;b.textContent='Retry saving answers';$('submitError').innerHTML='<p class="error">'+esc(err.message)+' Your selections remain here. Retry checks for an existing first attempt before creating one.</p>';}
 }
 async function load(){const b=$('refresh');b.disabled=true;try{const r=await fetch('/api/study',{cache:'no-store'}),x=await r.json();if(!r.ok)throw new Error(x.error||'Study data could not be loaded.');data=x;render();}catch(e){if(data){const box=document.createElement('p');box.className='error';box.textContent=e.message+' Showing previously loaded data.';$('app').prepend(box);}else $('app').innerHTML='<div class="error">'+esc(e.message)+' No answers have been changed. Try checking again.</div>';}finally{b.disabled=false;}}
 $('refresh').onclick=()=>{if($('answers')&&!active()?.attempt&&document.querySelector('input[type=radio]:checked')){const box=document.createElement('p');box.className='error';box.textContent='Submit your current answers before reloading this session.';$('sessionArea').prepend(box);return;}load();};
 load();
}
