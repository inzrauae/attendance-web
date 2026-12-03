import pathlib,json
for p in pathlib.Path('src/pages').glob('*.html'):
 s=p.read_text(encoding='utf-8'); raw=s.split('<!--META',1)[1].split('-->',1)[0]; m=json.loads(raw)
 if 'blog' not in m: continue
 b=m['blog']; name='fingerprint-machine-sri-lanka.webp' if 'Fingerprint' in b['category'] or 'Biometric' in b['category'] else 'attendance-system-dashboard-fingerprint-machine.webp' if 'Payroll' in b['category'] else 'attendance-system-sri-lanka-office.webp'
 b['image']='assets/img/'+name; b['image_alt']=m['h1']; m['ogimage']=b['image']; p.write_text(s.replace(raw,'\n'+json.dumps(m,indent=2)+'\n',1),encoding='utf-8')
p=pathlib.Path('build.py');s=p.read_text(encoding='utf-8');s=s.replace('f\'<div class="ico"><svg aria-hidden="true"><use href="#{b.get("icon", "i-doc")}"/></svg></div>\'','f\'<img class="post-card-image" src="{root}{b["image"]}" alt="" width="1200" height="675" loading="lazy">\'');p.write_text(s,encoding='utf-8')
p=pathlib.Path('public/assets/css/style.css');p.write_text(p.read_text(encoding='utf-8')+'\n.post-card-image{width:100%;aspect-ratio:16/9;height:auto;object-fit:cover;border-radius:12px;margin-bottom:20px}.post-figure img{width:100%;height:auto;border-radius:16px}\n',encoding='utf-8')
