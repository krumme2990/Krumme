const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs');
(async()=>{const D=JSON.parse(fs.readFileSync(__dirname+'/lines.json')),out=process.argv[2],stills=process.argv[3];
const open=async b=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+__dirname+'/film.html');await p.evaluate(d=>{D=d},D);await p.evaluate(()=>document.fonts.ready);return p};
const shot=(p,t)=>p.evaluate(t=>{render(t);return c.toDataURL('image/jpeg',.93)},t).then(u=>Buffer.from(u.split(',')[1],'base64'));
const b=await chromium.launch();
if(stills){const p=await open(b);let i=0;for(const t of stills.split(','))fs.writeFileSync(`${out}/s${String(i++).padStart(2,'0')}.jpg`,await shot(p,+t));return b.close()}
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-c:v','libx264','-crf','19','-preset','medium','-pix_fmt','yuv420p',out],{stdio:['pipe','inherit','inherit']});
const ps=await Promise.all([0,1,2,3].map(()=>open(b))),N=D.dur*30;
const A=+(process.argv[4]||0)*30,Z=process.argv[5]?+process.argv[5]*30:N; // valgfrit udsnit i sekunder
for(let i=A;i<Z;i+=4){const r=await Promise.all(ps.map((p,k)=>i+k<Z?shot(p,(i+k)/30):null));for(const x of r)if(x&&!ff.stdin.write(x))await new Promise(r=>ff.stdin.once('drain',r))}
ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close()})();
