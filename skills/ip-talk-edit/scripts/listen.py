import json,sys,pathlib,hashlib
from faster_whisper import WhisperModel
P=pathlib.Path
m=WhisperModel("small",device="cpu",compute_type="int8",local_files_only=True,cpu_threads=6)
for s in sys.argv[1:]:
 p=P(s)
 for v in ([p] if p.is_file() else p.rglob("*")):
  if v.suffix.lower() not in {'.mp4','.mov','.mkv','.m4v'}:continue
  key=hashlib.sha256(str((v.resolve(),v.stat().st_size,v.stat().st_mtime_ns)).encode()).hexdigest()[:12]
  out=P(v.stem+'-'+key+'.words.json')
  if out.exists():continue
  rows=[]
  for seg in m.transcribe(str(v),language="zh",word_timestamps=True,beam_size=3,condition_on_previous_text=False)[0]:
   rows.extend([[w.start,w.end,w.word] for w in seg.words])
  out.write_text(json.dumps(dict(source=str(v.resolve()),words=rows),ensure_ascii=False),encoding="utf8")
  print(out)
