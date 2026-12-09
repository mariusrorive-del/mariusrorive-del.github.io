// fig. 1 on the home page: a European call priced live by Monte Carlo and checked against the
// Black–Scholes formula. 48 simulated paths of the share price are drawn over the risk-neutral mean and
// 5–95 % band, while the distribution of the final price builds up on the right as the draws come in.
(function(){
  var fig=document.getElementById('sim');if(!fig)return;
  var cv=fig.querySelector('canvas'),g=cv.getContext&&cv.getContext('2d');if(!g)return;
  var root=document.documentElement,still=matchMedia('(prefers-reduced-motion: reduce)');
  var S0=100,K=100,R=.03,SIG=.25,T=1,STEPS=96,NP=48,NMC=20000,LO=50,HI=180,BINS=26;
  var DF=Math.exp(-R*T),SQ=SIG*Math.sqrt(T),M=(R-SIG*SIG/2)*T;
  var W=0,H=0,dpr=1,col={},paths=[],hi=0,draws=null,raf=0,st={p:0,n:0,q:0};
  var acc={n:0,s:0,s2:0,b:new Float64Array(BINS)};
  var outs=fig.querySelectorAll('[data-k]');

  // seeded uniform generator and normal draws (polar Box–Muller)
  function rng(a){return function(){a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function normal(u){var sp=null;return function(){if(sp!==null){var v=sp;sp=null;return v}var a,b,q;do{a=2*u()-1;b=2*u()-1;q=a*a+b*b}while(q>=1||q===0);var m=Math.sqrt(-2*Math.log(q)/q);sp=b*m;return a*m}}
  function Phi(x){var t=1/(1+.3275911*Math.abs(x)/Math.SQRT2),y=1-((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x/2);return x>=0?.5*(1+y):.5*(1-y)}
  var d1=(Math.log(S0/K)+(R+SIG*SIG/2)*T)/SQ,BS=S0*Phi(d1)-K*DF*Phi(d1-SQ);
  function dens(s){var z=(Math.log(s/S0)-M)/SQ;return Math.exp(-z*z/2)/(s*SQ*Math.sqrt(2*Math.PI))}
  function quant(t,z){return S0*Math.exp((R-SIG*SIG/2)*t+SIG*Math.sqrt(t)*z)}
  var FMAX=0;for(var s=LO;s<=HI;s+=.5)FMAX=Math.max(FMAX,dens(s));FMAX*=1.12;

  function simulate(seed){
    var z=normal(rng(seed)),dt=T/STEPS,mu=(R-SIG*SIG/2)*dt,sd=SIG*Math.sqrt(dt),i,k,j;
    paths=[];
    for(i=0;i<NP;i++){var p=new Float32Array(STEPS+1),v=S0;p[0]=v;for(k=1;k<=STEPS;k++){v*=Math.exp(mu+sd*z());p[k]=v}paths.push(p)}
    // the path shown in colour: the one ending nearest the 75th percentile (in the money, not extreme)
    var ends=paths.map(function(p,i){return[p[STEPS],i]}).sort(function(a,b){return a[0]-b[0]});
    hi=ends[Math.round(.75*(NP-1))][1];
    draws=new Float64Array(NMC);
    for(j=0;j<NMC;j++)draws[j]=S0*Math.exp(M+SQ*z());
    acc.n=0;acc.s=0;acc.s2=0;acc.b.fill(0);
  }
  function upto(n){
    for(var j=acc.n;j<n;j++){
      var x=draws[j],pay=x>K?x-K:0,b=Math.floor((x-LO)/(HI-LO)*BINS);
      acc.s+=pay;acc.s2+=pay*pay;if(b>=0&&b<BINS)acc.b[b]++;
    }
    if(n>acc.n)acc.n=n;
  }

  function colors(){var cs=getComputedStyle(root);['--ink','--ink-2','--ink-3','--accent','--line','--card'].forEach(function(k){col[k]=cs.getPropertyValue(k).trim()})}
  function size(){
    var w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return false;
    var r=Math.min(2,window.devicePixelRatio||1);
    if(w===W&&h===H&&r===dpr)return false;
    W=w;H=h;dpr=r;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);return true;
  }

  function draw(){
    if(!W)return;
    var sm=W<440,fs=sm?9.5:10.5,L=sm?30:38,RT=10,top=12,bot=H-(sm?20:24);
    var D=Math.round(W*.18),xd=W-RT-D,x0=L,x1=xd-(sm?10:14);
    var X=function(t){return x0+(x1-x0)*t/T},Y=function(s){return top+(bot-top)*(HI-s)/(HI-LO)};
    var p=st.p,q=st.q,kmax=p*STEPS,k,i,t,y;
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
    g.font='500 '+fs+'px "JetBrains Mono", ui-monospace, Consolas, monospace';
    g.lineWidth=1;g.strokeStyle=col['--line'];g.fillStyle=col['--ink-3'];

    // price grid and axis
    g.textAlign='right';g.textBaseline='middle';
    for(var v=60;v<HI;v+=20){y=Math.round(Y(v))+.5;g.beginPath();g.moveTo(x0,y);g.lineTo(W-RT,y);g.stroke();g.fillText(v,x0-7,y)}
    // time axis
    g.textAlign='center';g.textBaseline='alphabetic';
    [[0,'0'],[.5,'T/2'],[1,'T']].forEach(function(a){var x=Math.round(X(a[0]*T))+.5;g.beginPath();g.moveTo(x,top);g.lineTo(x,bot);g.stroke();g.fillText(a[1],x,H-6)});
    g.fillText('S(T)',xd+D/2,H-6);

    // risk-neutral 5–95 % band, then the strike
    g.save();g.beginPath();g.rect(x0,top,W-RT-x0,bot-top);g.clip();
    g.globalAlpha=.11*q;g.fillStyle=col['--accent'];g.beginPath();
    for(k=0;k<=48;k++){t=T*k/48;g.lineTo(X(t),Y(quant(t,1.6449)))}
    for(k=48;k>=0;k--){t=T*k/48;g.lineTo(X(t),Y(quant(t,-1.6449)))}
    g.closePath();g.fill();g.globalAlpha=1;
    g.setLineDash([4,4]);g.strokeStyle=col['--ink-3'];y=Math.round(Y(K))+.5;
    g.beginPath();g.moveTo(x0,y);g.lineTo(W-RT,y);g.stroke();g.setLineDash([]);
    g.textAlign='left';g.fillStyle=col['--ink-3'];g.fillText('K',x0+6,y-6);

    // the paths, drawn up to the current time
    var kk=Math.floor(kmax),fr=kmax-kk;
    function trace(pa){
      g.moveTo(X(0),Y(pa[0]));
      for(k=1;k<=kk;k++)g.lineTo(X(k*T/STEPS),Y(pa[k]));
      if(kk<STEPS&&fr>0)g.lineTo(X((kk+fr)*T/STEPS),Y(pa[kk]+(pa[kk+1]-pa[kk])*fr));
    }
    if(kmax>0){
      g.globalAlpha=.34;g.strokeStyle=col['--ink-3'];g.lineWidth=1;g.beginPath();
      for(i=0;i<NP;i++)if(i!==hi)trace(paths[i]);
      g.stroke();g.globalAlpha=1;
      // mean of the price under the risk-neutral measure
      g.setLineDash([2,3]);g.strokeStyle=col['--ink'];g.lineWidth=1.2;g.beginPath();
      for(k=0;k<=24;k++){t=Math.min(p,k/24)*T;g.lineTo(X(t),Y(S0*Math.exp(R*t)))}
      g.stroke();g.setLineDash([]);
      g.strokeStyle=col['--accent'];g.lineWidth=2;g.lineJoin='round';g.beginPath();trace(paths[hi]);g.stroke();
      var pa=paths[hi],hx=X(Math.min(STEPS,kk+fr)*T/STEPS),hy=Y(kk<STEPS?pa[kk]+(pa[kk+1]-pa[kk])*fr:pa[STEPS]);
      g.beginPath();g.arc(hx,hy,3.6,0,7);g.fillStyle=col['--accent'];g.strokeStyle=col['--card'];g.lineWidth=2.5;g.stroke();g.fill();
    }
    g.restore();

    // distribution of the final price: histogram of the draws so far, and the exact lognormal density
    g.strokeStyle=col['--ink-3'];g.lineWidth=1;g.beginPath();g.moveTo(xd+.5,top);g.lineTo(xd+.5,bot);g.stroke();
    var n=acc.n,w=(HI-LO)/BINS;
    if(n>0)for(var b=0;b<BINS;b++){
      var len=acc.b[b]/(n*w)/FMAX*D;if(len<.5)continue;
      var ya=Y(LO+(b+1)*w),yb=Y(LO+b*w);
      g.globalAlpha=LO+b*w>=K?.62:.3;g.fillStyle=LO+b*w>=K?col['--accent']:col['--ink-3'];
      g.fillRect(xd+1,ya+.5,Math.min(len,D),Math.max(1,yb-ya-1.5));
    }
    g.globalAlpha=q;g.strokeStyle=col['--ink'];g.lineWidth=1.2;g.beginPath();
    for(var sv=LO;sv<=HI;sv+=2)g.lineTo(xd+1+dens(sv)/FMAX*D,Y(sv));
    g.stroke();g.globalAlpha=1;
  }

  function fmt(x,d){return x.toLocaleString(root.dataset.lang==='en'?'en-GB':'fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d})}
  function readout(){
    var n=acc.n,m=n?acc.s/n:0,v=n>1?(acc.s2/n-m*m)*n/(n-1):0;
    outs.forEach(function(o){
      var k=o.getAttribute('data-k');
      o.textContent=k==='bs'?fmt(BS,2):k==='mc'?(n>1?fmt(DF*m,2):'–'):k==='ci'?(n>1?'± '+fmt(1.96*DF*Math.sqrt(v/n),2):''):fmt(n,0);
    });
  }
  function render(){draw();readout()}

  function play(seed,dur){
    cancelAnimationFrame(raf);colors();simulate(seed);
    if(still.matches||!dur){st={p:1,n:NMC,q:1};upto(NMC);render();return}
    var t0=null;
    raf=requestAnimationFrame(function step(t){
      if(t0===null)t0=t;
      var u=Math.min(1,(t-t0)/dur);
      st.p=u<.5?2*u*u:1-2*(1-u)*(1-u);st.q=Math.min(1,u*3);st.n=Math.round(NMC*u*u);
      upto(st.n);render();
      if(u<1)raf=requestAnimationFrame(step);
    });
  }

  // colours and size are read once the page has been laid out, so the first paint is not held back
  colors();readout();requestAnimationFrame(function(){setTimeout(function(){size();render()})});
  var begun=false;
  function begin(){
    if(begun)return;begun=true;
    if(document.hidden){document.addEventListener('visibilitychange',function v(){if(!document.hidden){document.removeEventListener('visibilitychange',v);play(7,1700)}});return}
    play(7,1700);
  }
  if(still.matches)begin();
  else if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();setTimeout(begin,380)}},{threshold:.35});
    io.observe(fig);
  }else begin();

  fig.querySelector('.sim-re').addEventListener('click',function(){begun=true;play(Math.random()*4294967296>>>0,1300)});
  if('ResizeObserver' in window)new ResizeObserver(function(){if(size())draw()}).observe(cv);
  else addEventListener('resize',function(){if(size())draw()});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){colors();draw()});
  new MutationObserver(readout).observe(root,{attributes:true,attributeFilter:['data-lang']});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){size();draw()});
})();
