import json,sys,subprocess as sp,os,imageio_ffmpeg
from pathlib import Path as P
def ts(t):
 n=round(t*100);return f'{n//360000}:{n//6000%60:02}:{n//100%60:02}.{n%100:02}'
def run(p):
 os.chdir(p.parent);d=json.loads(p.read_text(encoding='utf-8-sig'));name=d['name']
 if not (d.get('headline') or '').strip() or d.get('headline_source')!='user':
  raise ValueError(f'{name} 缺少用户明确提供的顶部固定文案，请先询问用户。')
 if P(name+'.mp4').exists():raise FileExistsError(name)
 args=[imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-filter_complex_threads','2']
 f=[];pairs='';log=[];T=0
 for i,(k,a,b,r) in enumerate(d['clips']):
  L=round((b-a)*30/r)/30
  args+=['-threads','2','-ss',str(a),'-t',str(b-a),'-i',d['sources'][k]]
  f+=[f'[{i}:v]setpts=(PTS-STARTPTS)/{r},fps=30,scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p,tpad=stop_mode=clone:stop_duration=0.2,trim=end_frame={round(L*30)}[v{i}]',f'[{i}:a]asetpts=PTS-STARTPTS,aresample=48000,atempo={r},apad=pad_dur=0.3,atrim=duration={L},afade=t=in:d=0.005,afade=t=out:st={L-.008}:d=0.008[a{i}]']
  pairs+=f'[v{i}][a{i}]';log.append([round(T,4),round(T+L,4),k,a,b,r]);T+=L
 P(name+'.timeline.json').write_text(json.dumps(log))
 ass='''[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes
WrapStyle: 2
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: M,Microsoft YaHei,100,&H00FFFFFF,&H00FFFFFF,&H00120E13,&H88000000,-1,0,0,0,100,100,1,0,1,6,5,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
 def ev(a,b,t,l=1):
  nonlocal ass
  ass+=f'Dialogue: {l},{ts(a)},{ts(b)},M,,0,0,0,,{t}\n'
 headline=d.get('headline','')
 y=int(d.get('title_y',285))
 if headline:
  ev(0,T+.1,r'{\an7\pos(0,0)\p1\bord0\shad4\4a&H99&\c&HFFFFFF&}m 240 49 l 840 49 b 859 49 870 60 870 79 l 870 147 b 870 166 859 177 840 177 l 240 177 b 221 177 210 166 210 147 l 210 79 b 210 60 221 49 240 49',0)
  size=min(88,int(680/len(headline.replace(' ',''))))
  ev(0,T+.1,rf'{{\pos(540,110)\fs{size}\bord1\3c&H111111&\shad0\c&H111111&}}'+headline)
 for a,b,left,right in d.get('titles',[]):
  z=min(int(size*.86),int(995/(len(left)+len(right)*1.1+.3)))
  ev(a,b,rf'{{\move(540,{y+22},540,{y},0,150)\fad(65,100)\fs{z}\fscx87\fscy87\t(0,125,\fscx103\fscy103)\t(125,205,\fscx100\fscy100)\bord4\fax-0.065}}'+left+rf'{{\c&H35E8FF&\fs{int(z*1.03)}}}'+right)
 P(name+'.ass').write_text(ass,encoding='utf-8-sig')
 f.append(pairs+f'concat=n={len(log)}:v=1:a=1[base][a];[base]ass={name}.ass[v]')
 args+=['-filter_complex',';'.join(f),'-map','[v]','-map','[a]','-c:a','aac','-b:a','192k','-movflags','+faststart']
 tmp=name+'.partial.mp4'
 for codec in [['-c:v','h264_nvenc','-preset','p4','-cq','20','-b:v','0'],['-c:v','libx264','-preset','veryfast','-crf','18']]:
  if sp.call(args+codec+['-y',tmp])==0:break
 else:raise RuntimeError('encode failed')
 P(tmp).rename(name+'.mp4');print(name,T)
for path in list(map(lambda x:P(x).resolve(),sys.argv[1:])):run(path)

