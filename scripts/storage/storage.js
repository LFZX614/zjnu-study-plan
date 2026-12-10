(() => {
  'use strict';
  const KEY='anshang-daily-v1', RECOVERY=KEY+'-cloud-recovery';
  let dbPromise, pending=null, retrying=false, problem='';
  const api={lastSaveOK:true,ready:null};
  function show(message){
    problem=message;
    const paint=()=>{
      let node=document.getElementById('local-save-status');
      if(!node&&message){node=document.createElement('div');node.id='local-save-status';node.setAttribute('role','status');node.style.cssText='position:fixed;bottom:16px;left:16px;right:16px;z-index:10000;padding:12px 16px;background:#fff3cd;color:#563f00;border:1px solid #caa74c;border-radius:10px;font-size:14px';document.body.append(node);}
      if(node){node.textContent=problem;node.hidden=!problem;}
    };
    if(document.body)paint();else document.addEventListener('DOMContentLoaded',paint,{once:true});
  }
  function openDB(){
    if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
      const request=indexedDB.open('study-local-recovery-v1',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('recovery');
      request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();dbPromise=null;};resolve(db);};
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(Error('恢复备份暂时无法打开'));
    });
    return dbPromise;
  }
  async function readRecovery(){
    const db=await openDB();return new Promise((resolve,reject)=>{
      const tx=db.transaction('recovery','readonly'),req=tx.objectStore('recovery').get(RECOVERY);
      req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error);
    });
  }
  async function putRecovery(entries){
    const db=await openDB();return new Promise((resolve,reject)=>{
      const tx=db.transaction('recovery','readwrite');tx.objectStore('recovery').put(entries,RECOVERY);
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('恢复备份保存失败'));
    });
  }
  function legacyRecovery(){
    const raw=localStorage.getItem(RECOVERY);if(!raw)return {raw:null,entries:[]};
    const entries=JSON.parse(raw);if(!Array.isArray(entries))throw Error('原恢复备份格式异常，已保留原数据');
    return {raw,entries};
  }
  async function migrate(){
    const old=legacyRecovery();if(!old.raw)return;
    const existing=await readRecovery(),seen=new Set(),entries=[];
    for(const item of [...existing,...old.entries]){const identity=JSON.stringify(item);if(!seen.has(identity)){seen.add(identity);entries.push(item);}}
    // Wait for IndexedDB commit before releasing the old localStorage copy.
    await putRecovery(entries);
    if(localStorage.getItem(RECOVERY)===old.raw)localStorage.removeItem(RECOVERY);
  }
  function warning(error){
    api.lastSaveOK=false;
    const quota=error?.name==='QuotaExceededError'||error?.code===22||error?.code===1014;
    show(quota?'本机空间不足，最新修改尚未保存。请先导出当前备份。':'浏览器暂时无法保存，最新修改尚未保存。请先导出当前备份。');
  }
  function write(value){
    let text;try{text=JSON.stringify(value);localStorage.setItem(KEY,text);pending=null;api.lastSaveOK=true;show('');return true;}
    catch(error){if(text)pending=text;warning(error);retry();return false;}
  }
  function retry(){
    if(retrying||pending===null)return;retrying=true;
    api.ready.then(()=>{
      if(pending!==null){try{localStorage.setItem(KEY,pending);pending=null;api.lastSaveOK=true;show('');}catch(error){warning(error);}}
    }).finally(()=>{retrying=false;});
  }
  let snapshotQueue=Promise.resolve();
  function snapshot(value){
    const copy=JSON.parse(JSON.stringify(value));
    const task=snapshotQueue.catch(()=>{}).then(async()=>{
      await api.ready;await migrate();const entries=await readRecovery();entries.push({at:new Date().toISOString(),state:copy});
      await putRecovery(entries.slice(-5));
    });
    snapshotQueue=task;return task;
  }
  async function recovery(){
    await api.ready;const old=legacyRecovery();
    try{return [...await readRecovery(),...old.entries];}catch(error){if(old.raw)return old.entries;throw error;}
  }
  api.ready=migrate().catch(()=>{
    // A blocked/failed migration must leave the original recovery key intact.
  });
  Object.assign(api,{write,snapshot,recovery});window.StudyStorage=api;
})();
