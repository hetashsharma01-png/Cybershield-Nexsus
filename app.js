(function(){
  var $=function(id){return document.getElementById(id)};
  function store(k,v){try{if(v===undefined){return localStorage.getItem(k)}localStorage.setItem(k,v)}catch(e){return null}}
  function copy(text,btn){
    var old=btn.textContent;
    function done(ok){btn.textContent=ok?'Copied':'Press and hold to copy';setTimeout(function(){btn.textContent=old},1400)}
    try{navigator.clipboard.writeText(text).then(function(){done(true)},function(){fallback()})}catch(e){fallback()}
    function fallback(){
      var r=document.createRange(), el=btn.closest('.card').querySelector('.gen');
      if(el){r.selectNodeContents(el);var s=getSelection();s.removeAllRanges();s.addRange(r)}
      done(false);
    }
  }
  function li(cls,mark,text){
    var l=document.createElement('li'),c=document.createElement('span'),t=document.createElement('span');
    c.className='chip '+cls;c.textContent=mark;t.textContent=text;l.appendChild(c);l.appendChild(t);return l;
  }

  /* ---------- Router ---------- */
  var views=['home','learn','labs','workspace','progress','ai','tools','password','links','hash','quiz','tests','login'];
  function route(){
    var h=(location.hash||'#home').slice(1);
    if(views.indexOf(h)<0)h='home';
    document.querySelectorAll('[data-view]').forEach(function(s){s.hidden=s.getAttribute('data-view')!==h});
    document.querySelectorAll('.nav a').forEach(function(a){
      if(a.getAttribute('href')==='#'+(['password','links','hash','quiz'].indexOf(h)>=0?'tools':h))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    window.scrollTo(0,0);
  }
  window.addEventListener('hashchange',route);

  /* ---------- Home: habits checklist ---------- */
  var habits=[
    ['Use a password manager','Stores a unique password for every account.',3],
    ['Turn on two-step login for your email','Email resets every other account, so protect it first.',3],
    ['Use an authenticator app or passkey','Safer than codes sent by SMS, which can be intercepted or SIM-swapped.',2],
    ['Keep phone and computer on auto-update','Most attacks use bugs that already have a fix.',2],
    ['Lock your screen with a PIN or biometric','Covers you if the device is lost or stolen.',2],
    ['Back up important files in two places','One copy offline or in a separate cloud. Protects against ransomware.',2],
    ['Keep recovery email and phone current','Lets you get back in if an account is taken over.',1],
    ['Check if your email appeared in a breach','Look it up at haveibeenpwned.com, then change affected passwords.',1],
    ['Avoid sensitive logins on public Wi-Fi','Use mobile data or a trusted VPN for banking and email.',1],
    ['Review which apps can access your accounts','Remove old connected apps and browser extensions.',1]
  ];
  var tips=[
    'Never read a one-time code to anyone who calls you. Real banks and support teams never ask for it.',
    'Before you click, press and hold a link to preview where it goes. Look at the domain right before the first single slash.',
    'A long passphrase of four or more random words beats a short, complicated password.',
    'Urgency is the scammer\'s main tool. If a message says "within 24 hours", slow down and verify.',
    'Reuse is the biggest password risk. One breach of a small site can unlock your bank if the password matches.',
    'Turn on login alerts. Early warning of a stranger signing in gives you time to change the password.',
    'Updates feel like a chore, but each one closes holes attackers already know about.'
  ];
  var saved={};
  try{saved=JSON.parse(store('cs_habits')||'{}')||{}}catch(e){saved={}}
  var todo=$('todo');
  habits.forEach(function(h,i){
    var lab=document.createElement('label'),cb=document.createElement('input'),t=document.createElement('span');
    cb.type='checkbox';cb.id='habit'+i;cb.checked=!!saved[i];
    t.className='t';
    var a=document.createElement('span');a.textContent=h[0];
    var b=document.createElement('span');b.className='muted small';b.textContent=h[1];
    t.appendChild(a);t.appendChild(b);lab.appendChild(cb);lab.appendChild(t);todo.appendChild(lab);
    cb.addEventListener('change',function(){saved[i]=cb.checked;store('cs_habits',JSON.stringify(saved));renderScore()});
  });
  function renderScore(){
    var total=0,got=0,n=0;
    habits.forEach(function(h,i){total+=h[2];if(saved[i]){got+=h[2];n++}});
    var pct=Math.round(got/total*100);
    var grade=pct>=85?'Well protected':pct>=60?'Solid foundation':pct>=30?'Gaps to close':'Getting started';
    var col=pct>=60?'var(--good)':pct>=30?'var(--warn)':'var(--bad)';
    $('scoreNum').textContent=pct;
    $('ringArc').style.stroke=col;
    $('ringArc').setAttribute('stroke-dashoffset',(276.46*(1-pct/100)).toFixed(2));
    $('scoreGrade').textContent=grade;
    var next=null;for(var i=0;i<habits.length;i++){if(!saved[i]){next=habits[i][0];break}}
    $('scoreSub').textContent=n+' of '+habits.length+' habits done.'+(next?' Next: '+next+'.':' Nice work.');
  }
  $('tip').textContent=tips[Math.floor(Date.now()/86400000)%tips.length];
  renderScore();

  /* ---------- Password lab ---------- */
  var COMMON=['password','passw0rd','123456','12345678','123456789','qwerty','qwertyuiop','abc123','letmein','welcome','admin','login','iloveyou','monkey','dragon','football','baseball','master','sunshine','princess','shadow','superman','michael','trustno1','whatever','freedom','hello','secret','india123','cricket','krishna','ganesh','password1','changeme','default','test','guest','user','root','pass'];
  function analyze(pw){
    var len=pw.length,pool=0;
    var has={l:/[a-z]/.test(pw),u:/[A-Z]/.test(pw),d:/\d/.test(pw),s:/[^A-Za-z0-9]/.test(pw)};
    if(has.l)pool+=26;if(has.u)pool+=26;if(has.d)pool+=10;if(has.s)pool+=33;
    var rep=0,seq=0,i;
    for(i=1;i<len;i++)if(pw[i]===pw[i-1])rep++;
    for(i=2;i<len;i++){var a=pw.charCodeAt(i-2),b=pw.charCodeAt(i-1),c=pw.charCodeAt(i);if((b-a===1&&c-b===1)||(a-b===1&&b-c===1))seq++}
    var low=pw.toLowerCase();
    var walk=['qwerty','asdf','zxcv','qazwsx','1qaz','azerty','qwertz','1234','0987','poiuy'].some(function(w){return low.indexOf(w)>=0});
    var year=/(19|20)\d{2}/.test(pw);
    var norm=low.replace(/[@4]/g,'a').replace(/3/g,'e').replace(/[1!|]/g,'i').replace(/0/g,'o').replace(/[$5]/g,'s').replace(/7/g,'t');
    var common=COMMON.some(function(c){return norm===c||low===c||(c.length>=5&&norm.indexOf(c)>=0&&c.length/len>=0.6)});
    var eff=Math.max(0,len-rep-seq-(walk?4:0)-(year?2:0));
    var bits=pool?eff*Math.log2(pool):0;
    if(common)bits=Math.min(bits,12);
    return {len:len,pool:pool,has:has,rep:rep,seq:seq,walk:walk,year:year,common:common,bits:bits};
  }
  function fmtTime(bits){
    if(bits<=0)return 'n/a';
    var s=Math.pow(2,bits)/2/1e10;
    if(s<1)return 'Instantly';
    var u=[[60,'seconds'],[60,'minutes'],[24,'hours'],[365,'days']],v=s;
    if(v<60)return Math.round(v)+' seconds';
    v/=60;if(v<60)return Math.round(v)+' minutes';
    v/=60;if(v<24)return Math.round(v)+' hours';
    v/=24;if(v<365)return Math.round(v)+' days';
    v/=365;
    if(v<1e3)return Math.round(v).toLocaleString()+' years';
    if(v<1e6)return Math.round(v/1e3).toLocaleString()+' thousand years';
    if(v<1e9)return Math.round(v/1e6).toLocaleString()+' million years';
    if(v<1e12)return Math.round(v/1e9).toLocaleString()+' billion years';
    return 'Longer than the universe';
  }
  function renderPw(){
    var pw=$('pw').value,a=analyze(pw);
    var score=a.len===0?-1:a.bits<28?0:a.bits<40?1:a.bits<60?2:a.bits<80?3:4;
    var names=['Very weak','Weak','Fair','Strong','Excellent'],cls=['bad','bad','warn','good','good'];
    $('pwLabel').textContent=score<0?'Waiting for input':names[score];
    $('pwTag').textContent=score<0?'No score':(score+1>4?4:score)+'/4 · '+Math.round(a.bits)+' bits';
    $('pwTag').className='tag '+(score<0?'none':cls[score]);
    $('pwMeter').querySelectorAll('i').forEach(function(b,i){
      b.style.background=score>=0&&i<=Math.max(score-1,0)&&score>0?'var(--'+(score<=1?'bad':score===2?'warn':'good')+')':(score===0&&i===0?'var(--bad)':'var(--surface2)');
    });
    $('stLen').textContent=a.len;
    $('stBits').textContent=Math.round(a.bits)+' bits';
    $('stPool').textContent=a.pool;
    $('stTime').textContent=a.len?fmtTime(a.bits):'n/a';
    var ul=$('pwChecks');ul.textContent='';
    if(!a.len)return;
    function add(ok,pass,fail){ul.appendChild(ok?li('good','✓',pass):li('bad','✕',fail))}
    add(a.len>=12,'At least 12 characters','Shorter than 12 characters. Length matters most.');
    add(a.len>=16,'16+ characters, resists offline attacks','Aim for 16 or more characters.');
    var kinds=(a.has.l?1:0)+(a.has.u?1:0)+(a.has.d?1:0)+(a.has.s?1:0);
    add(kinds>=3,'Mixes '+kinds+' character types','Mix upper, lower, numbers and symbols.');
    add(!a.common,'Not a well-known password','Matches a very common password pattern.');
    add(!a.walk&&a.seq===0,'No keyboard rows or counting runs','Contains runs like qwerty, 1234 or abc.');
    add(a.rep===0,'No repeated characters in a row','Repeated characters like aaa add little strength.');
    add(!a.year,'No birth-year style numbers','Contains a year such as 1998 or 2024. Easy to guess.');
  }
  $('pw').addEventListener('input',renderPw);
  $('pwShow').addEventListener('click',function(){
    var show=$('pw').type==='password';$('pw').type=show?'text':'password';
    this.textContent=show?'Hide':'Show';this.setAttribute('aria-pressed',show);
  });
  renderPw();

  function rnd(n){
    var max=Math.floor(4294967296/n)*n,arr=new Uint32Array(1),x;
    do{crypto.getRandomValues(arr);x=arr[0]}while(x>=max);
    return x%n;
  }
  function gen(){
    var amb=$('gAmb').checked,sets=[];
    function clean(s){return amb?s.replace(/[0OIl1|]/g,''):s}
    if($('gLower').checked)sets.push(clean('abcdefghijklmnopqrstuvwxyz'));
    if($('gUpper').checked)sets.push(clean('ABCDEFGHIJKLMNOPQRSTUVWXYZ'));
    if($('gDigit').checked)sets.push(clean('0123456789'));
    if($('gSym').checked)sets.push('!@#$%^&*()-_=+[]{};:,.?');
    if(!sets.length){$('gLower').checked=true;sets.push(clean('abcdefghijklmnopqrstuvwxyz'))}
    var all=sets.join(''),len=+$('genLen').value,out;
    do{out='';for(var i=0;i<len;i++)out+=all[rnd(all.length)]}
    while(!sets.every(function(s){return out.split('').some(function(c){return s.indexOf(c)>=0})}));
    $('genOut').textContent=out;
    $('genBits').textContent=Math.round(len*Math.log2(all.length))+' bits · '+fmtTime(len*Math.log2(all.length))+' to crack';
  }
  $('genLen').addEventListener('input',function(){$('genLenV').textContent=this.value;gen()});
  ['gLower','gUpper','gDigit','gSym','gAmb'].forEach(function(id){$(id).addEventListener('change',gen)});
  $('genBtn').addEventListener('click',gen);
  $('genCopy').addEventListener('click',function(){copy($('genOut').textContent,this)});
  $('genTest').addEventListener('click',function(){$('pw').value=$('genOut').textContent;renderPw();window.scrollTo(0,0)});
  gen();

  /* ---------- Link checker ---------- */
  var BRANDS=['paypal','google','microsoft','apple','amazon','netflix','facebook','instagram','whatsapp','sbi','hdfc','icici','axis','paytm','phonepe','gpay','irs','dhl','fedex','binance','coinbase','linkedin','dropbox','adobe','outlook','office365','onedrive','chase','wellsfargo'];
  var SHORT=['bit.ly','tinyurl.com','t.co','goo.gl','is.gd','ow.ly','buff.ly','rebrand.ly','cutt.ly','shorturl.at','tiny.cc'];
  var BADTLD=['zip','mov','top','xyz','click','country','gq','tk','ml','ga','cf','work','support','loan','kim','men','icu','rest','cam','monster'];
  var SLD=['co','com','org','net','gov','ac','edu'];
  var WORDS=['login','signin','verify','update','secure','account','suspend','confirm','password','otp','wallet','claim','prize','bonus','kyc','unlock','recover'];
  function registrable(host){
    var p=host.split('.');if(p.length<=2)return p.join('.');
    var last=p[p.length-1],sec=p[p.length-2];
    if(last.length===2&&SLD.indexOf(sec)>=0)return p.slice(-3).join('.');
    return p.slice(-2).join('.');
  }
  function checkUrl(raw){
    raw=raw.trim();
    var u,fl=[],risk=0;
    function flag(sev,pts,text){fl.push({sev:sev,text:text});risk+=pts}
    if(!raw)return null;
    try{u=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)?raw:'https://'+raw)}catch(e){return {error:true}}
    var host=u.hostname.toLowerCase(),full=u.href,reg=registrable(host),label=reg.split('.')[0];
    if(u.protocol==='http:')flag('warn',10,'Not encrypted (http). Never enter a password or card number here.');
    if(/^\d{1,3}(\.\d{1,3}){3}$/.test(host)||/^\[/.test(host))flag('bad',30,'Uses a raw IP address instead of a domain name.');
    if(u.username||/@/.test(raw.split('?')[0].replace(/^[a-z]+:\/\//i,'').split('/')[0]))flag('bad',30,'Contains "@", which can hide the real destination.');
    if(host.indexOf('xn--')>=0||/[^\x00-\x7f]/.test(raw))flag('bad',30,'Uses look-alike (international) characters that can imitate a trusted name.');
    var depth=host.split('.').length-2;
    if(depth>=3)flag('warn',15,'Has '+depth+' subdomain levels. Attackers stack names to bury the real domain.');
    var tld=host.split('.').pop();
    if(BADTLD.indexOf(tld)>=0)flag('warn',15,'Ends in .'+tld+', a domain type often abused for scams.');
    if(SHORT.indexOf(host)>=0)flag('warn',20,'Link shortener. The final destination is hidden until opened.');
    if((host.match(/-/g)||[]).length>=3)flag('warn',12,'Many hyphens in the domain, a common trick in fake sites.');
    if(u.port&&u.port!=='80'&&u.port!=='443')flag('warn',10,'Unusual port number ('+u.port+').');
    var brandHit=null;
    BRANDS.forEach(function(b){if(!brandHit&&host.indexOf(b)>=0&&label!==b)brandHit=b});
    if(brandHit)flag('bad',35,'Mentions "'+brandHit+'" but the site belongs to '+reg+'.');
    var lk=label.replace(/0/g,'o').replace(/1/g,'l').replace(/3/g,'e').replace(/5/g,'s').replace(/rn/g,'m').replace(/vv/g,'w');
    BRANDS.forEach(function(b){if(lk===b&&label!==b)flag('bad',40,'"'+label+'" is a look-alike spelling of "'+b+'".')});
    var wl=WORDS.filter(function(w){return (host+u.pathname+u.search).toLowerCase().indexOf(w)>=0});
    if(wl.length)flag('warn',Math.min(wl.length*5,12),'Pressure or account words in the address: '+wl.slice(0,4).join(', ')+'.');
    if(full.length>100)flag('warn',8,'Very long address ('+full.length+' characters).');
    if(!fl.length)fl.push({sev:'good',text:'No common phishing patterns found in the address.'});
    return {host:host,reg:reg,risk:risk,flags:fl};
  }
  function renderUrl(){
    var r=checkUrl($('url').value);
    if(!r)return;
    var box=$('urlResult');box.hidden=false;
    var ul=$('urlFlags');ul.textContent='';
    if(r.error){
      $('urlVerdict').textContent='Not a valid link';$('urlTag').textContent='Check format';$('urlTag').className='tag warn';
      $('urlHost').textContent='n/a';ul.appendChild(li('warn','!','This does not parse as a web address. Copy the whole link including the domain.'));return;
    }
    var lvl=r.risk>=40?['High risk','bad']:r.risk>=15?['Be careful','warn']:['Looks normal','good'];
    $('urlVerdict').textContent=lvl[0];$('urlTag').textContent='Risk '+Math.min(r.risk,100)+'/100';$('urlTag').className='tag '+lvl[1];
    $('urlHost').textContent=r.host;
    r.flags.forEach(function(f){ul.appendChild(f.sev==='good'?li('good','✓',f.text):li(f.sev,f.sev==='bad'?'✕':'!',f.text))});
  }
  $('urlGo').addEventListener('click',renderUrl);
  $('urlSample1').addEventListener('click',function(){$('url').value='http://paypa1-secure.account-verify.example.top/login?update=password';renderUrl()});
  $('urlSample2').addEventListener('click',function(){$('url').value='https://www.wikipedia.org/wiki/Phishing';renderUrl()});

  /* ---------- Hash tool ---------- */
  var hashVal='',hashFile=null,hashToken=0;
  async function digest(algo,buf){
    var h=await crypto.subtle.digest(algo,buf);
    return Array.from(new Uint8Array(h)).map(function(b){return b.toString(16).padStart(2,'0')}).join('');
  }
  async function doHash(){
    var tok=++hashToken,algo=$('hAlgo').value;
    try{
      var buf;
      if(hashFile){
        $('hSrc').textContent='File: '+hashFile.name+' ('+(hashFile.size/1024).toFixed(1)+' KB)';
        buf=await hashFile.arrayBuffer();
      }else{
        $('hSrc').textContent='Hashing the text above ('+new TextEncoder().encode($('hText').value).length+' bytes, UTF-8)';
        buf=new TextEncoder().encode($('hText').value);
      }
      var v=await digest(algo,buf);
      if(tok!==hashToken)return;
      hashVal=v;$('hOut').textContent=v;compare();
    }catch(e){$('hOut').textContent='Could not compute a hash in this browser.'}
  }
  function compare(){
    var exp=$('hCmp').value.trim().toLowerCase().replace(/\s+/g,'');
    var res=$('hRes'),tag=$('hTag');
    if(!exp||!hashVal){res.textContent='Nothing to compare';tag.textContent='Waiting';tag.className='tag none';return}
    if(exp===hashVal){res.textContent='Match';tag.textContent='Identical';tag.className='tag good'}
    else{res.textContent='Does not match';tag.textContent='Do not trust';tag.className='tag bad'}
  }
  $('hText').addEventListener('input',function(){hashFile=null;$('hFile').value='';doHash()});
  $('hAlgo').addEventListener('change',doHash);
  $('hFile').addEventListener('change',function(){hashFile=this.files[0]||null;doHash()});
  $('hCmp').addEventListener('input',compare);
  $('hCopy').addEventListener('click',function(){copy(hashVal,this)});
  doHash();

  /* ---------- Quiz ---------- */
  var Q=[
    {ch:'SMS',from:'VM-SBIINF',body:'Dear customer, your account will be BLOCKED today. Update your PAN immediately to avoid suspension: http://sbi-kyc-update.top/verify',phish:true,why:'Threat of blocking, a deadline, and a link on a .top domain that is not sbi.co.in. Banks do not ask for KYC through a link in a text.'},
    {ch:'Email',from:'IT Helpdesk <it-support@mail-quota.co>',body:'Your mailbox is 98% full. Sign in now to keep receiving email or your account will be deactivated.\n\n[Keep my mailbox]',phish:true,why:'The sender domain is not your company, the message creates urgency, and the button leads to a fake sign-in page. Report it to your real IT team.'},
    {ch:'SMS',from:'ACMEBK',body:'482915 is your one-time password to log in to Acme Bank. Valid for 5 minutes. Do not share it with anyone, including bank staff.',phish:false,why:'No link, no request for action, and it matches a login you started. If you did not try to log in, change your password right away because someone else may have your credentials.'},
    {ch:'Email',from:'Delivery Notice <track@parcel-redeliver.info>',body:'Your parcel could not be delivered. Pay a small redelivery fee of 29 within 12 hours.\n\nhttps://parcel-redeliver.info/pay',phish:true,why:'Surprise parcel, small fee, short deadline and an unknown domain. The goal is to capture your card details.'},
    {ch:'Email',from:'Rahul (your manager)',body:'Hi, I am in a meeting and cannot take calls. Need you to buy 5 gift cards for a client today and send me the codes. Will reimburse you. Keep this between us.',phish:true,why:'Classic impersonation scam. Gift card requests, secrecy and urgency are the signature. Confirm by calling the person on a known number.'},
    {ch:'Notification',from:'Account alerts',body:'New sign-in to your account from Chrome on Windows, Mumbai. If this was you, no action is needed. If not, open the app and go to Security settings to review devices.',phish:false,why:'It does not ask you to click a link or share anything, and it points you to the app you already have. Opening the app yourself is the right way to verify.'}
  ];
  var qi=0,qs=0,qa=null;
  function renderQuiz(){
    var c=$('quizCard');c.textContent='';
    function el(t,cls,txt){var e=document.createElement(t);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
    if(qi>=Q.length){
      c.appendChild(el('span','label','Result'));
      c.appendChild(el('h2','',qs+' of '+Q.length+' correct'));
      c.appendChild(el('p','muted',qs===Q.length?'Sharp eyes. Keep checking the sender and the link before acting.':qs>=4?'Good instincts. Review the messages you missed.':'Scammers are good at this. Run the quiz again and watch for urgency and mismatched domains.'));
      var b=el('button','btn primary','Play again');b.type='button';
      b.addEventListener('click',function(){qi=0;qs=0;qa=null;renderQuiz()});
      c.appendChild(b);return;
    }
    var q=Q[qi];
    var p=el('div','progress');var pi=el('i');pi.style.width=(qi/Q.length*100)+'%';p.appendChild(pi);c.appendChild(p);
    c.appendChild(el('span','label','Message '+(qi+1)+' of '+Q.length+' · '+q.ch));
    var m=el('div','msg');m.appendChild(el('div','from','From: '+q.from));m.appendChild(el('div','body',q.body));c.appendChild(m);
    if(qa===null){
      c.appendChild(el('p','muted small','What is this message?'));
      var g=el('div','answers');
      [['Phishing',true],['Legitimate',false]].forEach(function(o){
        var b=el('button','btn',o[0]);b.type='button';
        b.addEventListener('click',function(){qa=o[1];if(qa===q.phish)qs++;renderQuiz()});
        g.appendChild(b);
      });
      c.appendChild(g);
    }else{
      var ok=qa===q.phish;
      var v=el('div','verdict');v.appendChild(el('span','big '+(ok?'good':'bad'),ok?'Correct':'Not quite'));
      v.appendChild(el('span','tag '+(q.phish?'bad':'good'),q.phish?'Phishing':'Legitimate'));c.appendChild(v);
      c.appendChild(el('p','',q.why));
      var n=el('button','btn primary',qi===Q.length-1?'See result':'Next message');n.type='button';
      n.addEventListener('click',function(){qi++;qa=null;renderQuiz();window.scrollTo(0,0)});
      c.appendChild(n);
    }
  }
  renderQuiz();

/* ================= Upgrade: learning, labs, AI ================= */
function mk(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function btn(txt,cls,fn){var b=mk('button',cls||'btn',txt);b.type='button';if(fn)b.addEventListener('click',fn);return b}
function norm(s){return String(s).toLowerCase().replace(/[^a-z0-9.]/g,'')}
function caesar(s,k){return s.replace(/[a-z]/gi,function(c){var b=c<='Z'?65:97;return String.fromCharCode((c.charCodeAt(0)-b+k+26)%26+b)})}
function toHex(s){return Array.from(new TextEncoder().encode(s)).map(function(b){return b.toString(16).padStart(2,'0')}).join(' ')}

/* ---------- Progress and XP ---------- */
var P={lessons:{},flags:{},reviews:{},ai:0,xp:0};
try{var sp=JSON.parse(store('cs_progress')||'null');if(sp&&typeof sp==='object')P=Object.assign(P,sp)}catch(e){}
P.missions=P.missions||{};P.protection=P.protection||{};P.protectionEarned=P.protectionEarned||{};P.responseTasks=P.responseTasks||{};
function saveP(){store('cs_progress',JSON.stringify(P))}
var RANKS=['Rookie','Defender','Analyst','Threat hunter','Security architect','Cyber guardian'];
function addXP(n){P.xp+=n;saveP();renderXP()}
function renderXP(){
  var lvl=Math.floor(P.xp/100)+1;
  $('xpRank').textContent=RANKS[Math.min(lvl-1,RANKS.length-1)];
  $('xpLevel').textContent='Level '+lvl;
  $('xpNum').textContent=P.xp+' XP';
  $('xpBar').style.width=(P.xp%100)+'%';
  $('xpLessons').textContent=Object.keys(P.lessons).length+' / '+LESSONS.length;
  $('xpFlags').textContent=Object.keys(P.flags).length+' / '+CTF.length;
  $('xpRev').textContent=Object.keys(P.reviews).length+' / '+REVIEWS.length;
  $('xpAi').textContent=P.ai;
  var next=LESSONS.filter(function(l){return !P.lessons[l.id]})[0];
  $('xpNext').textContent=next?'Next lesson: '+next.title:'All lessons done. Try the labs';
  $('xpNext').setAttribute('href',next?'#learn':'#labs');
}

/* ---------- Shared quiz runner ---------- */
function runQuiz(box,qs,onDone){
  var i=0,score=0,picked=null;
  function draw(){
    box.textContent='';
    if(i>=qs.length){onDone(score,qs.length);return}
    var q=qs[i];
    var p=mk('div','progress'),pi=mk('i');pi.style.width=(i/qs.length*100)+'%';p.appendChild(pi);box.appendChild(p);
    box.appendChild(mk('span','label','Question '+(i+1)+' of '+qs.length));
    box.appendChild(mk('h3','',q.q));
    var list=mk('div','opts-list');
    q.o.forEach(function(t,k){
      var b=mk('button','choice',t);b.type='button';
      if(picked!==null){b.disabled=true;if(k===q.a)b.classList.add('right');else if(k===picked)b.classList.add('wrong')}
      b.addEventListener('click',function(){picked=k;if(k===q.a)score++;draw()});
      list.appendChild(b);
    });
    box.appendChild(list);
    if(picked!==null){
      var ok=picked===q.a;
      box.appendChild(mk('p',ok?'good':'bad',ok?'Correct':'Not quite'));
      box.appendChild(mk('p','small',q.e));
      box.appendChild(btn(i===qs.length-1?'Finish':'Next','btn primary',function(){i++;picked=null;draw()}));
    }
  }
  draw();
}

/* ---------- Lessons ---------- */
var TRACKS=[
  {id:'a',title:'Hacking foundations',desc:'How attackers think and how ethical hackers work.'},
  {id:'b',title:'Web security',desc:'The bugs behind most real-world breaches.'},
  {id:'c',title:'Coding for defenders',desc:'Write safer code and read logs like an analyst.'},
  {id:'d',title:'Networks and Linux',desc:'The ground every security skill stands on.'},
  {id:'e',title:'AI and security',desc:'AI-powered scams, AI app risks, and AI as a defender.'}
];
var LESSONS=[
{id:'a1',t:'a',title:'How attackers think',mins:4,
 body:['Most attacks follow stages: gather information, find a weakness, get in, stay hidden, then reach the goal such as stealing, locking or destroying data. Defenders win by breaking the chain at any stage.','Ethical hackers use the same skills with permission. Three rules never change: get written authorization, stay inside the agreed scope, and report what you find.'],
 points:['Confidentiality, Integrity and Availability (CIA) is the checklist of what you protect.','Written permission is what separates a penetration test from a crime.','Fixing the weakest link first gives the biggest drop in risk.'],
 quiz:[
  {q:'What makes security testing ethical and legal?',o:['Good intentions','Free tools only','Written authorization and an agreed scope','Testing at night'],a:2,e:'Permission in writing, with a defined scope, is the line between a pen test and unauthorized access.'},
  {q:'Ransomware that locks your files mainly breaks which part of the CIA triad?',o:['Availability','Confidentiality','Integrity','Authentication'],a:0,e:'Locked files cannot be used, so availability is lost. Data stolen before encryption also hits confidentiality.'},
  {q:'Which stage usually comes first in an attack?',o:['Persistence','Data theft','Cleanup','Reconnaissance'],a:3,e:'Attackers first gather information about the target.'}]},
{id:'a2',t:'a',title:'Recon and your digital footprint',mins:4,
 body:['Reconnaissance is collecting information. Passive recon uses public sources only: search engines, DNS records, job posts, social media. Active recon touches the target, for example scanning ports, so it needs permission.','Everything you post becomes material for a social engineer. A photo of your badge, a public org chart or a leaked email format all help an attacker guess usernames and write convincing messages.'],
 code:{lang:'Shell (your own domain only)',text:'nslookup example.com\nwhois example.com\nnmap -sV 192.168.1.10   # only on hosts you own or are authorized to test'},
 points:['Passive recon is low risk. Active scanning needs authorization.','Audit what is public about you or your company before an attacker does.','Remove old accounts, exposed files and leaked staff details.'],
 quiz:[
  {q:'Which is passive reconnaissance?',o:['Port scanning a server','Reading a company\'s public job posts and DNS records','Trying common passwords on a login','Sending a test exploit'],a:1,e:'Passive recon uses public information without touching the target.'},
  {q:'Why is a photo of your work badge risky to post?',o:['It breaks copyright','It uses mobile data','It reveals details that help forge badges and craft believable messages','Nothing, badges are public'],a:2,e:'Details like names, logos and ID formats help impersonation.'},
  {q:'When is it acceptable to run a port scan with nmap?',o:['On any website that looks outdated','Only on systems you own or are authorized to test','Whenever you are learning','On a school network'],a:1,e:'Scanning without permission can be illegal and may disrupt services.'}]},
{id:'a3',t:'a',title:'Social engineering',mins:4,
 body:['Social engineering attacks people, not software. Phishing uses fake messages, vishing uses phone calls, and pretexting uses a made-up story such as "I am from IT". All of them rely on urgency, authority or fear.','Defenses are habits: verify through a second channel, never share one-time codes, slow down when pressured, and report suspicious messages. Number-matching and app-based MFA also stop most "MFA fatigue" spam.'],
 points:['Urgency plus a request for secrets is the classic warning sign.','Call back on a number you already trust, not the one in the message.','Report instead of deleting so others get warned.'],
 quiz:[
  {q:'A caller says they are from IT and need the code you just received by SMS. What do you do?',o:['Read it, they are from IT','Ask for their employee ID and then read it','Hang up and contact IT through the official number','Send it by email instead'],a:2,e:'One-time codes are never needed by support. Verify through a channel you already trust.'},
  {q:'Which tactic does phishing rely on most?',o:['Zero-day exploits','Urgency and fear','Brute force','Physical access'],a:1,e:'Pressure pushes people to act before thinking.'},
  {q:'What is pretexting?',o:['Encrypting a message','Scanning ports','Inventing a believable story to get information','Cloning a website'],a:2,e:'Pretexting uses a fabricated scenario, like posing as a vendor or colleague.'}]},
{id:'b1',t:'b',title:'SQL injection',mins:5,
 body:['SQL injection happens when user input is glued into a database query, so the input can change the query\'s logic. An input like \' OR \'1\'=\'1 can turn a login check into one that is always true.','The fix is simple and reliable: parameterized queries. The database treats the input strictly as data, never as part of the command.'],
 code:{lang:'Python',text:'# Vulnerable: input becomes part of the query\nquery = "SELECT * FROM users WHERE name = \'" + name + "\'"\ncur.execute(query)\n\n# Safe: parameterized query\ncur.execute("SELECT * FROM users WHERE name = %s", (name,))'},
 points:['Never build SQL by joining strings with user input.','Use parameterized queries or a well-maintained ORM.','Give the database account only the permissions it needs.'],
 quiz:[
  {q:'What is the best defense against SQL injection?',o:['Hiding the login page','Blocking the word SELECT','Parameterized queries','Longer passwords'],a:2,e:'Parameters keep input as data, so it cannot change the query structure.'},
  {q:'Why is string concatenation in queries dangerous?',o:['It is slow','Input can change the meaning of the query','It uses more memory','It breaks encoding'],a:1,e:'Attacker-controlled text becomes part of the command.'},
  {q:'Which database account setup limits the damage of an injection bug?',o:['Admin rights for convenience','Least privilege: only the tables and actions the app needs','Sharing one root password','Disabling logging'],a:1,e:'Least privilege reduces what an attacker can reach even if a bug exists.'}]},
{id:'b2',t:'b',title:'Cross-site scripting (XSS)',mins:5,
 body:['XSS occurs when a site shows untrusted input as HTML. If a comment contains a script, other visitors\' browsers may run it and leak their session or act as them.','Treat all outside data as text. Use safe DOM methods, escape output for the right context, and add a Content-Security-Policy as a second layer.'],
 code:{lang:'JavaScript',text:'// Vulnerable: input is parsed as HTML\ncommentEl.innerHTML = userComment;\n\n// Safe: input is treated as plain text\ncommentEl.textContent = userComment;'},
 points:['Prefer textContent over innerHTML for untrusted data.','Escape output based on where it lands: HTML, attribute, URL or script.','A strict Content-Security-Policy limits what injected code can do.'],
 quiz:[
  {q:'Which line is safe for showing a user comment?',o:['el.innerHTML = comment','el.textContent = comment','document.write(comment)','el.outerHTML = comment'],a:1,e:'textContent never parses HTML, so markup stays inert text.'},
  {q:'What can XSS let an attacker do in a victim\'s browser?',o:['Read the victim\'s hard drive','Run script in the site\'s context, such as acting as the user','Change the router password','Install a driver'],a:1,e:'Injected script runs with the page\'s privileges inside the browser.'},
  {q:'What does a Content-Security-Policy add?',o:['Faster loading','A second layer limiting which scripts may run','Password hashing','Database backups'],a:1,e:'CSP restricts script sources, reducing the impact of an escaped bug.'}]},
{id:'b3',t:'b',title:'Logins, sessions and CSRF',mins:5,
 body:['Store passwords with a slow, salted hash such as Argon2 or bcrypt, never plain text or a fast hash alone. Add rate limiting and multi-factor authentication so stolen or guessed passwords are not enough.','Session cookies need three flags: HttpOnly (scripts cannot read it), Secure (HTTPS only) and SameSite (limits cross-site sending). CSRF tricks a logged-in browser into sending a request, so use SameSite and anti-CSRF tokens on state-changing actions.'],
 code:{lang:'HTTP header',text:'Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax; Path=/'},
 points:['Argon2 or bcrypt with a unique salt for each password.','Rate limit logins and require MFA on important accounts.','HttpOnly, Secure and SameSite on every session cookie.'],
 quiz:[
  {q:'What does the HttpOnly cookie flag do?',o:['Forces HTTPS','Stops JavaScript from reading the cookie','Deletes it on close','Blocks all requests'],a:1,e:'HttpOnly keeps the cookie away from page scripts, limiting theft through XSS.'},
  {q:'Which is best for storing passwords?',o:['Plain text in the database','Unsalted MD5','Argon2 or bcrypt with a salt','Base64 encoding'],a:2,e:'Slow, salted hashes make mass cracking expensive.'},
  {q:'CSRF is when…',o:['A site tricks a logged-in browser into sending an unwanted request','A database is overloaded','A password is guessed','A server certificate expires'],a:0,e:'The browser attaches your cookies automatically, so the forged request looks legitimate.'}]},
{id:'c1',t:'c',title:'Secure coding habits',mins:4,
 body:['Treat every input as untrusted: validate type, length and format on the server. Keep secrets such as API keys out of source code and out of Git; load them from environment variables or a secrets manager.','Keep dependencies updated, run with the least privilege, and fail safely: errors should not reveal stack traces or internal paths to users.'],
 code:{lang:'Python',text:'import os, secrets\n\napi_key = os.environ["PAYMENT_API_KEY"]   # not hard-coded\ntoken = secrets.token_urlsafe(32)          # cryptographically secure'},
 points:['Validate on the server, because client checks can be bypassed.','Never commit secrets. Rotate any key that leaks.','Use the secrets module for tokens, not random.'],
 quiz:[
  {q:'Where should an API key live?',o:['Hard-coded in the source','In a public repo README','In an environment variable or secrets manager','In a code comment'],a:2,e:'Secrets in code get copied, cloned and leaked.'},
  {q:'Which Python module generates secure random tokens?',o:['random','secrets','math','time'],a:1,e:'random is predictable. secrets uses the operating system\'s secure source.'},
  {q:'You accidentally pushed a key to a public repo. First step?',o:['Delete the commit and hope','Revoke and rotate the key immediately','Make the repo private only','Wait to see if it is used'],a:1,e:'Anything public may already be copied. Rotating is the only safe fix.'}]},
{id:'c2',t:'c',title:'Hashing and passwords in code',mins:5,
 body:['A hash is a one-way fingerprint of data. SHA-256 is great for file integrity, but it is fast, which is bad for passwords: attackers can test billions of guesses per second.','Password hashing needs to be slow and salted. A salt is random data added per user so identical passwords do not share a hash and precomputed tables are useless.'],
 code:{lang:'Python',text:'import hashlib\n\n# Fine for checking a download\nprint(hashlib.sha256(b"hello").hexdigest())\n\n# For passwords use a purpose-built library\n# from argon2 import PasswordHasher\n# ph = PasswordHasher()\n# stored = ph.hash(password)\n# ph.verify(stored, attempt)'},
 points:['Fast hashes suit integrity checks, not password storage.','A unique salt per user defeats rainbow tables.','Use Argon2, bcrypt or scrypt, and never invent your own scheme.'],
 quiz:[
  {q:'Why is plain SHA-256 a poor choice for passwords?',o:['It is too long','It is too fast to compute, so guessing is cheap','It is not one-way','It needs a license'],a:1,e:'Speed helps attackers test huge numbers of guesses.'},
  {q:'What does a salt do?',o:['Encrypts the hash','Makes each hash unique even for identical passwords','Shortens the password','Speeds up login'],a:1,e:'Salting breaks precomputed lookup tables and hides repeated passwords.'},
  {q:'Which is meant for verifying a downloaded file?',o:['A checksum such as SHA-256','A cookie','A salt','A CAPTCHA'],a:0,e:'Matching checksums confirm the file is identical to the original.'}]},
{id:'c3',t:'c',title:'Read logs like an analyst',mins:5,
 body:['Logs are the black box recorder of a system. Repeated failed logins from one address, then a success, is a classic sign of brute-forcing or credential stuffing.','You can summarize a log in one command: pull the failed lines, extract the IP, count and sort.'],
 code:{lang:'Shell',text:'grep "Failed password" auth.log \\\n  | awk \'{print $11}\' \\\n  | sort | uniq -c | sort -nr | head'},
 points:['Look for patterns: many failures from one source, odd hours, new countries.','A success right after many failures deserves immediate attention.','Centralize logs so an attacker cannot erase them from one machine.'],
 quiz:[
  {q:'Many failed logins from one IP followed by a success suggests…',o:['A backup job','Password guessing that may have worked','A DNS change','Normal behavior'],a:1,e:'It is the signature of brute force or credential stuffing.'},
  {q:'What does sort | uniq -c do in the pipeline?',o:['Deletes duplicates silently','Counts how many times each line appears','Encrypts the file','Sorts by file size'],a:1,e:'uniq -c prefixes each unique line with its count.'},
  {q:'Why send logs to a separate server?',o:['To save disk space','So attackers cannot easily erase evidence','To speed up the CPU','To avoid backups'],a:1,e:'Remote logs keep a trustworthy trail even if one machine is compromised.'}]},
{id:'d1',t:'d',title:'Networks in ten minutes',mins:5,
 body:['Devices find each other with IP addresses. Ports select a service on a device: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS. DNS turns names like example.com into IP addresses.','HTTPS wraps HTTP in TLS, which encrypts traffic and proves the server\'s identity with a certificate. Plain HTTP can be read or altered by anyone on the path.'],
 points:['IP address finds the device, the port finds the service.','DNS maps names to addresses and is a common target for spoofing.','Prefer HTTPS everywhere. Public Wi-Fi is risky for plain HTTP.'],
 quiz:[
  {q:'Which port does HTTPS use by default?',o:['21','80','443','25'],a:2,e:'443 is the standard HTTPS port.'},
  {q:'What does DNS do?',o:['Encrypts traffic','Translates domain names to IP addresses','Blocks viruses','Assigns passwords'],a:1,e:'DNS is the internet\'s phone book.'},
  {q:'Why is plain HTTP risky on public Wi-Fi?',o:['It is slower','Others on the network can read or change the traffic','It uses more data','It blocks email'],a:1,e:'Without TLS, data travels readable.'}]},
{id:'d2',t:'d',title:'Linux for security work',mins:5,
 body:['Most servers and security tools run Linux, so the command line is a core skill. Permissions are written as three digits for owner, group and others: read is 4, write is 2, execute is 1.','Know the commands that show the state of a machine: who is logged in, which processes are running and which ports are listening.'],
 code:{lang:'Shell',text:'ls -l                 # list files with permissions\nchmod 640 secrets.txt  # owner rw, group r, others none\nps aux                 # running processes\nss -tulpn              # listening ports and their processes\nlast                   # recent logins'},
 points:['chmod 777 gives everyone full access, so avoid it.','ss -tulpn shows which services are exposed.','Use sudo only for the commands that need it.'],
 quiz:[
  {q:'What does chmod 640 mean?',o:['Everyone can read and write','Owner read/write, group read, others none','Owner read only','Everyone can execute'],a:1,e:'6 = rw for the owner, 4 = r for the group, 0 = nothing for others.'},
  {q:'Which command lists listening ports with their processes?',o:['ls -l','ss -tulpn','chmod','cat /etc/hosts'],a:1,e:'ss -tulpn shows listening TCP and UDP sockets and the owning process.'},
  {q:'Why is chmod 777 on a config file a bad idea?',o:['It is slow','Any user can modify it','It deletes it','It hides it'],a:1,e:'Write access for everyone lets any account change or replace the file.'}]},
{id:'e1',t:'e',title:'AI-powered scams and deepfakes',mins:4,
 body:['AI makes scams cheaper and more convincing: flawless phishing text in any language, cloned voices that sound like a relative, and fake video calls. The old advice to look for spelling mistakes no longer works.','Defend with process instead of gut feeling: agree on a family code word, call back on a saved number, and require a second approver for payments and password resets.'],
 points:['Perfect grammar is no longer a sign a message is real.','Voice and video can be faked, so verify out of band.','Set a code word with family and add approval steps for money transfers.'],
 quiz:[
  {q:'You get a call in your child\'s voice asking for urgent money. Best response?',o:['Send it, it sounds exactly like them','Hang up and call them back on their saved number','Ask them to text a photo','Wait for another call'],a:1,e:'Voices can be cloned. Verify through a channel you already trust.'},
  {q:'Why is "check for spelling mistakes" outdated advice?',o:['AI can write fluent text in any style','Phishing is gone','Email blocks it all','Spelling is not important'],a:0,e:'Generated messages are often flawless.'},
  {q:'Which control best protects a company from a fake "CEO" payment request?',o:['A second approver and callback verification','A longer email signature','Faster payments','A new logo'],a:0,e:'Process controls hold up even when the impersonation is perfect.'}]},
{id:'e2',t:'e',title:'Securing AI apps',mins:5,
 body:['Prompt injection hides instructions inside content that a model reads, such as a web page or email, so the model follows the attacker instead of the user. Treat model output and any content it reads as untrusted.','Never paste passwords, keys or private data into an AI tool you do not control. When an AI agent can take actions, give it the least privilege and ask a human to approve risky steps.'],
 code:{lang:'Pseudo-code',text:'# Risky: model output runs directly\nrun_shell(model_reply)\n\n# Safer: allow-list the actions, validate, confirm\nif action in ALLOWED and valid(args):\n    ask_user_to_approve(action, args)'},
 points:['Content the model reads can contain hidden instructions.','Validate model output like any other untrusted input.','Least privilege and human approval for risky actions.'],
 quiz:[
  {q:'What is prompt injection?',o:['Typing too fast','Hidden instructions in content that make a model misbehave','A GPU fault','Encrypting a prompt'],a:1,e:'The attacker plants instructions in data the model reads.'},
  {q:'Should an AI agent run shell commands it generated without checks?',o:['Yes, it is smart','No, validate, restrict and require approval','Only on Fridays','Yes if it says it is safe'],a:1,e:'Model output is untrusted. Allow-list actions and confirm risky ones.'},
  {q:'Which is safest to paste into a public AI chat?',o:['Your API key','A customer database export','A generic question about how TLS works','Your password manager export'],a:2,e:'Never share secrets or private data with tools you do not control.'}]},
{id:'e3',t:'e',title:'Using AI to defend',mins:4,
 body:['AI helps defenders summarize logs, explain unfamiliar code, draft detection rules and write test cases. It is a fast assistant, not an authority: it can sound confident and still be wrong.','Always verify. Run suggested commands in a safe test environment, check claims against documentation, and keep a human in charge of decisions.'],
 points:['Great for summarizing, explaining and drafting.','Can invent facts, so verify before you act.','Do not paste sensitive data into tools your organization has not approved.'],
 quiz:[
  {q:'AI suggests a command to fix a server. What first?',o:['Run it on production','Understand it and test it safely','Ignore it','Share it with everyone'],a:1,e:'Test in a safe environment and check the docs.'},
  {q:'What is a hallucination in AI output?',o:['A very fast answer','A confident but incorrect or invented answer','An encrypted file','A slow response'],a:1,e:'Models can produce plausible but false statements.'},
  {q:'A good use of AI in security work is…',o:['Deciding who to fire','Summarizing long logs for a human to review','Replacing all monitoring','Storing passwords'],a:1,e:'Summaries speed up triage while a human keeps the decision.'}]}
];

var LS={lesson:null,stage:'read'};
function lessonById(id){return LESSONS.filter(function(l){return l.id===id})[0]}
function renderLearn(){
  var box=$('learnBox');box.textContent='';
  if(LS.lesson){renderLesson(box);return}
  TRACKS.forEach(function(t){
    var c=mk('div','card');
    c.appendChild(mk('h3','',t.title));c.appendChild(mk('p','muted small',t.desc));
    LESSONS.filter(function(l){return l.t===t.id}).forEach(function(l){
      var r=mk('button','lessonrow');r.type='button';
      var name=mk('span','',l.title);
      var done=P.lessons[l.id]!==undefined;
      var meta=mk('span','meta '+(done?'good':''),done?'Done · '+P.lessons[l.id]+'/3':l.mins+' min');
      r.appendChild(name);r.appendChild(meta);
      r.addEventListener('click',function(){LS.lesson=l.id;LS.stage='read';renderLearn();window.scrollTo(0,0)});
      c.appendChild(r);
    });
    box.appendChild(c);
  });
}
function renderLesson(box){
  var l=lessonById(LS.lesson),c=mk('div','card');
  var hd=mk('div','hdr');
  hd.appendChild(btn('Back to lessons','btn sm',function(){LS.lesson=null;renderLearn();window.scrollTo(0,0)}));
  hd.appendChild(mk('span','pill',l.mins+' min read'));
  c.appendChild(hd);
  c.appendChild(mk('h2','',l.title));
  if(LS.stage==='read'){
    l.body.forEach(function(p){c.appendChild(mk('p','',p))});
    if(l.code){c.appendChild(mk('span','label',l.code.lang));c.appendChild(mk('pre','code',l.code.text))}
    c.appendChild(mk('span','label','Key points'));
    var ul=mk('ul','points');l.points.forEach(function(p){ul.appendChild(mk('li','',p))});c.appendChild(ul);
    c.appendChild(btn('Test yourself (3 questions)','btn primary',function(){LS.stage='quiz';renderLearn();window.scrollTo(0,0)}));
    box.appendChild(c);return;
  }
  var qb=mk('div','view');c.appendChild(qb);box.appendChild(c);
  runQuiz(qb,l.quiz,function(score,total){
    qb.textContent='';
    var first=P.lessons[l.id]===undefined;
    var gain=0;
    if(first){gain=score*10+(score===total?10:0)}
    if(P.lessons[l.id]===undefined||score>P.lessons[l.id])P.lessons[l.id]=score;
    saveP();if(gain)addXP(gain);else renderXP();
    qb.appendChild(mk('span','label','Result'));
    qb.appendChild(mk('h2','',score+' of '+total+' correct'));
    qb.appendChild(mk('p','muted',gain?'You earned '+gain+' XP.':'Replays do not earn extra XP, but your best score is kept.'));
    var row=mk('div','row');
    row.appendChild(btn('Retry','btn',function(){LS.stage='quiz';renderLearn()}));
    var idx=LESSONS.indexOf(l);
    if(idx<LESSONS.length-1)row.appendChild(btn('Next lesson','btn primary',function(){LS.lesson=LESSONS[idx+1].id;LS.stage='read';renderLearn();window.scrollTo(0,0)}));
    row.appendChild(btn('All lessons','btn',function(){LS.lesson=null;renderLearn();window.scrollTo(0,0)}));
    qb.appendChild(row);
  });
}

/* ---------- Labs: capture the flag ---------- */
var LOG=[
'Dec  2 02:14:01 web1 sshd[811]: Failed password for root from 203.0.113.45 port 51122 ssh2',
'Dec  2 02:14:03 web1 sshd[811]: Failed password for root from 203.0.113.45 port 51124 ssh2',
'Dec  2 02:14:05 web1 sshd[812]: Failed password for admin from 198.51.100.7 port 40210 ssh2',
'Dec  2 02:14:06 web1 sshd[811]: Failed password for root from 203.0.113.45 port 51130 ssh2',
'Dec  2 02:14:09 web1 sshd[815]: Accepted password for deploy from 10.0.0.12 port 55320 ssh2',
'Dec  2 02:14:11 web1 sshd[811]: Failed password for root from 203.0.113.45 port 51134 ssh2',
'Dec  2 02:14:12 web1 sshd[816]: Failed password for guest from 192.0.2.88 port 33900 ssh2',
'Dec  2 02:14:14 web1 sshd[811]: Failed password for root from 203.0.113.45 port 51140 ssh2',
'Dec  2 02:14:15 web1 sshd[812]: Failed password for admin from 198.51.100.7 port 40214 ssh2',
'Dec  2 02:14:17 web1 sshd[811]: Failed password for root from 203.0.113.45 port 51146 ssh2',
'Dec  2 02:14:18 web1 sshd[817]: Accepted password for ana from 198.51.100.7 port 40220 ssh2',
'Dec  2 02:14:20 web1 sshd[811]: Failed password for root from 203.0.113.45 port 51150 ssh2'
];
var WORDLIST=['123456','password','letmein','qwerty','dragon','sunshine','welcome','monkey','football','iloveyou'];
var CTF=[
 {id:'f1',title:'Shifted note',diff:'Easy',pts:10,
  desc:'A note was intercepted. It is a Caesar cipher: every letter was moved forward by the same number. Use the decoder bench to find the plain message, then submit it.',
  show:function(){return caesar('my password is weak',3)},
  answer:'my password is weak',hint:'Set the bench to Caesar and try shifts until the text reads as English.'},
 {id:'f2',title:'Encoded advice',diff:'Easy',pts:10,
  desc:'This advice is hidden in Base64, a common way to wrap text. Decode it with the bench.',
  show:function(){return btoa('hash passwords with salt')},
  answer:'hash passwords with salt',hint:'Pick Base64 in the decoder bench. Base64 often ends in = signs.'},
 {id:'f3',title:'Hex message',diff:'Easy',pts:10,
  desc:'Each pair of hex digits is one character. Decode this message.',
  show:function(){return toHex('enable mfa everywhere')},
  answer:'enable mfa everywhere',hint:'Pick Hex in the decoder bench.'},
 {id:'f4',title:'Who is brute forcing us?',diff:'Medium',pts:20,
  desc:'Read this server log. Which IP address has the most failed logins? Submit the address.',
  logbox:true,answer:'203.0.113.45',hint:'Count the "Failed password" lines per address. The shell pipeline from the log lesson does this.'},
 {id:'f5',title:'Break a weak hash',diff:'Medium',pts:20,
  desc:'A leaked database stored this unsalted SHA-256 hash. Run the wordlist attack to see how fast a weak password falls, then submit the password.',
  attack:true,answer:'sunshine',hint:'Common words fall within seconds because the hash is fast and has no salt.'},
 {id:'f6',title:'Name that hash',diff:'Medium',pts:20,
  desc:'This hash was found in a breach: 5f4dcc3b5aa765d61d8327deb882cf99. It has 32 hex characters. Which algorithm is it?',
  choices:['SHA-256','MD5','bcrypt','SHA-512'],a:1,
  explain:'32 hex characters is 128 bits, which is MD5. It is also the well known MD5 of the word "password", so it would be cracked instantly.'},
 {id:'f7',title:'Which port should be closed?',diff:'Medium',pts:20,
  desc:'You scanned your own public web server and found this. Which service should not be reachable from the internet?',
  code:'PORT     STATE SERVICE\n22/tcp   open  ssh\n80/tcp   open  http\n443/tcp  open  https\n3306/tcp open  mysql',
  choices:['22 ssh','80 http','443 https','3306 mysql'],a:3,
  explain:'Databases should only accept connections from the app server or a private network. Exposed database ports are attacked constantly.'},
 {id:'f8',title:'Spot the spoof',diff:'Hard',pts:30,
  desc:'An email claims to be from PayPal. What is the strongest evidence it is spoofed?',
  code:'From: "PayPal Support" <support@paypal.com>\nReturn-Path: <bounce@mailer-x9.example.ru>\nReceived-SPF: fail (sender IP not authorized)\nAuthentication-Results: dkim=none; dmarc=fail',
  choices:['The subject line has a typo','SPF and DMARC failed and the return path domain does not match','It arrived on a weekend','It contains a logo'],a:1,
  explain:'Authentication failures plus a mismatched return path show the sender was not authorized to use that domain.'}
];
var LB='ctf';
function renderLabs(){
  var box=$('labBox');box.textContent='';
  $('segCtf').setAttribute('aria-pressed',LB==='ctf');$('segRev').setAttribute('aria-pressed',LB==='rev');
  if(LB==='ctf')renderCtf(box);else renderReviews(box);
}
$('segCtf').addEventListener('click',function(){LB='ctf';renderLabs()});
$('segRev').addEventListener('click',function(){LB='rev';renderLabs()});

function bench(){
  var c=mk('div','card');
  c.appendChild(mk('h3','','Decoder bench'));
  c.appendChild(mk('p','muted small','Paste text, choose a mode and read the result. Useful for the flags below.'));
  var inp=mk('textarea','input');inp.id='benchIn';inp.placeholder='Paste encoded text';
  var row=mk('div','row');
  var sel=mk('select','input');sel.id='benchMode';sel.style.cssText='flex:none;width:auto';
  [['b64','Base64 decode'],['hex','Hex decode'],['rot','Caesar shift']].forEach(function(o){var op=mk('option','',o[1]);op.value=o[0];sel.appendChild(op)});
  var sh=mk('input','input');sh.id='benchShift';sh.type='number';sh.min=1;sh.max=25;sh.value=3;sh.style.cssText='flex:none;width:80px';sh.setAttribute('aria-label','Caesar shift');
  row.appendChild(sel);row.appendChild(sh);
  var out=mk('div','gen','');out.setAttribute('aria-live','polite');
  function go(){
    var v=inp.value,m=sel.value;sh.style.display=m==='rot'?'':'none';
    if(!v.trim()){out.textContent='Result appears here';return}
    try{
      if(m==='b64')out.textContent=atob(v.trim());
      else if(m==='hex'){var h=v.replace(/[^0-9a-f]/gi,'');if(h.length%2)throw 0;var bytes=new Uint8Array(h.length/2);for(var i=0;i<bytes.length;i++)bytes[i]=parseInt(h.substr(i*2,2),16);out.textContent=new TextDecoder().decode(bytes)}
      else{var k=Math.max(1,Math.min(25,parseInt(sh.value,10)||1));out.textContent=caesar(v,-k)}
    }catch(e){out.textContent='That is not valid for this mode.'}
  }
  inp.addEventListener('input',go);sel.addEventListener('change',go);sh.addEventListener('input',go);go();
  c.appendChild(inp);c.appendChild(row);c.appendChild(out);return c;
}
function renderCtf(box){
  box.appendChild(bench());
  var tot=CTF.reduce(function(a,f){return a+f.pts},0),got=CTF.reduce(function(a,f){return a+(P.flags[f.id]?f.pts:0)},0);
  var sc=mk('div','card');sc.appendChild(mk('span','label','Flag points'));sc.appendChild(mk('h2','mono',got+' / '+tot));box.appendChild(sc);
  CTF.forEach(function(f){
    var c=mk('div','card'),solved=!!P.flags[f.id];
    var hd=mk('div','hdr');hd.appendChild(mk('h3','',f.title));
    hd.appendChild(mk('span','tag '+(solved?'good':f.diff==='Easy'?'none':f.diff==='Medium'?'warn':'bad'),solved?'Solved +'+f.pts:f.diff+' · '+f.pts+' pts'));
    c.appendChild(hd);c.appendChild(mk('p','small',f.desc));
    if(f.show)c.appendChild(mk('div','gen',f.show()));
    if(f.code)c.appendChild(mk('pre','code',f.code));
    if(f.logbox)c.appendChild(mk('pre','code scroll',LOG.join('\n')));
    if(f.attack){
      var h=mk('div','gen','computing...');c.appendChild(h);
      digest('SHA-256',new TextEncoder().encode('sunshine')).then(function(x){h.textContent=x});
      var res=mk('pre','code scroll','Press the button to start.');
      c.appendChild(btn('Run wordlist attack','btn',async function(){
        var target=await digest('SHA-256',new TextEncoder().encode('sunshine')),lines=[];
        res.textContent='';
        for(var i=0;i<WORDLIST.length;i++){
          var d=await digest('SHA-256',new TextEncoder().encode(WORDLIST[i]));
          var hit=d===target;lines.push((hit?'MATCH  ':'no     ')+WORDLIST[i]);
          res.textContent=lines.join('\n');
          if(hit){lines.push('\nFound after '+(i+1)+' tries. Salted, slow hashes would make this far harder.');res.textContent=lines.join('\n');break}
        }
      }));
      c.appendChild(res);
    }
    if(solved){
      c.appendChild(mk('p','good small',f.explain||'Well done.'));
    }else if(f.choices){
      var list=mk('div','opts-list');
      f.choices.forEach(function(t,k){
        var b=mk('button','choice',t);b.type='button';
        b.addEventListener('click',function(){
          if(k===f.a){P.flags[f.id]=true;saveP();addXP(f.pts);renderLabs()}
          else{b.classList.add('wrong');b.disabled=true}
        });list.appendChild(b);
      });
      c.appendChild(list);
    }else{
      var fld=mk('div','field'),ip=mk('input','input');ip.id='ans-'+f.id;ip.placeholder='Your answer';ip.autocomplete='off';
      var msg=mk('p','small bad','');
      function check(){
        if(norm(ip.value)===norm(f.answer)){P.flags[f.id]=true;saveP();addXP(f.pts);renderLabs()}
        else{msg.textContent=ip.value.trim()?'Not the flag yet. Check the hint.':''}
      }
      ip.addEventListener('keydown',function(e){if(e.key==='Enter')check()});
      fld.appendChild(ip);fld.appendChild(btn('Submit','btn primary',check));c.appendChild(fld);c.appendChild(msg);
    }
    if(!solved){
      var hp=mk('p','muted small','');hp.hidden=true;hp.textContent='Hint: '+f.hint;
      if(f.hint){c.appendChild(btn('Show hint','btn sm',function(){hp.hidden=false;this.hidden=true}));c.appendChild(hp)}
    }
    box.appendChild(c);
  });
}

/* ---------- Labs: code review ---------- */
var REVIEWS=[
 {id:'r1',lang:'Python',code:'def get_user(cur, name):\n    q = "SELECT * FROM users WHERE name = \'" + name + "\'"\n    cur.execute(q)\n    return cur.fetchone()',
  o:['Weak password hashing','SQL injection','Missing logging','Slow loop'],a:1,e:'User input is concatenated into SQL. Fix: cur.execute("SELECT * FROM users WHERE name = %s", (name,)).'},
 {id:'r2',lang:'JavaScript',code:'const box = document.getElementById("comments");\nbox.innerHTML += "<p>" + comment + "</p>";',
  o:['Cross-site scripting (XSS)','Path traversal','CSRF','Integer overflow'],a:0,e:'Untrusted text is parsed as HTML. Fix: create a p element and set textContent.'},
 {id:'r3',lang:'Python',code:'API_KEY = "sk_live_51Hx9exampleKEY"\n\ndef charge(amount):\n    return pay.create(amount, key=API_KEY)',
  o:['Race condition','Hard-coded secret in source code','Memory leak','Unvalidated redirect'],a:1,e:'Secrets in code leak through repos and backups. Fix: os.environ["API_KEY"] and rotate the exposed key.'},
 {id:'r4',lang:'Python',code:'import hashlib\n\ndef store_password(pw):\n    return hashlib.md5(pw.encode()).hexdigest()',
  o:['Command injection','Weak, fast, unsalted password hashing','XSS','Open redirect'],a:1,e:'MD5 is fast and unsalted here. Fix: Argon2 or bcrypt with a per-user salt.'},
 {id:'r5',lang:'Python',code:'import os\n\ndef ping(host):\n    os.system("ping -c 1 " + host)',
  o:['SQL injection','Command injection','Buffer overflow','Clickjacking'],a:1,e:'Input like "8.8.8.8; cat /etc/passwd" runs extra commands. Fix: subprocess.run(["ping","-c","1",host]) after validating host.'},
 {id:'r6',lang:'Python (Flask)',code:'@app.route("/download")\ndef download():\n    name = request.args["file"]\n    return open("/srv/files/" + name, "rb").read()',
  o:['Path traversal','Weak TLS','Session fixation','Cache poisoning'],a:0,e:'Input like ../../etc/passwd escapes the folder. Fix: use send_from_directory, which blocks traversal, and allow-list file names.'}
];
function renderReviews(box){
  var got=Object.keys(P.reviews).length;
  var sc=mk('div','card');sc.appendChild(mk('span','label','Bugs found'));sc.appendChild(mk('h2','mono',got+' / '+REVIEWS.length));
  sc.appendChild(mk('p','muted small','Read each snippet like a reviewer. Pick the main security flaw. Each first find earns 15 XP.'));box.appendChild(sc);
  REVIEWS.forEach(function(r,n){
    var c=mk('div','card'),done=!!P.reviews[r.id];
    var hd=mk('div','hdr');hd.appendChild(mk('h3','','Snippet '+(n+1)));hd.appendChild(mk('span','tag '+(done?'good':'none'),done?'Found':r.lang));c.appendChild(hd);
    c.appendChild(mk('pre','code',r.code));
    c.appendChild(mk('span','label','What is the main flaw?'));
    var list=mk('div','opts-list');
    r.o.forEach(function(t,k){
      var b=mk('button','choice',t);b.type='button';
      if(done){b.disabled=true;if(k===r.a)b.classList.add('right')}
      b.addEventListener('click',function(){
        if(k===r.a){P.reviews[r.id]=true;saveP();addXP(15);renderLabs()}
        else{b.classList.add('wrong');b.disabled=true}
      });list.appendChild(b);
    });
    c.appendChild(list);
    if(done)c.appendChild(mk('p','small',r.e));
    box.appendChild(c);
  });
}

/* ---------- Progress Centre, realistic simulations and PC defence ---------- */
var MISSIONS=[
 {id:'m_phish',title:'Mission 01 · Suspicious delivery message',area:'Phishing defence',scenario:'You receive a text saying a parcel is waiting. It demands a small fee today and includes a link you do not recognise. What is the safest next step?',choices:['Open the link quickly before it expires','Visit the courier website or app directly and check using the official tracking details','Reply with your card number to confirm delivery'],answer:1,why:'Use the official app or website that you type yourself. Urgency, unexpected fees and unfamiliar domains are common phishing warning signs.'},
 {id:'m_update',title:'Mission 02 · Unexpected software update',area:'Computer protection',scenario:'A pop-up on a random website says your Windows computer is infected and asks you to download a repair tool. What should you do?',choices:['Download the tool from the pop-up','Close the page and check Windows Security and Windows Update using the Start menu','Call the phone number shown in the pop-up'],answer:1,why:'Do not trust security warnings from random webpages. Check protection using Windows tools you open yourself.'},
 {id:'m_wifi',title:'Mission 03 · Unknown device on your Wi-Fi',area:'Home network defence',scenario:'Your router app shows a device you cannot identify. What is the best first response?',choices:['Try to break into the unknown device','Check the device list and router guidance, change the Wi-Fi password if needed, and use WPA2-AES or WPA3','Publish the router password so someone can identify it'],answer:1,why:'Review connected devices through the router’s official app or admin interface. Use a strong unique Wi-Fi password and modern encryption. Do not probe the unknown device.'},
 {id:'m_account',title:'Mission 04 · Account sign-in alert',area:'Account security',scenario:'You receive an alert about a sign-in you did not make. What should you do?',choices:['Ignore it because alerts are always fake','Use the official app or typed-in website, change the password, sign out unknown sessions and enable MFA','Send your one-time code to the person who contacted you'],answer:1,why:'Go directly to the official service, secure the account, review sessions and never share one-time codes.'},
 {id:'m_backup',title:'Mission 05 · Files suddenly unavailable',area:'Backup and recovery',scenario:'A family computer cannot open several important files and a note asks for payment. What is the safest response?',choices:['Pay immediately and keep using the computer','Disconnect it from networks, tell a trusted adult or IT support, and use a known-clean backup/recovery plan','Download random recovery software from an advert'],answer:1,why:'Avoid interacting with the demand or installing unknown tools. Get trusted help, isolate the affected device and recover from clean backups after the cause is addressed.'},
 {id:'m_usb',title:'Mission 06 · Unknown USB drive',area:'Device safety',scenario:'You find a USB drive in a public place. What should you do?',choices:['Plug it into your laptop to see whose it is','Do not plug it in; hand it to the venue or trusted IT support','Plug it into a school computer instead'],answer:1,why:'Unknown removable media can carry malicious files. Do not connect it to a personal or school device.'}
];
var PC_CHECKS=[
 {id:'pc_defender',title:'Check Windows Security protection',detail:'Start → search “Windows Security” → Virus & threat protection. Review the displayed protection status; do not disable protection.'},
 {id:'pc_firewall',title:'Check Microsoft Defender Firewall',detail:'Windows Security → Firewall & network protection. Confirm the firewall is on for the network profiles shown.'},
 {id:'pc_update',title:'Check Windows Update',detail:'Settings → Windows Update → Check for updates. Install available updates with a trusted adult/admin if required.'},
 {id:'pc_account',title:'Review sign-in and account protection',detail:'Settings → Accounts → Sign-in options. Use a strong sign-in method and enable MFA on your important online accounts.'},
 {id:'pc_apps',title:'Review installed apps and browser extensions',detail:'Settings → Apps → Installed apps; review browser extensions and remove only items you recognise as unnecessary.'},
 {id:'pc_backup',title:'Review backup and recovery options',detail:'Settings → Accounts / Windows Backup, or your trusted backup service. Check that important school and personal files have a separate backup.'},
 {id:'pc_lock',title:'Set a screen lock',detail:'Settings → Accounts → Sign-in options. Make sure the computer locks when unattended and requires sign-in to return.'},
 {id:'pc_router',title:'Review home Wi-Fi security',detail:'Use your router’s official app or documentation. Check WPA2-AES or WPA3, update router firmware and use a unique Wi-Fi password.'}
];
var INCIDENTS={
 phishing:{title:'Suspicious link opened',steps:['Stop interacting with the page. Do not download files or enter any more information.','If you entered a password, tell a trusted adult and change it using the official app or website on a trusted device.','If you shared a one-time code or payment information, contact the relevant service or bank through its official channel promptly.','Run a check with the device’s built-in security app if a file was downloaded; ask trusted IT support if unsure.','Watch for unexpected account alerts and report the message using the service’s built-in reporting option.']},
 account:{title:'Possible account access',steps:['Do not share verification codes or approve sign-in prompts you did not request.','Open the official app or type the known website address yourself; do not use links from the alert.','Change the affected password to a unique one and enable multi-factor authentication.','Review active sessions and sign out sessions you do not recognise.','Tell a trusted adult or the service provider if you cannot regain control.']},
 malware:{title:'Unusual device warnings',steps:['Do not call phone numbers shown in pop-ups or install tools promoted by the warning.','Stop using the suspicious pop-up; close the browser tab or app if it is safe to do so.','Open Windows Security from the Start menu and review its protection status.','If the device behaves unusually or files may be affected, disconnect it from networks and ask trusted adult or IT support for help.','Use only trusted recovery guidance and known-clean backups; do not delete unfamiliar system files.']},
 lost:{title:'Lost device',steps:['Tell a parent, guardian, school administrator or the device owner promptly.','Use the manufacturer’s official device-finding service from another trusted device.','Secure important accounts through their official websites and sign out the lost device where available.','Contact your mobile/network provider or school IT team if a SIM, school account or managed device is involved.','Do not meet an unknown person alone to retrieve the device.']},
 files:{title:'Missing or changed files',steps:['Stop editing or saving to the affected device if you suspect a security incident.','If a ransomware-style message appears, do not pay, reply, or download random recovery tools.','Ask a trusted adult or IT administrator for help; isolate the device from networks if compromise is suspected.','Preserve the warning message and note what happened without opening suspicious attachments.','Restore files only from a known-clean backup after trusted support has checked the device.']},
 wifi:{title:'Unfamiliar Wi-Fi activity',steps:['Do not try to access or investigate devices that are not yours.','Ask the router owner or trusted adult to review the connected-device list in the official router app.','Change the Wi-Fi password through the router’s official app or instructions if the owner confirms it is needed.','Use WPA2-AES or WPA3 and install router updates using the manufacturer’s official process.','Reconnect only your own devices and ask the internet provider or IT support if uncertainty remains.']}
};
function renderIncident(){
 var key=$('incidentSelect').value,steps=INCIDENTS[key].steps,box=$('incidentSteps');box.textContent='';
 box.appendChild(mk('h3','',INCIDENTS[key].title));
 steps.forEach(function(step,i){var lab=mk('label',''),cb=mk('input','');cb.type='checkbox';cb.checked=!!P.responseTasks[key+'_'+i];var wrap=mk('span','t');wrap.appendChild(mk('span','',step));cb.addEventListener('change',function(){if(cb.checked)P.responseTasks[key+'_'+i]=true;else delete P.responseTasks[key+'_'+i];saveP();renderIncident();});lab.appendChild(cb);lab.appendChild(wrap);box.appendChild(lab)});
 var done=steps.filter(function(_,i){return !!P.responseTasks[key+'_'+i]}).length;$('responseDone').textContent=done+' / '+steps.length;$('responsePercent').textContent=Math.round(done/steps.length*100)+'%';
}
$('incidentSelect').addEventListener('change',renderIncident);
function renderProgress(){
 var doneLessons=Object.keys(P.lessons).filter(function(k){return P.lessons[k]}).length;
 var doneFlags=Object.keys(P.flags).filter(function(k){return P.flags[k]}).length;
 var doneReviews=Object.keys(P.reviews).filter(function(k){return P.reviews[k]}).length;
 var doneMissions=Object.keys(P.missions).filter(function(k){return P.missions[k]}).length;
 var doneChecks=Object.keys(P.protection).filter(function(k){return P.protection[k]}).length;
 var total=LESSONS.length+CTF.length+REVIEWS.length+MISSIONS.length+PC_CHECKS.length;
 var completed=doneLessons+doneFlags+doneReviews+doneMissions+doneChecks;
 var pct=Math.round(completed/total*100);
 $('masteryPct').textContent=pct+'%';$('masteryBar').style.width=pct+'%';
 $('masteryRank').textContent=RANKS[Math.min(Math.floor(P.xp/500),RANKS.length-1)];
 $('masteryLessons').textContent=doneLessons+' / '+LESSONS.length;
 $('masteryLabs').textContent=(doneFlags+doneReviews)+' / '+(CTF.length+REVIEWS.length);
 $('masteryMissions').textContent=doneMissions+' / '+MISSIONS.length;
 $('masteryChecks').textContent=doneChecks+' / '+PC_CHECKS.length;
 $('masteryMessage').textContent=completed+' of '+total+' learning and defence activities completed. This is a learning-progress measure, not a score of how secure your device is.';
 var mb=$('missionBox');mb.textContent='';
 MISSIONS.forEach(function(m){
   var c=mk('div','card'),complete=!!P.missions[m.id];
   var hd=mk('div','hdr');hd.appendChild(mk('h3','',m.title));hd.appendChild(mk('span','tag '+(complete?'good':'none'),complete?'Completed · +40 XP':m.area));c.appendChild(hd);
   c.appendChild(mk('p','small',m.scenario));
   var choices=mk('div','opts-list');
   m.choices.forEach(function(choice,i){
     var b=btn(choice,'choice',function(){
       if(P.missions[m.id])return;
       if(i===m.answer){P.missions[m.id]=true;saveP();addXP(40);renderProgress();}
       else{b.classList.add('wrong');b.disabled=true;}
     });
     if(complete){b.disabled=true;if(i===m.answer)b.classList.add('right');}
     choices.appendChild(b);
   });c.appendChild(choices);
   if(complete)c.appendChild(mk('p','good small',m.why));
   else c.appendChild(mk('p','muted small','Choose the safest defensive response. Correct completion earns 40 XP.'));
   mb.appendChild(c);
 });
 var pc=$('pcChecklist');pc.textContent='';
 PC_CHECKS.forEach(function(item){
   var lab=mk('label',''),cb=mk('input','');cb.type='checkbox';cb.checked=!!P.protection[item.id];
   var wrap=mk('span','t');wrap.appendChild(mk('span','',item.title));wrap.appendChild(mk('span','muted small',item.detail));
   cb.addEventListener('change',function(){
     if(cb.checked&&!P.protection[item.id]){P.protection[item.id]=true;if(!P.protectionEarned[item.id]){P.protectionEarned[item.id]=true;addXP(10);}}
     else if(!cb.checked){delete P.protection[item.id];saveP();}
     saveP();renderProgress();
   });lab.appendChild(cb);lab.appendChild(wrap);pc.appendChild(lab);
 });
 $('pcDone').textContent=doneChecks+' / '+PC_CHECKS.length;
 $('pcPercent').textContent=Math.round(doneChecks/PC_CHECKS.length*100)+'%';
 renderIncident();
}

/* ---------- Gemini AI mentor, quiz and code studio ---------- */
var chat=[];
async function aiRequest(task,payload){
  var response=await fetch('/api/gemini',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task:task,payload:payload})});
  var data={};try{data=await response.json()}catch(e){}
  if(!response.ok)throw new Error(data.error||'CyberShield cloud AI service is unavailable.');
  return data;
}
async function askMentor(q){
  if(!q.trim())return;
  var b=$('aiAsk');b.disabled=true;var hist=chat.slice(-6).map(function(m){return (m.role==='user'?'Student: ':'Mentor: ')+m.content}).join('\n');
  chat.push({role:'user',content:q});$('aiOut').hidden=false;$('aiOutQ').textContent=q;$('aiOutA').textContent='Thinking...';
  try{var r=await aiRequest('mentor',{question:q,history:hist});var answer=r.text||'No response received.';$('aiOutA').textContent=answer;chat.push({role:'assistant',content:answer});}
  catch(e){$('aiOutA').textContent=e.message||'Could not contact Gemini. Check the server setup and try again.';}
  b.disabled=false;
}
$('aiAsk').addEventListener('click',function(){askMentor($('aiQ').value)});
document.querySelectorAll('.chipbtn').forEach(function(c){c.addEventListener('click',function(){$('aiQ').value=c.getAttribute('data-q');askMentor(c.getAttribute('data-q'))})});
$('aiGen').addEventListener('click',async function(){
  var topic=$('aiTopic').value.trim().slice(0,120);if(!topic){$('aiTopic').focus();return;}
  var n=parseInt($('aiCount').value,10)||5,lvl=$('aiLevel').value,box=$('aiQuizBox'),b=this;b.disabled=true;box.textContent='Creating your quiz...';
  try{var r=await aiRequest('quiz',{topic:topic,level:lvl,count:n});var data=r.result||JSON.parse(r.text||'[]');
    var qs=(Array.isArray(data)?data:[]).filter(function(x){return x&&typeof x.q==='string'&&Array.isArray(x.options)&&x.options.length===4&&Number.isInteger(x.answer)&&x.answer>=0&&x.answer<4}).map(function(x){return {q:x.q,o:x.options.map(String),a:x.answer,e:String(x.explain||'')}});
    if(!qs.length)throw new Error('Gemini returned an invalid quiz. Try again.');
    box.textContent='';runQuiz(box,qs,function(score,total){box.textContent='';box.appendChild(mk('span','label','Result: '+topic));box.appendChild(mk('h2','',score+' of '+total+' correct'));box.appendChild(mk('p','muted',score?'You earned '+(score*5)+' XP.':'Review the topic and try again.'));P.ai+=score;saveP();if(score)addXP(score*5);box.appendChild(btn('New quiz on this topic','btn primary',function(){$('aiGen').click()}));});
  }catch(e){box.textContent=e.message||'Could not create quiz. Try again.';}b.disabled=false;
});
$('codeReview').addEventListener('click',async function(){
  var code=$('codeInput').value,task=$('codeTask').value.trim(),language=$('codeLanguage').value,b=this;
  if(!code.trim()){ $('codeInput').focus();$('codeExplanation').textContent='Paste code before requesting a review.';return; }
  if(!task){$('codeTask').focus();$('codeExplanation').textContent='Describe what you want reviewed or fixed.';return;}
  b.disabled=true;$('codeApply').disabled=true;$('codeExplanation').textContent='Gemini is reviewing your code...';$('codeFixed').value='';
  try{var r=await aiRequest('code',{code:code,task:task,language:language});var x=r.result||{};
    if(typeof x.fixedCode!=='string'||typeof x.summary!=='string')throw new Error('Gemini returned an incomplete suggestion. Try again.');
    $('codeFixed').value=x.fixedCode;$('codeExplanation').textContent=x.summary+(Array.isArray(x.issues)&&x.issues.length?'\n\nFindings:\n• '+x.issues.join('\n• '):'');$('codeApply').disabled=false;
  }catch(e){$('codeExplanation').textContent=e.message||'Code review failed. Check the backend and try again.';}
  b.disabled=false;
});
$('codeApply').addEventListener('click',function(){if(!$('codeFixed').value.trim())return;$('codeInput').value=$('codeFixed').value;$('codeApply').disabled=true;$('codeExplanation').textContent+='\n\nThe suggestion has been copied into the editor. Review it before using it.';});
$('codeReset').addEventListener('click',function(){$('codeFixed').value='';$('codeExplanation').textContent='Suggestion cleared. Your original code is unchanged.';$('codeApply').disabled=true;});
(async function checkGemini(){
  try{var r=await fetch('/api/health',{cache:'no-store'});var d=await r.json();$('aiOff').hidden=true;$('aiOn').hidden=false;
    if(!d.geminiConfigured){$('aiOut').hidden=false;$('aiOutQ').textContent='Gemini setup';$('aiOutA').textContent='CyberShield server is running, but its Gemini API key has not been configured yet.';}
  }catch(e){$('aiOff').hidden=false;$('aiOn').hidden=true;$('aiOffMsg').textContent='Gemini backend is not available yet. Deploy the CyberShield server and configure GEMINI_API_KEY in the hosting environment. Do not place the key in this HTML file.';}
})();

/* ---------- Project Workbench ---------- */
var projectTemplates={
 blank:{lang:'HTML',file:'index.html',brief:'Start with a blank file and build something of your choice.',code:''},
 portfolio:{lang:'HTML',file:'index.html',brief:'Build a simple portfolio with an introduction, skills and project cards.',code:'<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>My Portfolio</title>\n  <style>body{font-family:system-ui;max-width:760px;margin:48px auto;padding:0 20px;line-height:1.6} .card{padding:16px;border:1px solid #ddd;border-radius:12px;margin:12px 0}</style>\n</head>\n<body>\n  <h1>Hello, I am a student developer</h1>\n  <p>I am learning to build useful projects.</p>\n  <h2>My projects</h2>\n  <div class="card">My first project will go here.</div>\n</body>\n</html>'},
 awareness:{lang:'HTML',file:'index.html',brief:'Create a cyber-safety awareness page with tips for recognising suspicious messages.',code:'<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stay Safer Online</title></head>\n<body>\n  <main>\n    <h1>Stay Safer Online</h1>\n    <p>Pause before you click. Check the sender and destination.</p>\n    <h2>Three useful habits</h2>\n    <ul><li>Use unique passwords.</li><li>Turn on multi-factor authentication.</li><li>Keep your devices updated.</li></ul>\n  </main>\n</body>\n</html>'},
 python:{lang:'Python',file:'study_tracker.py',brief:'Write a small Python program that tracks study topics in a list.',code:'topics = []\n\n# Add a topic you want to study\ntopics.append("Python basics")\ntopics.append("HTML structure")\n\nprint("My study topics:")\nfor topic in topics:\n    print("-", topic)'},
 logparser:{lang:'Python',file:'sample_log_analyser.py',brief:'Analyse fictional log lines supplied inside your code. Do not use this on real systems without permission.',code:'sample_logs = [\n    "2026-01-01 09:00 LOGIN_SUCCESS student1",\n    "2026-01-01 09:02 LOGIN_FAILED student2",\n    "2026-01-01 09:03 LOGIN_FAILED student2",\n    "2026-01-01 09:05 LOGIN_SUCCESS student3",\n]\n\nfailed = 0\nfor line in sample_logs:\n    if "LOGIN_FAILED" in line:\n        failed += 1\n\nprint("Failed sign-ins in sample:", failed)'}
};
function setProjectTemplate(key){var t=projectTemplates[key]||projectTemplates.blank;$('projectLanguage').value=t.lang;$('projectFilename').value=t.file;$('projectBrief').textContent=t.brief;$('projectCode').value=t.code;saveProject(false);if(t.lang==='HTML')previewProject();}
function saveProject(show){store('cs_project_code',$('projectCode').value);store('cs_project_lang',$('projectLanguage').value);store('cs_project_file',$('projectFilename').value);if(show)$('projectStatus').textContent='Saved locally on this device.';}
function previewProject(){if($('projectLanguage').value!=='HTML'){$('projectStatus').textContent='Choose HTML to use the live preview.';return;}var src=$('projectCode').value;var policy="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline';";var safe='<!doctype html><meta http-equiv="Content-Security-Policy" content="'+policy+'">'+src;$('projectPreview').srcdoc=safe;$('projectStatus').textContent='Preview updated in an isolated frame.';}
$('projectStarter').addEventListener('change',function(){setProjectTemplate(this.value)});
$('projectCode').addEventListener('input',function(){saveProject(false);$('projectStatus').textContent='Unsaved changes are being stored locally as you type.';});
$('projectLanguage').addEventListener('change',function(){saveProject(false);var ext={HTML:'html',CSS:'css',JavaScript:'js',Python:'py',Java:'java',C:'c','C++':'cpp'}[this.value]||'txt';$('projectFilename').value='main.'+ext;$('projectStatus').textContent='Language changed. Press Run code to execute or preview it.';});
$('projectClearOutput').addEventListener('click',function(){$('projectOutput').textContent='Output cleared.';});
async function runProjectCode(){
 var lang=$('projectLanguage').value,code=$('projectCode').value,out=$('projectOutput'),btn=$('projectRun');
 if(!code.trim()){out.textContent='Write some code first.';return;} btn.disabled=true;out.textContent='Running '+lang+'...';
 try{
  if(lang==='HTML'){previewProject();out.textContent='HTML loaded in the isolated preview below.';}
  else if(lang==='CSS'){var doc='<!doctype html><meta charset="utf-8"><style>'+code+'
/* CyberShield independent general-purpose local Ollama chat */
#generalOllamaChat{margin-top:20px}
#generalOllamaChat .og-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}
#generalOllamaChat .og-title{margin:0 0 5px;font:600 18px var(--font-display)}
#generalOllamaChat .og-sub{margin:0;color:var(--muted);font-size:13px}
#generalOllamaChat .og-controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:14px 0}
#generalOllamaChat select,#generalOllamaChat textarea{font:inherit;color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px}
#generalOllamaChat select{min-width:190px;max-width:100%}
#generalOllamaChat .og-status{font-size:12px;color:var(--muted);min-height:20px;margin:5px 0 10px}
#generalOllamaChat .og-messages{height:300px;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:12px;background:var(--bg);border:1px solid var(--line);border-radius:12px}
#generalOllamaChat .og-msg{max-width:92%;padding:10px 12px;border-radius:12px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5;font-size:14px}
#generalOllamaChat .og-msg.user{align-self:flex-end;background:color-mix(in srgb,var(--accent) 20%,var(--surface));border:1px solid color-mix(in srgb,var(--accent) 35%,var(--line))}
#generalOllamaChat .og-msg.assistant{align-self:flex-start;background:var(--surface2);border:1px solid var(--line)}
#generalOllamaChat .og-compose{display:flex;gap:9px;align-items:flex-end;margin-top:10px}
#generalOllamaChat textarea{flex:1;min-width:0;min-height:48px;max-height:130px;resize:vertical}
#generalOllamaChat .og-note{margin:9px 0 0;color:var(--muted);font-size:11px;line-height:1.5}
@media(max-width:640px){#generalOllamaChat .og-compose{flex-direction:column;align-items:stretch}#generalOllamaChat .og-compose button{width:100%}#generalOllamaChat .og-messages{height:250px}}

</style><main style="font-family:system-ui;padding:24px"><h1>CSS preview</h1><p>This sample text shows your CSS styles.</p><button>Example button</button></main>';$('projectPreview').srcdoc=doc;out.textContent='CSS applied to the sample page in the isolated preview.';}
  else if(lang==='JavaScript'){
   var frame=document.createElement('iframe');frame.sandbox='allow-scripts';frame.hidden=true;document.body.appendChild(frame);
   var payload=JSON.stringify(code);
   var bootstrap='const lines=[];console.log=(...a)=>lines.push(a.map(x=>typeof x==="object"?JSON.stringify(x):String(x)).join(" "));try{(new Function('+payload+'))();parent.postMessage({kind:"cs-result",lines},"*")}catch(e){parent.postMessage({kind:"cs-error",error:e.message},"*")}';
   var scriptUrl=URL.createObjectURL(new Blob([bootstrap],{type:'text/javascript'}));
   frame.srcdoc='<!doctype html><script src="'+scriptUrl+'"><\\/script>';
   await new Promise(function(resolve){var done=false;var timer;function finish(msg){if(done)return;done=true;window.removeEventListener('message',listener);clearTimeout(timer);URL.revokeObjectURL(scriptUrl);frame.remove();out.textContent=msg;resolve();}function listener(ev){if(ev.source!==frame.contentWindow||!ev.data||!String(ev.data.kind).startsWith('cs-'))return;finish(ev.data.kind==='cs-error'?'Error: '+ev.data.error:(ev.data.lines.join('\\n')||'Program finished. No console output.'));}window.addEventListener('message',listener);timer=setTimeout(function(){finish('Execution timed out after 3 seconds.');},3000);});
  }
  else if(lang==='Python'){
   if(!window.loadPyodide){await new Promise(function(resolve,reject){var sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js';sc.onload=resolve;sc.onerror=function(){reject(new Error('Could not load Pyodide. Check your internet connection.'));};document.head.appendChild(sc);});}
   if(!window.__csPyodide)window.__csPyodide=await loadPyodide();var py=window.__csPyodide;window.__csPyOut='';py.setStdout({batched:function(t){window.__csPyOut+=t+'\n';}});try{await py.runPythonAsync(code);out.textContent=window.__csPyOut||'Python finished. No printed output.';}catch(e){out.textContent='Python error: '+e.message;}
  }
  else {
   var cfg={Java:{language:'java',filename:'Main.java'},C:{language:'c',filename:'main.c'},'C++':{language:'cpp',filename:'main.cpp'}}[lang];if(!cfg)throw new Error('Execution is not configured for this language.');
   throw new Error('Remote execution is paused while an isolated, privacy-reviewed execution service is designed. Your code stays in this browser. You can still edit, save, download and preview supported HTML projects.');
  }
 }catch(e){out.textContent='Could not run code: '+(e.message||String(e));}
 finally{btn.disabled=false;$('projectStatus').textContent='Execution finished. Review the output and any errors.';}
}
$('projectRun').addEventListener('click',runProjectCode);
$('projectSave').addEventListener('click',function(){saveProject(true)});
$('projectPreviewBtn').addEventListener('click',previewProject);
$('projectClear').addEventListener('click',function(){if(confirm('Clear the current editor contents?')){$('projectCode').value='';saveProject(true);$('projectPreview').srcdoc='<p style="font-family:system-ui;padding:20px">Editor cleared.</p>'}});
$('projectDownload').addEventListener('click',function(){var name=$('projectFilename').value.trim().replace(/[^a-zA-Z0-9._-]/g,'_')||'project.txt';var blob=new Blob([$('projectCode').value],{type:'text/plain;charset=utf-8'});var url=URL.createObjectURL(blob);var a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);$('projectStatus').textContent='Download prepared: '+name;});
$('projectAskAI').addEventListener('click',async function(){var code=$('projectCode').value;if(!code.trim()){$('projectStatus').textContent='Write some code first.';return;}var b=this;b.disabled=true;$('projectStatus').textContent='Sending your code to your local AI model for review...';try{var r=await aiRequest('code',{code:code,task:'Review this student project. Explain the most important improvements in beginner-friendly language. Identify bugs and suggest a corrected version only if useful. Do not add offensive or real-world intrusion functionality.',language:$('projectLanguage').value});var x=r.result||{};if(typeof x.summary!=='string')throw new Error('Ollama returned no review.');$('projectStatus').textContent='Ollama review: '+x.summary+(Array.isArray(x.issues)&&x.issues.length?' Findings: '+x.issues.join(' | '):'');}catch(e){$('projectStatus').textContent=e.message||'Ollama review unavailable. Check the secure backend.';}b.disabled=false;});
(function restoreProject(){var saved=store('cs_project_code');if(saved!==null){$('projectCode').value=saved;$('projectLanguage').value=store('cs_project_lang')||'HTML';$('projectFilename').value=store('cs_project_file')||'index.html';$('projectStatus').textContent='Restored your last locally saved project.';}else setProjectTemplate('blank');})();


/* ---------- Written + practical assessments ---------- */
var assessmentBank={
 written:{title:'Written knowledge test',description:'10 multiple-choice questions on core cybersecurity knowledge.',questions:[
  {q:'What is the safest approach to passwords?',o:['Reuse one memorable password','Use a unique, long password for every account','Share passwords with a friend','Use your birthday'],a:1,e:'Unique, long passwords reduce the chance that one exposed password unlocks several accounts. A password manager can help.'},
  {q:'You receive an unexpected message asking you to sign in urgently. What should you do?',o:['Tap the link immediately','Reply with your password','Open the official app or type the known website address yourself','Forward it to everyone'],a:2,e:'Avoid the message link. Verify through an official app or independently known website.'},
  {q:'What does multi-factor authentication (MFA) add?',o:['A second type of proof of identity','A faster internet connection','A public profile','Automatic backups'],a:0,e:'MFA asks for another factor, such as an authenticator approval or security key, in addition to a password.'},
  {q:'Why should software updates be installed?',o:['They only change wallpaper','They can fix known security weaknesses','They remove the need for passwords','They make every file public'],a:1,e:'Updates often include security patches that close vulnerabilities.'},
  {q:'Which backup plan is more resilient?',o:['No backups','Only one copy on the same laptop','Separate copies, including one protected or offline copy','Email every file to strangers'],a:2,e:'Separate protected backups help when a device is lost, damaged or affected by malware.'},
  {q:'What is phishing?',o:['A way to cool a computer','A deceptive attempt to obtain information or prompt unsafe actions','A file backup method','A type of screen'],a:1,e:'Phishing uses deceptive messages or websites to trick people into revealing information or taking risky actions.'},
  {q:'Which information should never be pasted into an untrusted website or chatbot?',o:['A public weather forecast','A made-up example','Passwords and API keys','A general question'],a:2,e:'Keep credentials, API keys and private personal data secret. Use placeholders in examples.'},
  {q:'A device may be infected. What is a sensible first response?',o:['Install random cleanup tools from adverts','Tell a trusted adult or IT support and follow an approved response plan','Keep entering passwords','Ignore all alerts'],a:1,e:'Get trusted support and follow an incident-response plan. Avoid unknown downloads or further sensitive activity on the device.'},
  {q:'What is the purpose of a firewall?',o:['To manage or filter network traffic using rules','To make passwords visible','To charge a battery','To write documents'],a:0,e:'A firewall applies traffic rules to help control network communications.'},
  {q:'What does the principle of least privilege mean?',o:['Give everyone administrator access','Give accounts only the access needed for their tasks','Disable all security controls','Use the same account for everyone'],a:1,e:'Limiting permissions reduces the impact of mistakes or compromised accounts.'}
 ]},
 practical:{title:'Practical decision test',description:'Apply your knowledge to six safe simulated situations. Choose the best action for each one.',questions:[
  {q:'SIMULATION 1 — Suspicious delivery message\nA text says a parcel is waiting and asks you to pay a small fee through an unfamiliar link. What is the best action?',o:['Open the link and enter card details','Check delivery status through the courier’s official app or website','Reply with your home address','Forward the link to classmates'],a:1,e:'Verify independently using an official channel. Do not enter payment or personal details through an unexpected link.'},
  {q:'SIMULATION 2 — Account alert\nYou receive a login approval request you did not initiate. What should you do?',o:['Approve it to make the alert disappear','Deny it, secure the account through the official service and tell a trusted adult if needed','Share the code with the person who messaged you','Turn off all account security'],a:1,e:'Deny unexpected requests. Change credentials through the official service and review account security.'},
  {q:'SIMULATION 3 — Shared computer\nYou finish using a shared computer to check your school account. What should you do?',o:['Leave the account signed in','Save your password in the browser','Sign out and make sure no private files remain open','Tell the next person your password'],a:2,e:'Sign out, close private pages and avoid saving credentials on shared devices.'},
  {q:'SIMULATION 4 — Security log\nA fictional log shows repeated failed sign-in attempts for one account. What is the best interpretation?',o:['It proves the account was successfully accessed','It is an alert worth investigating with approved account-security tools','It means the computer is broken','It should be posted publicly with the username'],a:1,e:'Repeated failures may indicate mistyped credentials or suspicious activity. Investigate safely without exposing account details.'},
  {q:'SIMULATION 5 — Unknown USB drive\nYou find a USB drive in a classroom. What should you do?',o:['Plug it into your laptop to identify its owner','Give it to the teacher or IT support without connecting it','Copy its files to your phone','Leave it plugged into a school computer'],a:1,e:'Do not connect unknown storage devices. Hand it to a responsible adult or IT support.'},
  {q:'SIMULATION 6 — Website privacy\nA practice website asks for your real full name, home address and password even though the exercise does not need them. What should you do?',o:['Enter everything to continue','Use someone else’s details','Stop and ask a trusted adult or instructor whether the site is legitimate and necessary','Post the details in a public chat'],a:2,e:'Share only necessary information with trusted services. Stop and verify unexpected requests for sensitive data.'}
 ]}
};
var testMode='written',testIndex=0,testAnswers=[],testSubmitted=false;
function bestKey(mode){return 'cs_test_best_'+mode}
function updateTestBest(){['written','practical'].forEach(function(m){var v=store(bestKey(m));var el=$(m+'Best');if(el)el.textContent=v===null?'Not attempted':v+'/'+assessmentBank[m].questions.length;});}
function chooseTest(mode){testMode=mode;var b=assessmentBank[mode];$('writtenTab').setAttribute('aria-pressed',mode==='written');$('practicalTab').setAttribute('aria-pressed',mode==='practical');$('testHeading').textContent=b.title;$('testDescription').textContent=b.description;$('startTest').textContent='Start '+(mode==='written'?'written':'practical')+' test';$('testIntro').hidden=false;$('testArea').hidden=true;$('testResult').hidden=true;}
function startAssessment(){testIndex=0;testAnswers=Array(assessmentBank[testMode].questions.length).fill(null);testSubmitted=false;$('testIntro').hidden=true;$('testResult').hidden=true;$('testArea').hidden=false;renderAssessmentQuestion();}
function renderAssessmentQuestion(){var q=assessmentBank[testMode].questions[testIndex],box=$('testQuestion');box.textContent='';$('testProgress').textContent='Question '+(testIndex+1)+' of '+assessmentBank[testMode].questions.length;$('testModeTag').textContent=testMode==='written'?'Written':'Practical';$('testProgressBar').style.width=(testIndex/assessmentBank[testMode].questions.length*100)+'%';$('testFeedback').textContent='';$('testNext').disabled=true;$('testNext').textContent=testIndex===assessmentBank[testMode].questions.length-1?'Finish test':'Submit answer';
 var prompt=document.createElement('h3');prompt.textContent=q.q;box.appendChild(prompt);var opts=document.createElement('div');opts.className='opts-list';q.o.forEach(function(opt,i){var label=document.createElement('label');label.className='test-option';var radio=document.createElement('input');radio.type='radio';radio.name='assessmentAnswer';radio.value=String(i);radio.checked=testAnswers[testIndex]===i;radio.addEventListener('change',function(){testAnswers[testIndex]=i;$('testNext').disabled=false;});var span=document.createElement('span');span.textContent=opt;label.appendChild(radio);label.appendChild(span);opts.appendChild(label);});box.appendChild(opts);}
function submitAssessmentAnswer(){if(testAnswers[testIndex]===null)return;var q=assessmentBank[testMode].questions[testIndex];if(!testSubmitted){testSubmitted=true;var correct=testAnswers[testIndex]===q.a;$('testFeedback').className='test-feedback';$('testFeedback').textContent=(correct?'Correct. ':'Not quite. ')+q.e;$('testNext').textContent=testIndex===assessmentBank[testMode].questions.length-1?'See results':'Next question';return;}testSubmitted=false;if(testIndex<assessmentBank[testMode].questions.length-1){testIndex++;renderAssessmentQuestion();}else finishAssessment();}
function finishAssessment(){var qs=assessmentBank[testMode].questions,score=qs.reduce(function(n,q,i){return n+(testAnswers[i]===q.a?1:0)},0),old=Number(store(bestKey(testMode))||0);if(score>old)store(bestKey(testMode),String(score));$('testArea').hidden=true;$('testResult').hidden=false;$('testProgressBar').style.width='100%';$('testScore').textContent=score+' / '+qs.length;$('testSummary').textContent=score===qs.length?'Excellent work—you demonstrated strong understanding.':score>=Math.ceil(qs.length*.7)?'Good effort. Review the explanations for any missed questions.':'Keep learning and try again. Review the related lessons before your next attempt.';var review=$('testReview');review.textContent='';qs.forEach(function(q,i){var item=document.createElement('div');item.className='test-q';var h=document.createElement('b');h.textContent=(i+1)+'. '+q.q;var ans=document.createElement('p');ans.textContent='Your answer: '+(testAnswers[i]===null?'Not answered':q.o[testAnswers[i]]);var explain=document.createElement('p');explain.className='muted small';explain.textContent=(testAnswers[i]===q.a?'Correct. ':'Correct answer: '+q.o[q.a]+'. ')+q.e;item.appendChild(h);item.appendChild(ans);item.appendChild(explain);review.appendChild(item);});if(score>0)addXP(score*5);updateTestBest();}
$('writtenTab').addEventListener('click',function(){chooseTest('written')});$('practicalTab').addEventListener('click',function(){chooseTest('practical')});$('startTest').addEventListener('click',startAssessment);$('testNext').addEventListener('click',submitAssessmentAnswer);$('testExit').addEventListener('click',function(){chooseTest(testMode)});$('testRetry').addEventListener('click',startAssessment);updateTestBest();

// CyberShield account flows: email verification, registration, sign-in and secure sessions.
var accountMode='login',emailCheckPassed=false,emailCodeSentTo='',accountCsrfToken='';
function accountNotice(title,body){$('accountNotice').textContent=title+(body?' — '+body:'');}
function setAccountMode(mode){
 accountMode=mode;
 $('loginMode').setAttribute('aria-pressed',mode==='login');
 $('registerMode').setAttribute('aria-pressed',mode==='register');
 $('accountSubmit').textContent=mode==='login'?'Sign in':'Create account';
 $('accountPassword').setAttribute('autocomplete',mode==='login'?'current-password':'new-password');
 $('accountPassword').placeholder=mode==='login'?'Your password':'Choose at least 12 characters';
 $('checkEmail').hidden=mode!=='register';
 $('accountOtp').hidden=mode!=='register';
 $('verifyEmailCode').hidden=mode!=='register';
 $('emailState').hidden=mode!=='register';
 $('emailHelp').hidden=mode!=='register';
 if(mode==='login'){emailCheckPassed=false;emailCodeSentTo='';$('accountOtp').value='';$('accountOtp').disabled=true;$('verifyEmailCode').disabled=true;showEmailState('none','Not needed','Email verification is required when creating an account.');accountNotice('Sign in with your registered email and password.');}
 else {accountNotice('Create an account','First verify that you can access your email inbox.');}
}
$('loginMode').addEventListener('click',function(){setAccountMode('login')});
$('registerMode').addEventListener('click',function(){setAccountMode('register')});
function showEmailState(cls,label,help){$('emailState').className='tag '+cls;$('emailState').textContent=label;$('emailHelp').textContent=help;}
async function accountRequest(path,payload,csrf){
 var headers={'Content-Type':'application/json'};
 if(csrf)headers['X-CSRF-Token']=csrf;
 var response=await fetch(path,{method:'POST',credentials:'same-origin',headers:headers,body:JSON.stringify(payload||{})});
 var data=await response.json().catch(function(){return {};});
 if(!response.ok)throw new Error(data.error||'Account request failed.');
 return data;
}
async function checkAccountEmail(){
 var raw=$('accountEmail').value.trim().toLowerCase();
 emailCheckPassed=false;emailCodeSentTo='';$('accountOtp').value='';$('accountOtp').disabled=true;$('verifyEmailCode').disabled=true;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw)){showEmailState('bad','Invalid format','Enter an email address in the format name@example.com.');return;}
 showEmailState('warn','Sending code…','Contacting the CyberShield email verification service.');$('checkEmail').disabled=true;
 try{var data=await accountRequest('/api/auth/send-code',{email:raw});emailCodeSentTo=raw;$('accountOtp').disabled=false;$('verifyEmailCode').disabled=false;showEmailState('warn','Code sent','If eligible, a code was sent. Check your inbox and spam folder. It expires in 10 minutes.');accountNotice('Verification code sent','Enter the six-digit code sent to '+raw+'.');}
 catch(e){showEmailState('bad','Could not send',e.message);accountNotice('Email verification unavailable',e.message);}
 finally{$('checkEmail').disabled=false;}
}
$('checkEmail').addEventListener('click',checkAccountEmail);
$('verifyEmailCode').addEventListener('click',async function(){
 var email=$('accountEmail').value.trim().toLowerCase(),code=$('accountOtp').value.trim();
 if(!emailCodeSentTo||email!==emailCodeSentTo){showEmailState('warn','Send a new code','The email address changed. Send a new verification code.');return;}
 if(!/^\d{6}$/.test(code)){showEmailState('bad','Invalid code format','Enter the six-digit code from your email.');return;}
 var button=this;button.disabled=true;
 try{var data=await accountRequest('/api/auth/verify-code',{email:email,code:code});if(!data.verified)throw new Error('Code could not be verified. Request a new one if it expired.');emailCheckPassed=true;showEmailState('good','Inbox verified','You have proved access to this inbox.');$('accountOtp').disabled=true;$('verifyEmailCode').disabled=true;accountNotice('Email verified','You can now create your account.');}
 catch(e){showEmailState('bad','Not verified',e.message);accountNotice('Verification failed',e.message);}
 finally{button.disabled=false;}
});
$('accountEmail').addEventListener('input',function(){
 emailCheckPassed=false;emailCodeSentTo='';$('accountOtp').value='';$('accountOtp').disabled=true;$('verifyEmailCode').disabled=true;
 if(accountMode==='register')showEmailState('none','Not checked','Send a one-time code to prove you can access this inbox.');
});
function showAuthenticated(data){
 accountCsrfToken=data.csrfToken||accountCsrfToken;
 $('accountLogout').hidden=false;
 $('accountSubmit').hidden=true;
 $('accountPassword').value='';$('accountPassword').disabled=true;
 $('accountEmail').value=data.user&&data.user.email||$('accountEmail').value;
 $('accountEmail').disabled=true;
 $('loginMode').disabled=true;$('registerMode').disabled=true;
 accountNotice('Signed in as '+(data.user&&data.user.email||'your account'),'Your session is stored in a secure, HTTP-only cookie.');
}
function showSignedOut(){
 accountCsrfToken='';$('accountLogout').hidden=true;$('accountSubmit').hidden=false;
 $('accountPassword').disabled=false;$('accountEmail').disabled=false;
 $('loginMode').disabled=false;$('registerMode').disabled=false;
}
$('accountForm').addEventListener('submit',async function(e){
 e.preventDefault();
 var email=$('accountEmail').value.trim().toLowerCase(),password=$('accountPassword').value;
 if(accountMode==='register'&&!emailCheckPassed){accountNotice('Verify your email first','Send and enter the one-time code before creating an account.');return;}
 if(password.length<12||password.length>128){accountNotice('Password requirements','Use between 12 and 128 characters.');return;}
 var button=$('accountSubmit');button.disabled=true;
 try{
  var data=await accountRequest(accountMode==='register'?'/api/auth/register':'/api/auth/login',{email:email,password:password});
  $('accountPassword').value='';showAuthenticated(data);
 }catch(error){$('accountPassword').value='';accountNotice('Could not '+(accountMode==='register'?'create account':'sign in'),error.message);}
 finally{button.disabled=false;}
});
$('accountLogout').addEventListener('click',async function(){
 var button=this;button.disabled=true;
 try{await accountRequest('/api/auth/logout',{},accountCsrfToken);showSignedOut();accountNotice('Signed out','Your session has been closed.');}
 catch(error){accountNotice('Could not sign out',error.message);}
 finally{button.disabled=false;}
});
(async function restoreAccountSession(){
 try{
  var response=await fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store'});
  var data=await response.json().catch(function(){return {};});
  if(response.ok&&data.authenticated)showAuthenticated(data);
 }catch(_){}
})();
setAccountMode('login');


/* Independent general-purpose Gemini chat. No visitor browser connects to the owner's device. */
(function initGeneralCloudChat(){
  var root=document.getElementById("generalOllamaChat");if(!root)return;
  var status=document.getElementById("ollamaGeneralStatus");
  var messages=document.getElementById("ollamaGeneralMessages");
  var input=document.getElementById("ollamaGeneralInput");
  var send=document.getElementById("ollamaGeneralSend");
  var clear=document.getElementById("ollamaGeneralClear");
  var history=[],busy=false;
  function setStatus(message,error){status.textContent=message;status.style.color=error?"var(--bad)":""}
  function addBubble(role,text){var node=document.createElement("div");node.className="og-msg "+role;node.textContent=text;messages.appendChild(node);messages.scrollTop=messages.scrollHeight;return node}
  async function sendMessage(){
    var prompt=input.value.trim();if(!prompt||busy)return;
    history.push({role:"user",content:prompt});addBubble("user",prompt);input.value="";
    busy=true;send.disabled=true;input.disabled=true;send.textContent="Thinking…";
    var pending=addBubble("assistant","Thinking…");
    try{
      var response=await fetch("/api/gemini",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({task:"chat",payload:{messages:history.slice(-20)}})});
      var data={};try{data=await response.json()}catch(e){}
      if(!response.ok)throw new Error(data.error||("Cloud AI API returned HTTP "+response.status+"."));
      var answer=(data.text||data.reply||"").trim();
      if(!answer)throw new Error("The cloud AI service returned an empty response.");
      pending.textContent=answer;history.push({role:"assistant",content:answer});if(history.length>24)history=history.slice(-24);
      setStatus("Connected to CyberShield cloud AI.");
    }catch(error){
      pending.textContent="I could not get a reply: "+error.message;
      setStatus("Cloud AI is not configured or is temporarily unavailable. The website does not use the owner's laptop.",true);
    }finally{busy=false;send.disabled=false;input.disabled=false;send.textContent="Send";input.focus()}
  }
  send.addEventListener("click",sendMessage);
  input.addEventListener("keydown",function(event){if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();sendMessage()}});
  clear.addEventListener("click",function(){history=[];messages.innerHTML="";addBubble("assistant","Chat cleared. What would you like to talk about?");setStatus("Conversation cleared.")});
})();

/* ---------- CyberShield Nexus: constrained specialist agents ---------- */
(function initNexusAgents(){
  var button=document.getElementById('nexusAgentRun');
  if(!button)return;
  var role=document.getElementById('nexusAgentRole');
  var question=document.getElementById('nexusAgentQuestion');
  var output=document.getElementById('nexusAgentOutput');
  var title=document.getElementById('nexusAgentOutputTitle');
  var answer=document.getElementById('nexusAgentOutputText');
  var names={
    'security-analyst':'Defensive Security Analyst',
    'code-reviewer':'Secure Code Reviewer',
    'learning-coach':'Cyber Academy Coach',
    'project-planner':'Engineering Project Planner'
  };
  button.addEventListener('click',async function(){
    var prompt=question.value.trim();
    if(!prompt){question.focus();return;}
    button.disabled=true;button.textContent='Working…';
    output.hidden=false;title.textContent=names[role.value]||'Nexus specialist';
    answer.textContent='Preparing a response…';
    try{
      var response=await fetch('/api/gemini',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task:'agent',payload:{role:role.value,question:prompt}})});
      var data=await response.json().catch(function(){return {}});
      if(!response.ok)throw new Error(data.error||('Request failed with HTTP '+response.status));
      if(typeof data.text!=='string'||!data.text.trim())throw new Error('The specialist returned an empty response.');
      answer.textContent=data.text;
    }catch(error){
      answer.textContent='The specialist is unavailable: '+(error.message||'Please try again later.');
    }finally{button.disabled=false;button.textContent='Ask specialist'}
  });
})();
/* ---------- CyberShield Nexus: multi-agent coordinator ---------- */
(function initNexusCoordinator(){
  var button=document.getElementById('nexusTeamRun');
  if(!button)return;
  var mode=document.getElementById('nexusTeamMode');
  var question=document.getElementById('nexusTeamQuestion');
  var status=document.getElementById('nexusTeamStatus');
  var result=document.getElementById('nexusTeamResult');
  var answer=document.getElementById('nexusTeamAnswer');
  var reports=document.getElementById('nexusTeamReports');
  button.addEventListener('click',async function(){
    var prompt=question.value.trim();
    if(!prompt){question.focus();status.textContent='Enter a task or question first.';return;}
    button.disabled=true;button.textContent='Coordinating…';
    status.textContent='The specialist team is analysing your request. This may take a little longer than normal chat.';
    result.hidden=true;answer.textContent='';reports.replaceChildren();
    try{
      var response=await fetch('/api/gemini',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task:'orchestrate',payload:{mode:mode.value,question:prompt}})});
      var data=await response.json().catch(function(){return {}});
      if(!response.ok)throw new Error(data.error||('Nexus request failed with HTTP '+response.status));
      if(typeof data.text!=='string'||!data.text.trim())throw new Error('The coordinator returned an empty response.');
      answer.textContent=data.text;
      (Array.isArray(data.agents)?data.agents:[]).forEach(function(agent){
        var block=document.createElement('section');block.className='card';
        var heading=document.createElement('h4');heading.textContent=String(agent.name||agent.role||'Specialist');
        var body=document.createElement('p');body.className='muted small';body.textContent=String(agent.findings||'No findings returned.');
        block.appendChild(heading);block.appendChild(body);reports.appendChild(block);
      });
      result.hidden=false;status.textContent='Team analysis complete. Review the combined answer and specialist notes; independently verify important advice.';
    }catch(error){status.textContent='Nexus team unavailable: '+(error.message||'Please try again later.');}
    finally{button.disabled=false;button.textContent='Run Nexus team';}
  });
})();
renderXP();renderLearn();renderLabs();renderProgress();
window.addEventListener('hashchange',function(){var h=(location.hash||'').slice(1);if(h==='labs')renderLabs();if(h==='learn')renderLearn();if(h==='progress')renderProgress()});

  route();
})();
