import json
from pathlib import Path
from PIL import Image

source = Path('C:/Users/inzra/.codex/generated_images/01a23b42-bb6f-7c52-b478-df4bb5677dfc')
items = [
    ('access-control', 'd8362501-895b-43ce-9ec7-cd487590bd2c', 'Employee tapping an access card beside a secured glass office door'),
    ('leave-policy', '12ba798c-6f06-4994-95e2-1e24580dc3f5', 'HR manager explaining a leave policy beside a leave calendar'),
    ('small-business-payroll', '40db8cec-e0ce-42c8-b4d8-886ce1eedca1', 'Small business owner and bookkeeper reviewing payroll in a retail shop'),
    ('attendance-sheet-excel', 'c1ff90c6-2caf-4c7e-b8f1-f4e76d2db692', 'Office administrator reviewing an attendance spreadsheet beside a paper register'),
    ('payslip-format', 'c2ae336d-0ed8-4e9f-921e-64c7aa0074fe', 'Employee reviewing a structured payslip with an HR professional'),
    ('salary-calculation', '65846d5c-a91b-4344-816d-a25c4b48f25a', 'Accountant calculating take-home salary with an income and deductions chart'),
    ('biometric-data-privacy', '664b1aed-5743-42db-9ca5-26f1e69c01e7', 'Security officer reviewing protected employee records beside a biometric terminal'),
    ('fingerprint-system-cost', '5b6b2651-ce5c-45fa-ada0-580e6371cee0', 'Fingerprint terminal, installation equipment and budget worksheet on an office desk'),
    ('how-fingerprint-attendance-works', '01b61e92-a014-4324-a217-c189ae22d77a', 'Finger on an optical attendance scanner with a fingerprint match shown on screen'),
    ('hr-system-questions', '0bebec77-2716-4c51-910e-20312243d28d', 'HR director discussing a software checklist with a consultant'),
    ('overtime-calculation', '28babb6d-7297-43bc-a8f6-d246e5dae957', 'Payroll specialist calculating overtime beside a timesheet and desk clock'),
    ('payroll-software-features', 'aced5c12-69fb-41b7-ad66-64ef9e10fcd0', 'Payroll manager reviewing a checklist beside a payroll features dashboard'),
]
for slug, image_id, alt in items:
    asset = Path('public/assets/img') / f'blog-{slug}.webp'
    image = Image.open(source / f'exec-{image_id}.png')
    image.save(asset, 'WEBP', quality=85)
    page = Path('src/pages') / f'blog-{slug}.html'
    content = page.read_text(encoding='utf-8')
    raw = content.split('<!--META', 1)[1].split('-->', 1)[0]
    meta = json.loads(raw)
    meta['blog'].update(image=f'assets/img/{asset.name}', image_alt=alt,
                        image_w=image.width, image_h=image.height)
    meta['ogimage'] = meta['blog']['image']
    page.write_text(content.replace(raw, '\n' + json.dumps(meta, ensure_ascii=False, indent=2) + '\n', 1), encoding='utf-8')
    print(asset)
