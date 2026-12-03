const fs=require('fs');
fs.copyFileSync('C:/Users/inzra/.codex/generated_images/01a2219b-9b54-7cd0-b50a-d2066b48b838/exec-a82e9f4f-1281-432c-ac4a-28f88180af7a.png','public/assets/img/colombo-workplace.png');
const hero=`<section class="hero lk-hero" aria-labelledby="hero-title">
 <div class="container hero-grid">
  <div class="hero-copy">
   <span class="lk-eyebrow"><svg width="18" height="18" aria-hidden="true"><use href="#i-globe"/></svg> LOCAL EXPERTISE. CONNECTED WORKPLACES.</span>
   <h1 id="hero-title">Great teams.<br>Less paperwork.<br><span class="accent">Made for Sri Lanka.</span></h1>
   <p class="lead">Bring your people, attendance and payroll together. From a shop in Galle to a growing team in Colombo, make every working day run smoother.</p>
   <div class="hero-actions">
    <a class="btn btn-primary" href="{{root}}contact/">Book your free demo</a>
    <a class="btn btn-ghost" href="{{root}}attendance-management-system/">Explore the platform</a>
   </div>
   <div class="lk-benefits"><span><svg aria-hidden="true"><use href="#i-check"/></svg>EPF &amp; ETF payroll</span><span><svg aria-hidden="true"><use href="#i-check"/></svg>Island-wide installation</span><span><svg aria-hidden="true"><use href="#i-check"/></svg>Local support</span></div>
  </div>
  <div class="hero-visual lk-visual">
   <div class="lk-location"><svg aria-hidden="true"><use href="#i-building"/></svg> Built around your working day <span>Colombo, Sri Lanka</span></div>
   <div class="frame"><img src="{{root}}assets/img/colombo-workplace.png" width="1536" height="1024" fetchpriority="high" alt="Sri Lankan colleagues working together in a sunlit Colombo office with a biometric attendance terminal"></div>
   <div class="lk-attendance"><span class="lk-icon"><svg aria-hidden="true"><use href="#i-fingerprint"/></svg></span><div><small>ATTENDANCE, SIMPLIFIED</small><strong>One check-in. Everything connected.</strong><span>Device &middot; Attendance &middot; Payroll</span></div></div>
   <div class="lk-payroll"><svg aria-hidden="true"><use href="#i-shield"/></svg><span>Built for local payroll<strong>EPF + ETF + APIT</strong></span></div>
  </div>
 </div>
 <div class="container lk-bottom"><span>ONE PLATFORM FOR YOUR PEOPLE</span><div><svg aria-hidden="true"><use href="#i-fingerprint"/></svg> Smart attendance</div><div><svg aria-hidden="true"><use href="#i-users"/></svg> People &amp; leave</div><div><svg aria-hidden="true"><use href="#i-money"/></svg> Connected payroll</div><a href="{{root}}fingerprint-machine-sri-lanka/">Explore biometric devices</a></div>
</section>`;
for(const file of ['src/pages/index.html','public/index.html']){let s=fs.readFileSync(file,'utf8');s=s.replace(/<section class="hero">[\s\S]*?<\/section>/,file.startsWith('public')?hero.replaceAll('{{root}}','./'):hero);s=s.replace(/assets\/img\/attendance-system-sri-lanka-hero.webp/g,'assets/img/colombo-workplace.png');fs.writeFileSync(file,s)}
fs.appendFileSync('public/assets/css/style.css',`
/* Sri Lankan workplace hero */
.lk-hero{padding:76px 0 0;position:relative;background:radial-gradient(ellipse at 85% 30%,#263a3b 0,transparent 50%),radial-gradient(ellipse at 0 0,#18243c,transparent 55%),#080e1b;overflow:hidden}
.lk-hero .hero-grid{grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:60px;padding-bottom:76px;align-items:center}
.lk-eyebrow{display:inline-flex;align-items:center;gap:10px;color:#f9b778;font-size:.72rem;letter-spacing:.14em;font-weight:600;margin-bottom:26px}.lk-eyebrow svg{color:#ff9a3d;flex:none}
.lk-hero h1{font-size:clamp(2.8rem,4.4vw,4.35rem);line-height:1.07;letter-spacing:-.045em;max-width:none;margin-bottom:24px}.lk-hero h1 .accent{display:inline;background:linear-gradient(100deg,#ff9b4c,#ffd29a);background-clip:text;-webkit-background-clip:text;color:transparent}
.lk-hero .lead{font-size:1.06rem;line-height:1.85;max-width:470px;color:#b9c5d4;margin-bottom:30px}.lk-hero .btn{min-height:52px;border-radius:9px;font-size:.94rem}.lk-hero .hero-actions{gap:12px}
.lk-benefits{display:flex;gap:12px 18px;flex-wrap:wrap;margin-top:26px;color:#b9c5d4;font-size:.79rem}.lk-benefits span{display:inline-flex;align-items:center;gap:6px}.lk-benefits svg{width:14px;height:14px;color:#ffad65}
.lk-visual{padding-top:34px;margin-bottom:20px}.lk-visual .frame{padding:0;border-radius:24px;overflow:hidden;border:1px solid #ffffff24;transform:rotate(1.5deg);box-shadow:0 35px 80px #0005}.lk-visual .frame img{width:100%;height:440px;object-fit:cover;object-position:center;border-radius:0;content:normal;mask-image:none;-webkit-mask-image:none}
.lk-location{position:absolute;top:-9px;left:8px;display:flex;align-items:center;gap:8px;color:#d2dbe4;font-size:.75rem}.lk-location svg{width:15px;height:15px;color:#ffb778}.lk-location>span{color:#8395a6;margin-left:8px}
.lk-attendance{position:absolute;bottom:-30px;left:-28px;right:50px;padding:21px;display:flex;align-items:center;gap:15px;background:#f9fbfc;color:#172339;border-radius:16px;box-shadow:0 20px 50px #0004;border:1px solid #fff}.lk-icon{width:48px;height:48px;flex:none;border-radius:13px;display:grid;place-items:center;background:#fff0e1;color:#c85b0c}.lk-icon svg{width:29px;height:29px}.lk-attendance small{display:block;letter-spacing:.12em;font-size:.6rem;color:#788391}.lk-attendance strong{display:block;font-size:.96rem;margin:4px 0}.lk-attendance div>span{font-size:.74rem;color:#667587}
.lk-payroll{position:absolute;right:-18px;top:75px;display:flex;align-items:center;gap:10px;padding:14px 17px;background:#101f29eb;border:1px solid #ffffff30;border-radius:13px;box-shadow:0 12px 32px #0003;backdrop-filter:blur(12px)}.lk-payroll>svg{width:27px;height:27px;color:#8bd6b3}.lk-payroll span{font-size:.68rem;color:#b8c9c9}.lk-payroll strong{display:block;font-size:.86rem;color:#fff;margin-top:3px}
.lk-bottom{display:flex;align-items:center;gap:30px;border-top:1px solid #ffffff14;padding-top:26px;padding-bottom:26px;color:#d1dae6;font-size:.83rem}.lk-bottom>span{font-size:.64rem;letter-spacing:.1em;color:#8393a9;max-width:125px}.lk-bottom>div{display:flex;align-items:center;gap:9px}.lk-bottom svg{width:20px;height:20px;color:#ffb36f}.lk-bottom a{margin-left:auto;color:#e9bb91;text-underline-offset:5px;font-size:.8rem}
@media(min-width:1500px){.lk-hero .hero-grid{gap:80px}}
@media(max-width:1100px){.lk-hero .hero-grid{gap:32px}.lk-location>span{display:none}.lk-payroll{right:5px}.lk-bottom{gap:20px}.lk-bottom a{display:none}.lk-attendance{left:-10px;right:15px;padding:17px}}
@media(max-width:960px){.lk-hero{padding-top:48px}.lk-hero .hero-grid{grid-template-columns:1fr;gap:46px;padding-bottom:66px}.lk-hero h1{font-size:clamp(2.7rem,7vw,4.6rem)}.lk-hero .lead{max-width:600px}.lk-visual{width:100%;max-width:650px;margin:0 auto 20px}.lk-visual .frame img{height:440px}.lk-bottom{flex-wrap:wrap;justify-content:center}.lk-bottom>span{max-width:none;width:100%;text-align:center}.lk-attendance{right:60px}}
@media(max-width:600px){.lk-eyebrow{font-size:.6rem;letter-spacing:.08em}.lk-hero h1{font-size:clamp(2.45rem,9vw,3.6rem)}.lk-hero .lead{font-size:1rem}.lk-benefits{font-size:.74rem}.lk-visual .frame img{height:330px}.lk-location{font-size:.66rem}.lk-attendance{position:relative;left:auto;right:auto;bottom:auto;margin:-30px 12px 0;padding:14px;gap:10px}.lk-attendance strong{font-size:.8rem}.lk-attendance small{font-size:.55rem}.lk-payroll{top:50px;right:-5px;padding:10px}.lk-payroll strong{font-size:.74rem}.lk-bottom{gap:18px;font-size:.72rem}.lk-bottom svg{width:17px;height:17px}.lk-hero .hero-grid{padding-bottom:42px}.lk-visual{margin-bottom:0}}
`);
console.log('Updated homepage source, rendered homepage, hero styles and generated image.');
