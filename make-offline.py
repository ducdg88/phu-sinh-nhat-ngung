"""Create the portable edition with 16 landscape angles and all 12 closeups."""
import base64, json, io
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED,ZipInfo
from PIL import Image
d=Path('dist')
with ZipFile(d/'Guizang-Isle.zip','w') as out:
    def add(name,data=None):
        if data is None:data=(d/name).read_bytes()
        info=ZipInfo(name)
        info.external_attr=0o100644 << 16
        out.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=7)
    add('Huong-dan.txt',Path('Huong-dan.txt').read_bytes())
    for name in ('index.html','ui.css','resident.js','controls.js','boat.js','wildlife.js','climate.js','office.js','figure.js','webgl-person.js','music.js','lotus.mp3','garden.js'):
        add(name)
    add('views/thu.jpg')
    for i in range(4):
        for layer in ('water','bank'):add(f'views/{layer}-{i}.webp')
    maps={}
    for a in ['lake','near']:
        for angle in (range(0,48,3) if a=='lake' else range(3)):
            key=f'{a}{angle}'
            maps[key]='data:image/png;base64,'+base64.b64encode((d/'depth'/f'{key}.png').read_bytes()).decode()
            for season in range(4):
                name=f'views/{a}-{season}-{angle}.webp'
                if a=='near':add(name)
                else:
                    b=io.BytesIO()
                    with Image.open(d/name) as img:
                        img.resize((1386,924),Image.Resampling.LANCZOS).save(b,format='WEBP',quality=84)
                    add(name,b.getvalue())
    add('software.js','window.depthImages='+json.dumps(maps)+';\n'+(d/'software.js').read_text())
    pano=(d/'panorama.js').read_text().replace('mod(Math.round(heading))','mod(Math.round(heading/3)*3)').replace('for(const j of [-1,1])','for(const j of [-3,3])').replace('heading++;','heading+=3;').replace("key==='arrowleft'?1:-1","key==='arrowleft'?3:-3")
    add('panorama.js',pano)
