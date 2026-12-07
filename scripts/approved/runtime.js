(() => {
 const taskLabel=t=>t.type==='复习'?'复习·'+(t.reviewQuestionType||t.originalType||(t.course==='英语'?'单词识记':t.course==='政治'?'背诵':'课本梳理')):t.type;
 const stamp=()=>new Date().toISOString(),professional=c=>['古代文学','现当代文学','外国文学','文学理论','现代汉语'].includes(c);
 function applyConfirmedSchedule(policy){
  if(!policy)return;
  state.confirmationRevisions||={};if(state.confirmationRevisions[policy.revision])return;
  const at=stamp(),ids=new Set(policy.schedule.map(x=>x.id));
  state.reorderSnapshots||=[];state.reorderSnapshots.push({revision:policy.revision,at,moves:Object.fromEntries(Object.entries(state.moves||{}).filter(([id])=>ids.has(id))),plannedMemory:{}});
  for(const row of policy.schedule)if(!state.records[row.id]?.done)state.moves[row.id]={date:row.date,updatedAt:at,sourceRevision:policy.revision};
  state.confirmationRevisions[policy.revision]=true;
 }
 initV2=function(){for(const k of ['records','moves','memory','checks','sessions','deletedTasks','taskEdits','chapterChecks'])state[k]||={};state.custom||=[];state.notes||={};state.politics||={};state.politics.index??=0;state.politics.progress||={};plan.legacyClearPlan=plan.clearPlan;delete plan.clearPlan;plan.flat=plan.rebalanced.days.flatMap(d=>d.tasks.map(t=>({...t,date:d.date})));applyConfirmedSchedule(plan.rebalanced.theoryRevision);applyConfirmedSchedule(plan.rebalanced.ancientRevision);};
 const exportTaskList=()=>{const rows=allTasks();let text='七科任务清单\n生成日期：'+localDate()+'\n依据当前同步进度，与每日清单相同。\n\n';for(const date of [...new Set(rows.map(t=>t.date))].sort()){text+=date+'\n';for(const course of [...new Set(rows.filter(t=>t.date===date).map(t=>t.course))]){text+=course+'\n';for(const t of rows.filter(t=>t.date===date&&t.course===course))text+=(done(t)?'[已完成] ':'[ ] ')+'【'+taskLabel(t)+'】'+t.title+'（'+(t.origin||'复习安排')+'）\n';}text+='\n';}const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='七科任务清单-'+localDate()+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const baseRender=render;
 render=function(){baseRender();if(selected===localDate())history.replaceState(null,'',location.pathname+(location.hash||'#today'));};
 allTasks=function(){progressResult=StudyProgress.build(plan.rebalanced,state,localDate());return progressResult.tasks;};
 getTask=function(id){return allTasks().find(t=>t.id===id)||[...plan.flat,...plan.rebalanced.candidates,...plan.rebalanced.legacyTasks].find(t=>t.id===id);};
 matches=function(t){const review=t.type==='复习';return(type==='all'||t.type===type||review&&(t.reviewQuestionType||t.originalType||'').split('／').includes(type))&&(filter==='all'||filter==='done'&&done(t)||filter==='review'&&review||filter==='new'&&!review);};
 progressToggle=function(id){const t=getTask(id);if(!t)return false;if(!done(t)&&t.blocked?.length){toast('请先完成相关单题，再做这次闭卷或综合练习。');return false;}
  let actual=localDate();const input=$('#approved-completed-date');if(!done(t)&&currentTask?.id===id&&$('#task-dialog').open&&input)actual=input.value;
  if(!validDate(actual)||actual>localDate()){toast('请选择今天或之前的实际完成日期。');return false;}
  state.records[id]={...state.records[id],done:!done(t),completedOn:actual,scheduledOn:t.date||selected,updatedAt:stamp(),scopeVersion:t.scopeVersion||1,snapshot:{...t}};save();render();return true;
 };
 toggle=progressToggle;completeTask=t=>progressToggle(t.id);
 taskHTML=function(t){return `<div class="task ${done(t)?'done':''}" data-task-id="${esc(t.id)}"><button class="check" data-check="${esc(t.id)}" aria-label="${done(t)?'取消完成':'完成'} ${esc(t.title)}" aria-pressed="${done(t)}">${done(t)?icon('check'):''}</button><button class="progress-title" data-detail="${esc(t.id)}">【${esc(taskLabel(t))}】${esc(t.title)}</button></div>`;};
 section=function(course){const ts=tasks().filter(t=>t.course===course&&matches(t));if(!ts.length)return'';const reviews=ts.filter(t=>t.type==='复习'),writing=ts.filter(t=>t.phase==='writing'),fresh=ts.filter(t=>!reviews.includes(t)&&!writing.includes(t));return `<section class="subject" style="--course:${colors[course]}" data-course="${esc(course)}"><div class="subject-header"><h2>${esc(course)}</h2><span class="subject-count">${ts.filter(done).length} / ${ts.length}</span><button class="add" data-add="${esc(course)}" aria-label="添加${esc(course)}任务">＋</button></div>${reviews.length?'<h3 class="progress-label">先复习</h3>'+reviews.map(taskHTML).join(''):''}${writing.length?'<h3 class="progress-label">闭卷练习</h3>'+writing.map(taskHTML).join(''):''}${fresh.length?'<h3 class="progress-label">'+(professional(course)?'再新学':'今日练习')+'</h3>'+fresh.map(taskHTML).join(''):''}</section>`;};
 renderToday=function(){const ancientFocus=tasks().some(t=>t.ancientBlock&&!done(t)),ancientHeavy=plan.rebalanced.ancientRevision?.heavyDates?.includes(selected);const day=plan.rebalanced.days.find(d=>d.date===selected),ts=tasks(),cs=[...new Set([...(ancientFocus?['古代文学']:[]),...(day?.mainSubjects||[]),...ts.map(t=>t.course),...courses])],weekStart=shift(selected,-((new Date(selected+'T12:00:00').getDay()+6)%7)),c=count();const manualSubjects=[...new Set(ts.filter(t=>t.manual&&!done(t)&&t.type!=='复习'&&professional(t.course)&&!day?.mainSubjects?.includes(t.course)).map(t=>t.course))];const late=progressResult.warnings.filter(w=>['deadline','review-deadline'].includes(w.kind)).length;
  $('#main').innerHTML=`<div class="hero"><div><div class="eyebrow">DAILY STUDY</div><h1>${esc(selected)} <small>周${'日一二三四五六'[new Date(selected+'T12:00:00').getDay()]}</small></h1><p>${ancientFocus?(ancientHeavy?'古代文学主学日｜其他专业课以复习为主':'古代文学集中推进'):day?.sunday?'半天学习，半天休息':esc(day?.mainSubjects?.join('＋')||'复习与补漏')}</p></div>${controls()}</div><div class="week">${Array.from({length:7},(_,i)=>{const date=shift(weekStart,i);return`<button class="week-day ${date===selected?'selected':''}" data-date="${date}"><span>周${'一二三四五六日'[i]}</span><b>${Number(date.slice(8))}</b></button>`;}).join('')}</div>${manualSubjects.length?'<p class="tiny">手动改期加入：'+esc(manualSubjects.join('、'))+'</p>':''}<button class="secondary" id="approved-export-list">导出当前任务清单</button><p class="progress-summary">今日完成 ${c.done} / ${c.all} 项</p>${late?'<details class="progress-warning"><summary>有'+late+'项任务尚未排进考前范围</summary><p>包含题量上限和未完成顺延造成的缺口。可在“调整计划”查看并提前安排；题目没有删除，也未自动认定已完成。</p></details>':''}<div class="toolbar"><div class="filters">${[['all','全部'],['new','学习'],['review','复习'],['done','已完成']].map(([v,n])=>`<button class="filter ${filter===v?'active':''}" data-filter="${v}">${n}</button>`).join('')}</div><select id="type-filter" aria-label="题型"><option value="all">所有题型</option>${[...new Set(ts.flatMap(t=>t.type==='复习'?[t.type,...(t.reviewQuestionType||t.originalType||'').split('／').filter(Boolean)]:[t.type]))].map(k=>`<option ${type===k?'selected':''}>${esc(k)}</option>`).join('')}</select></div><div id="task-list">${cs.map(section).join('')||'<p>当天没有任务。</p>'}</div><details class="progress-policy"><summary>安排与进度联动说明</summary><p>勾选代表今天这一步完成，不弹出评分。新学按实际完成日生成第1、7天候选回忆；薄弱题可手动增加复习。未完按下一同科日接续；手动改期优先，笔记和旧记录保留。</p><p>政治每次练习与订正合计半小时，同章未完继续。英语阅读、专项按实际完成前移；每周三次作文。周日不新增手册或专业课章节。</p><p>每门主科按2—3道简答、一道论述加一道简答或两道论述组合；分析练习计入主要任务，梳理与基础题也计入负担。两门主科按剩余量轮换，周日减量。超出考前范围的任务仍保留并提示，不假装已经排完。</p></details>`;
 };
 const plainToday=renderToday;
 renderToday=function(){plainToday();const warning=progressResult?.warnings.find(w=>w.kind==='manual-overlap'&&w.date===selected);if(warning)$('#task-list').insertAdjacentHTML('beforebegin','<p class="progress-warning" id="approved-manual-warning">'+esc(warning.text)+'</p>');};
 const baseOpen=openTask;
 openTask=function(id){baseOpen(id);const t=currentTask;if(!t||t.id!==id)return;
  const detail=$('#task-content');if(t.origin)detail.insertAdjacentHTML('afterbegin','<p class="tiny">安排来源：'+esc(t.origin)+(t.previousManualDate?'；原手动日期 '+esc(t.previousManualDate):'')+'</p>');const heading=detail.querySelector('h2');if(heading)heading.textContent='【'+taskLabel(t)+'】'+t.title;if(t.closedBook)detail.insertAdjacentHTML('afterbegin','<p class="progress-warning">本次复习用闭卷书写完成，替代口头回忆，不额外加题。</p>');
  const extra=progressResult?.warnings.find(w=>w.kind==='manual-overlap'&&w.date===selected);if(extra&&!$('#approved-manual-warning'))$('#task-list')?.insertAdjacentHTML('beforebegin','<p class="progress-warning" id="approved-manual-warning">'+esc(extra.text)+'</p>');
  if(!done(t))detail.insertAdjacentHTML('beforeend',`<div class="move-section"><h3>实际完成日期</h3><p class="tiny">今天完成直接勾选；此前已经做完但漏打卡，可在这里补记。</p><input id="approved-completed-date" type="date" max="${esc(localDate())}" value="${esc(localDate())}" aria-label="实际完成日期"></div>`);
  if(t.basis||t.sourceLocation)detail.insertAdjacentHTML('beforeend','<details><summary>依据与资料位置</summary><p>'+esc(t.basis||'以原整理题目为依据；星级不直接作为本校考频。')+'</p><p>'+esc(t.sourceLocation||t.chapter||'')+'</p></details>');
  if(t.evidence?.length){const index=plan.rebalanced.approved.questionIndex.flatMap(q=>q.evidence||[]),refs=t.evidence.map(e=>index.find(q=>q.id===e.id)||e);detail.insertAdjacentHTML('beforeend','<details><summary>对应真题记录</summary>'+refs.map(e=>'<p>'+esc([e.year,e.id,e.version].filter(Boolean).join(' · '))+'</p>').join('')+'</details>');}
  if(t.type==='复习'&&t.reviewQuestionType)detail.insertAdjacentHTML('beforeend','<p>原题型：【'+esc(t.reviewQuestionType)+'】；沿用已经学过的答案，先回忆再核对。</p>');
  if(t.candidate)detail.insertAdjacentHTML('afterbegin','<p class="progress-warning">保留考点，尚未排期。你可以将它提前安排到当天。</p><button class="secondary" id="approved-add-today">安排到当前查看日期</button>');
  const select=$('#progress-politics-chapter');if(select&&t.choiceSlot){select.innerHTML=plan.rebalanced.choiceQueue.map(q=>{const title='1000题｜'+q.subject+'｜'+q.title;return'<option '+(title===t.title?'selected':'')+'>'+esc(title)+'</option>';}).join('');select.id='approved-politics-chapter';$('#progress-politics-save').id='approved-politics-save';}
  if(t.choiceSlot&&(state.politics?.approvedMaterial||'1000题')==='1000题'&&!state.politics?.approvedChoiceComplete&&t.title===(state.politics?.approvedChapterName||plan.rebalanced.choiceDefault))detail.insertAdjacentHTML('beforeend','<div class="move-section"><h3>整章进度</h3><p class="tiny">只有单选、多选都做完并订正后才点这里。普通勾选只记录今天半小时，不会换章。</p><button class="secondary" id="approved-chapter-finish">本章已完成并订正，进入下一章</button></div>');
  if(t.choiceSlot){detail.insertAdjacentHTML('beforeend','<div class="move-section"><h3>选择题材料</h3><p class="tiny">套卷替换原来的半小时，不增加另一份做题任务。切换材料不会自动标记整章或整卷完成。</p><select id="approved-politics-material" aria-label="政治选择题材料"><option value="1000题">1000题</option><option value="肖八">肖八</option><option value="肖四">肖四</option></select><button class="secondary" id="approved-material-save">保存材料</button></div>');$('#approved-politics-material').value=state.politics?.approvedMaterial||'1000题';}
 };
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='approved-export-list'){exportTaskList();return;}
  if(b.id==='approved-chapter-finish'){const next=ApprovedStudy.finishChoice(plan.rebalanced,state.politics,currentTask?.title,stamp());if(!next){toast('当前章节已经改变，请重新打开任务核对。');return;}state.politics=next;save();$('#task-dialog').close();render();toast(next.approvedChoiceComplete?'章节队列已完成，后续回看错题。':'本章完成已记录，后续练习进入下一章。');}
  if(b.id==='approved-politics-save'){state.politics={...state.politics,approvedChapterName:$('#approved-politics-chapter').value,approvedChoiceComplete:false,updatedAt:stamp()};save();$('#task-dialog').close();render();toast('后续练习已接续此章。');}
  if(b.id==='approved-material-save'){state.politics={...state.politics,approvedMaterial:$('#approved-politics-material').value,updatedAt:stamp()};save();$('#task-dialog').close();render();toast('已替换选择题材料。');}
  if(b.id==='approved-add-today'){state.moves[currentTask.id]={date:selected,updatedAt:stamp()};save();$('#task-dialog').close();render();toast('已安排到'+selected+'，可随时改期。');}
 });
 renderBooks=function(){const data=plan.rebalanced;$('#main').innerHTML='<h1>教材与考点</h1><p>按已审阅的笔记任务推进。保留考点可以自行提前到当天，不会自动加入每日必做。</p>'+Object.values({'C':'古代文学','O':'现当代文学','H':'现代汉语','F':'外国文学','T':'文学理论'}).map(course=>'<section class="book"><h2>'+esc(course)+'</h2><details><summary>本轮任务</summary>'+data.approved.tasks.filter(t=>t.course===course&&t.type!=='复习').map(t=>'<p><button class="text-button" data-detail="'+esc(t.id)+'">【'+esc(t.type)+'】'+esc(t.title)+'</button></p>').join('')+'</details><details><summary>暂缓与未排期考点（可自行安排）</summary>'+data.candidates.filter(t=>t.course===course).map(t=>'<p><button class="text-button" data-detail="'+esc(t.id)+'">【'+esc(t.type)+'】'+esc(t.title)+'</button></p>').join('')+'</details></section>').join('')+'<details class="book"><summary>原真题索引（'+data.approved.questionIndex.length+'组）</summary><p>保留原整理问法与年份，不能把资料样本视为长期考频。</p>'+data.approved.questionIndex.map(q=>'<p>【'+esc(q.type||'原题')+'】'+esc(q.title)+'</p>').join('')+'</details>';};
 const basePlan=renderPlan;
 renderPlan=function(){basePlan();$('#main').insertAdjacentHTML('beforeend','<details class="book"><summary>从未排期考点中提前安排</summary><p>点击题目，选择“安排到当前查看日期”或手动改期。保留题目均非自动新增。</p>'+plan.rebalanced.candidates.filter(t=>courseFilter==='all'||t.course===courseFilter).map(t=>'<p><button class="text-button" data-detail="'+esc(t.id)+'">'+esc(t.course)+'｜【'+esc(t.type)+'】'+esc(t.title)+'</button></p>').join('')+'</details>');};
 // Retain the established deletion restoration and backup controls. Add the
 // complete prior task definitions for notes on any retired task revision.
 const settingsBase=progressSettingsBase;
 renderSettings=function(){settingsBase();const old=new Map(plan.rebalanced.legacyTasks.map(t=>[t.id,t])),active=new Set(plan.flat.map(t=>t.id)),ids=[...new Set([...Object.keys(state.records),...Object.keys(state.notes)])].filter(id=>old.has(id)&&!active.has(id));$('#main').insertAdjacentHTML('beforeend','<details class="book"><summary>此前任务记录与笔记（'+ids.length+'项）</summary><p>原记录保留；整章勾选不自动等同于新拆出的每题已学。</p>'+ids.map(id=>'<details><summary>'+esc(old.get(id).title)+(state.records[id]?.done?' · 已完成':'')+'</summary><p class="progress-detail">'+esc(state.notes[id]||'无笔记')+'</p></details>').join('')+'</details><p class="tiny">当前任务版本：'+esc(plan.rebalanced.revision)+'。已接入五科重梳、政治实际进度和每周三次英语作文。</p>');};

 const politicalSection=section;
 section=function(course){
  let html=politicalSection(course);
  if(course==='政治'&&plan.rebalanced.politicsRevision&&selected>=plan.rebalanced.politicsRevision.effectiveDate&&html){
   html=html.replace('</div>','</div><p class="tiny">肖八八套重点背诵｜每天约90分钟，做题听课日适当增加。先复习，再背明确页码；旧1000题和手册顺背安排已停用。</p>');
  }
  return html;
 };
 const politicalOpenTask=openTask;
 openTask=function(id){
  politicalOpenTask(id);const t=getTask(id),detail=$('#task-content');
  if(t?.materialUrl&&detail&&!detail.querySelector('[data-politics-pdf]')){
   detail.insertAdjacentHTML('beforeend','<div class="move-section" data-politics-pdf><h3>本套背诵资料</h3><a class="secondary" href="'+esc(t.materialUrl)+'" target="_blank" rel="noopener">打开本套重点PDF</a><p class="tiny">按任务标题中的PDF页码背诵。资料已生成不等于已经背熟，完成状态由你实际勾选。</p></div>');
  }
 };

})();
