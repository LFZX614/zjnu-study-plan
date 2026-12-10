from pathlib import Path
import re,shutil
R=Path(__file__).resolve().parents[2];D=R/'dist'
shutil.copyfile(R/'scripts/storage/storage.js',D/'storage.js')
p=D/'app-v2.js';t=p.read_text(encoding='utf-8')
old="function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{toast('设备存储已满，请先导出备份')}}"
assert old in t;t=t.replace(old,'function save(){return StudyStorage.write(state);}',1);p.write_text(t,encoding='utf-8')
p=D/'index.html';t=p.read_text(encoding='utf-8');assert '<script src="app-v2.js' in t
t=t.replace('<script src="app-v2.js','<script src="storage.js?v=20261211-storage"></script><script src="app-v2.js',1)
t=re.sub(r'((?:app-v2|cloud-cloud)\.js)\?v=[^"\s]+',r'\1?v=20261211-storage',t);p.write_text(t,encoding='utf-8')
print('Storage repair installed; all primary learning state and task schedules retained.')
