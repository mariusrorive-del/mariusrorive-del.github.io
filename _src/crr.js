// The derivatives pricing project, live: the price of a European call by the Cox–Ross–Rubinstein binomial tree with N
// steps, for N from 1 to 200 on a log scale, against the Black–Scholes price. It zigzags around it (above for odd N,
// below for even N) and closes in like 1/N: the two dotted curves are BS + c/N, with c read off N = 199 and N = 200.
// The figure plays once when it comes into view; the slider picks N and "Run" plays it again.
(function(){
  var root=document.getElementById('crr');
  if(!root)return;
  var S0=100,K=100,SIG=.2,R=.05,T=1,NMAX=200,DUR=4200,LO=9.3,HI=12.3,X0=30,X1=290,Y0=8,Y1=142;
  var svg=root.querySelector('svg'),read=root.querySelector('.tsp-read'),range=root.querySelector('input');
  // the normal distribution function (Abramowitz and Stegun 26.2.17, error below 1e-7)
  function Phi(x){
    var t=1/(1+.2316419*Math.abs(x)),y=t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
    var p=Math.exp(-x*x/2)/Math.sqrt(2*Math.PI)*y;
    return x>=0?1-p:p;
  }
  var d1=(Math.log(S0/K)+(R+SIG*SIG/2)*T)/(SIG*Math.sqrt(T));
  var BS=S0*Phi(d1)-K*Math.exp(-R*T)*Phi(d1-SIG*Math.sqrt(T));
  // the tree, backwards from maturity: u = e^(σ√Δt), d = 1/u, risk-neutral p = (e^(rΔt) − d) / (u − d)
  var C=new Float64Array(NMAX+1);
  for(var n=1;n<=NMAX;n++){
    var dt=T/n,u=Math.exp(SIG*Math.sqrt(dt)),d=1/u,p=(Math.exp(R*dt)-d)/(u-d),q=1-p,disc=Math.exp(-R*dt),v=new Float64Array(n+1),k,i;
    for(k=0;k<=n;k++)v[k]=Math.max(S0*Math.pow(u,2*k-n)-K,0);
    for(i=n;i>0;i--)for(k=0;k<i;k++)v[k]=disc*(p*v[k+1]+q*v[k]);
    C[n]=v[0];
  }
  var cOdd=(NMAX-1)*(C[NMAX-1]-BS),cEven=NMAX*(C[NMAX]-BS);
  function x(m){return X0+(X1-X0)*Math.log(m)/Math.log(NMAX)}
  function y(c){return Y0+(Y1-Y0)*(HI-c)/(HI-LO)}
  function num(v,en){var s=v.toFixed(3);return en?s:s.replace('.',',')}
  function sg(v,en){return (v<0?'−':'+')+num(Math.abs(v),en)}
  function env(c){var s='';for(var j=0;j<=80;j++){var m=Math.pow(NMAX,j/80);s+=(j?'L':'M')+x(m).toFixed(1)+' '+y(BS+c/m).toFixed(1)}return s}

  var h='<defs><clipPath id="crr-clip"><rect x="'+X0+'" y="'+Y0+'" width="'+(X1-X0)+'" height="'+(Y1-Y0)+'"/></clipPath></defs>';
  [10,11,12].forEach(function(c){
    h+='<path class="gl" d="M'+X0+' '+y(c).toFixed(1)+'H'+X1+'"/><text x="'+(X0-6)+'" y="'+(y(c)+3).toFixed(1)+'" text-anchor="end">'+c+'</text>';
  });
  h+='<path class="ax" d="M'+X0+' '+Y1+'H'+X1+'"/><text x="298" y="'+(Y1+3)+'" text-anchor="end">N</text>';
  [1,10,100,200].forEach(function(m){
    h+='<path class="ax" d="M'+x(m).toFixed(1)+' '+Y1+'v4"/><text x="'+x(m).toFixed(1)+'" y="'+(Y1+15)+'" text-anchor="'+(m===1?'start':m===200?'end':'middle')+'">'+m+'</text>';
  });
  h+='<g clip-path="url(#crr-clip)"><path class="env" d="'+env(cOdd)+'"/><path class="env" d="'+env(cEven)+'"/></g>';
  h+='<text class="el" x="96" y="50">O(1/N)</text>';
  h+='<path class="bs" d="M'+X0+' '+y(BS).toFixed(1)+'H'+X1+'"/>';
  h+='<text class="bsl" lang="fr" x="'+X1+'" y="'+(y(BS)-8).toFixed(1)+'" text-anchor="end">Black–Scholes '+num(BS,0)+'</text>';
  h+='<text class="bsl" lang="en" x="'+X1+'" y="'+(y(BS)-8).toFixed(1)+'" text-anchor="end">Black–Scholes '+num(BS,1)+'</text>';
  h+='<polyline class="zz"/><circle class="pt" r="4"/>';
  svg.innerHTML=h;
  var zz=svg.querySelector('.zz'),pt=svg.querySelector('.pt'),N=NMAX,raf=0;

  function draw(){
    var s='';
    for(var m=1;m<=N;m++)s+=x(m).toFixed(1)+','+y(C[m]).toFixed(1)+' ';
    zz.setAttribute('points',s);
    pt.setAttribute('cx',x(N).toFixed(1));pt.setAttribute('cy',y(C[N]).toFixed(1));
    var e=C[N]-BS;
    read.innerHTML='<span lang="fr">N = '+N+' · arbre '+num(C[N],0)+' · écart '+sg(e,0)+'</span>'+
      '<span lang="en">N = '+N+' · tree '+num(C[N],1)+' · error '+sg(e,1)+'</span>';
    range.value=N;
  }
  function run(){
    cancelAnimationFrame(raf);read.setAttribute('aria-live','off');
    var t0=null;
    raf=requestAnimationFrame(function step(t){
      if(t0===null)t0=t;
      var f=Math.min(1,(t-t0)/DUR),m=Math.max(1,Math.round(Math.pow(NMAX,f)));
      if(m!==N||f===0){N=m;draw()}
      if(f<1)raf=requestAnimationFrame(step);else{raf=0;read.setAttribute('aria-live','polite')}
    });
  }
  range.addEventListener('input',function(){cancelAnimationFrame(raf);raf=0;read.setAttribute('aria-live','polite');N=+range.value;draw()});
  root.querySelector('[data-act="run"]').addEventListener('click',run);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){
    N=1;draw();
    var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();run()}},{threshold:.6});
    io.observe(root);
  }else draw();
})();
