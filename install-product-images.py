import re
from pathlib import Path
from PIL import Image

base = Path('C:/Users/inzra/.codex/generated_images/01a23b42-bb6f-7c52-b478-df4bb5677dfc')
items = {
 'hikvision-ds-k1t320ewx':'fa01046b-b0c1-449b-9b1f-05514a458592',
 'hikvision-ds-k1t321efwx-b':'a99e07c9-7f0f-40e1-9435-f7fcb6f05f48',
 'hikvision-ds-k1t8005mfwx-b':'3d478151-d046-423a-ab1c-2cbe789e5f7c',
 'zkteco-k1000-pro':'2ad0bb90-b1ff-4b8e-894f-9d72b85f3a5a',
 'zkteco-k40-pro':'53c27870-e007-45c1-9934-9e4135a62c59',
 'zkteco-sensefp-m2':'7687a0c5-8352-4939-a26a-bc24a0b1673e',
}
sizes = {}
for name, ident in items.items():
 image = Image.open(base / f'exec-{ident}.png').convert('RGB')
 image.thumbnail((1400,1600))
 dest = Path('public/assets/img/products') / f'{name}-regenerated.webp'
 image.save(dest, 'WEBP', quality=90)
 sizes[name] = image.size
 print(dest)
for path in Path('src').rglob('*.html'):
 content = path.read_text(encoding='utf-8')
 updated = content
 for name, (width,height) in sizes.items():
  updated = updated.replace(f'products/{name}.webp',f'products/{name}-regenerated.webp')
  def dimensions(match):
   tag=match.group(0)
   tag=re.sub(r'width="\d+"',f'width="{width}"',tag)
   return re.sub(r'height="\d+"',f'height="{height}"',tag)
  updated=re.sub(r'<img\b[^>]*'+re.escape(name+'-regenerated.webp')+r'[^>]*>',dimensions,updated)
 if updated != content:
  path.write_text(updated,encoding='utf-8')
