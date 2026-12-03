from pathlib import Path
p=Path('src/pages/index.html')
s=p.read_text(encoding='utf-8')
s=s.replace('<section class="hero" aria-labelledby="hero-title">','''<section class="hero cinematic-hero" aria-labelledby="hero-title">
 <div class="cinematic-media" aria-hidden="true"><img src="{{root}}assets/img/blog-attendance-new.png" width="1672" height="941" alt="" fetchpriority="high"></div>''',1)
start=s.index('  <div class="hero-visual">')
end=s.index('\n </div>\n <div class="container">',start)
s=s[:start]+s[end:]
p.write_text(s,encoding='utf-8')
