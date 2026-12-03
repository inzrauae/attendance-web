from pathlib import Path
mark='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><title>AttendanceSystem.lk</title><defs><linearGradient id="o" x2="1" y2="1"><stop stop-color="#FFAD45"/><stop offset="1" stop-color="#FF6500"/></linearGradient></defs><rect x="3" y="3" width="58" height="58" rx="18" fill="url(#o)"/><g stroke="#111C30" stroke-width="3.4" stroke-linecap="round"><path d="M18 24a14 14 0 0 1 28 0M22 31v-5a10 10 0 0 1 20 0v5M27 39V27a5 5 0 0 1 10 0v7M32 28v16M18 31v6m5 5v4"/></g><path d="m38 43 5 5 10-12" stroke="white" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'''
folder=Path('public/assets/img')
(folder/'logo.svg').write_text(mark,encoding='utf-8')
inner=mark.split('</title>',1)[1].rsplit('</svg>',1)[0]
for suffix,color in [('', '#111C30'),('-light','#FFFFFF')]:
 logo='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 96"><title>AttendanceSystem.lk</title><g transform="translate(0 4) scale(1.4)">'+inner+'</g><text x="108" y="49" font-family="Arial,Helvetica,sans-serif" font-size="34" font-weight="700" letter-spacing="-1.2" fill="'+color+'">Attendance<tspan fill="#F58220">System</tspan><tspan font-size="27">.lk</tspan></text><text x="110" y="74" font-family="Arial,Helvetica,sans-serif" font-size="12" letter-spacing="2" fill="'+color+'">ATTENDANCE · HR · PAYROLL</text></svg>'
 (folder/('attendancesystem-logo'+suffix+'.svg')).write_text(logo,encoding='utf-8')
