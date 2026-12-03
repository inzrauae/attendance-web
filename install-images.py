import pathlib,json
from PIL import Image
base=pathlib.Path('C:/Users/inzra/.codex/generated_images/01a23b42-bb6f-7c52-b478-df4bb5677dfc')
slugs=['choose-fingerprint-machine','cloud-vs-onpremise','fingerprint-vs-face','garment-shifts','gps-mobile-attendance','late-coming-absenteeism','manual-vs-biometric','payroll-checklist','payroll-vs-excel','what-is-hr-system']
ids=['13c0f923-3166-494d-95e1-e5494ecbfa8c','cc10a87d-b966-47e8-8090-bff9edff82cf','b8e2ba81-8a76-482e-8a12-cd7b904804d6','b5bb223b-1fbc-4bef-b58a-5c8806c12edd','6e3cfc8e-4f47-4031-8bc2-c36d757db861','80d8aa4e-8ecb-43b5-8fec-8adabd1798e0','372a3c19-81ac-46de-b371-ed89ba0edfa8','677690d8-5e4c-4518-ab97-2aa24ea741e0','bbc92da0-6dbc-4037-97a0-b1434ac32ee8','47bac370-f73c-4531-819c-28e85fcc9f63']
for slug,ident in zip(slugs,ids):
 dest=pathlib.Path('public/assets/img/blog-'+slug+'.webp')
 im=Image.open(base/('exec-'+ident+'.png'));im.save(dest,'WEBP',quality=85)
 p=pathlib.Path('src/pages/blog-'+slug+'.html');s=p.read_text(encoding='utf-8');raw=s.split('<!--META')[1].split('-->')[0];m=json.loads(raw)
 m['blog'].update(image='assets/img/'+dest.name,image_alt=m['h1'],image_w=im.width,image_h=im.height);m['ogimage']=m['blog']['image']
 p.write_text(s.replace(raw,'\n'+json.dumps(m,indent=2)+'\n',1),encoding='utf-8')
print('Assigned 10 unique generated images')
