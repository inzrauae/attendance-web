const fs = require('fs');
const path = require('path');
const icons = {
calendar:'<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="m8 15 3 3 5-5" stroke="#f87925"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 21v-2a6.5 6.5 0 0 1 13 0v2"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 21v-2a6 6 0 0 0-4-5.65" stroke="#f87925"/>',
chart:'<path d="M3 3v15a3 3 0 0 0 3 3h15"/><path d="M8 16v-4M13 16V8M18 16V5" stroke="#f87925"/>',
cloud:'<path d="M7 18a5 5 0 1 1 .7-9.95A6.5 6.5 0 0 1 20 10a4 4 0 0 1-1 7.87"/><path d="M12 21V12m-3 3 3-3 3 3" stroke="#f87925"/>',
shield:'<path d="m12 2 8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z"/><path d="m8 12 3 3 5-6" stroke="#f87925"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2" stroke="#f87925"/>',
money:'<rect x="2" y="5" width="20" height="14" rx="4"/><circle cx="12" cy="12" r="3" stroke="#f87925"/><path d="M6 12h.01M18 12h.01"/>',
mobile:'<rect x="6" y="2" width="12" height="20" rx="3.5"/><path d="M10 5h4M11 19h2"/><path d="m9 12 2 2 4-4" stroke="#f87925"/>',
lock:'<rect x="4" y="10" width="16" height="12" rx="4"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/><path d="M12 15v3" stroke="#f87925"/>',
plug:'<path d="M6 8h12v4a6 6 0 0 1-12 0zM9 8V3M15 8V3"/><path d="M12 18v4" stroke="#f87925"/>',
sync:'<path d="M20 8a8.5 8.5 0 0 0-14-3L3 8m0-5v5h5"/><path d="M4 16a8.5 8.5 0 0 0 14 3l3-3m0 5v-5h-5" stroke="#f87925"/>',
file:'<path d="M14 2H7a3 3 0 0 0-3 3v14a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V8zM14 2v6h6"/><path d="M8 13h8M8 17h5" stroke="#f87925"/>',
fingerprint:'<path d="M4 10a8 8 0 0 1 16 0M2 14v-2M22 14v-2M7 21c2-3 2-6 2-9a3 3 0 0 1 6 0c0 4-.5 7-2 10"/><path d="M5 17c1-2 1-3 1-5a6 6 0 0 1 12 0c0 3 0 5-1 8M12 12c0 3-.2 5-1 7" stroke="#f87925"/>'
};
const dir='public/assets/icons';fs.mkdirSync(dir,{recursive:true});
const attrs='viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
for(const [name,body] of Object.entries(icons))fs.writeFileSync(`${dir}/${name}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${body}</svg>\n`);
function update(file){let s=fs.readFileSync(file,'utf8');for(const [name,body] of Object.entries(icons)){const re=new RegExp('<symbol id="i-'+name+'"[^>]*>[\\s\\S]*?</symbol>','g');s=s.replace(re,`<symbol id="i-${name}" ${attrs}>${body}</symbol>`)}fs.writeFileSync(file,s)}
update('src/layout.html');
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(p.endsWith('.html'))update(p)}}walk('public');
console.log(`Updated 13 shared icons and exported standalone SVG assets to ${dir}.`);
