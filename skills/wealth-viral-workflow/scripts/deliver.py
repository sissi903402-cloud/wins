"""UTF-8 JSON stdin. Python 3 and Pillow. Validate before writing, then read back."""
import io, json, os, sys, tempfile, zipfile
from pathlib import Path
from datetime import datetime
from PIL import Image

TEXT = {'二创文案.txt','分镜头.txt','平台发布内容.txt','提示词.txt','封面文案.txt','合规审核报告.txt'}
PNG = {'通用封面.png','封面.png'}

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def write(dst, data):
    require(not dst.is_symlink(), '拒绝写入符号链接')
    if dst.exists():
        old = dst.read_bytes()
        if old == data:
            return
        backup = dst.parent / '历史版本' / datetime.now().strftime('%Y%m%d-%H%M%S-%f')
        require(not backup.parent.is_symlink(), '备份目录非法')
        backup.mkdir(parents=True,exist_ok=False)
        (backup/dst.name).write_bytes(old)
        require((backup/dst.name).read_bytes()==old,'备份失败')
    with tempfile.NamedTemporaryFile(dir=dst.parent,delete=False) as f:
        f.write(data)
    tmp=Path(f.name)
    try:
        require(tmp.read_bytes()==data,'暂存不一致')
        os.replace(tmp,dst)
    finally:
        tmp.unlink(missing_ok=True)
    require(dst.read_bytes()==data,'回读不一致 '+str(dst))

def deliver(job):
    dest=Path(job['directory'])
    require(dest.is_absolute() and dest.is_dir(),'请使用本次确认的绝对目录')
    files=job['files']
    names=set(files)
    require(names and names<=TEXT|PNG and len(names&PNG)<=1,'无效文件清单')
    if job.get('final') or 'zip' in job:
        require(TEXT<=names and len(names&PNG)==1,'缺少正式成果')
    payload={}
    for name,src in files.items():
        source=Path(src)
        require(source.is_absolute(), '必须指定来源绝对路径')
        data=source.read_bytes()
        if name in PNG:
            with Image.open(io.BytesIO(data)) as pic:
                require(pic.format=='PNG' and pic.width*4==pic.height*3,'封面应为3:4 PNG')
                pic.load()
        else:
            text=data.decode('utf-8-sig').strip()
            require(text and '\x00' not in text,'无效文本 '+name)
            if name=='封面文案.txt':
                require(len([s for s in text.splitlines() if s.strip()])==2,'封面文案需主副两行')
        payload[name]=data
    if 'zip' in job:
        z=job['zip']
        require(Path(z).name==z and z.endswith('.zip') and ':' not in z and len(z)>4,'无效包名')
        buf=io.BytesIO()
        with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as archive:
            for name,data in sorted(payload.items()):
                archive.writestr(zipfile.ZipInfo(name),data,compress_type=zipfile.ZIP_DEFLATED)
        with zipfile.ZipFile(buf) as archive:
            require(archive.testzip() is None and all(archive.read(k)==v for k,v in payload.items()),'归档核对失败')
        payload[z]=buf.getvalue()
    for name,data in payload.items():
        write(dest/name,data)
    for name,data in payload.items():
        require((dest/name).read_bytes()==data,'回读失败 '+name)
    return [str(dest/n) for n in payload]

if __name__=='__main__':
    print(json.dumps(deliver(json.loads(sys.stdin.buffer.read().decode('utf-8-sig')))))
