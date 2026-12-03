import pathlib,json
for p in pathlib.Path('src/pages').glob('blog-*.html'):
 s=p.read_text(encoding='utf-8');raw=s.split('<!--META')[1].split('-->')[0];m=json.loads(raw)
 if 'blog' not in m:continue
 b=m['blog']; payroll='Payroll' in b['category'] or 'HR' in b['category']; b['image']='assets/img/blog-'+('payroll' if payroll else 'attendance')+'-new.png';b['image_alt']='HR professionals reviewing payroll in a Colombo office' if payroll else 'Employee using a fingerprint attendance terminal in a Colombo office';b['image_w']=1672;b['image_h']=941;m['ogimage']=b['image'];p.write_text(s.replace(raw,'\n'+json.dumps(m,indent=2)+'\n',1),encoding='utf-8')
