// fig. 1 on the internship page: the implied volatility smile of the Heston notebook (same parameters,
// semi-closed formula). The page holds the smile for 15 correlations, rho = -0.7 to 0.7 (data-y, in px);
// once the opening animation is over, the curve moves from rho = -0.7 to 0 to 0.7 and back, pausing on each.
(function(){
  var fig=document.querySelector('.smile');if(!fig)return;
  var root=document.documentElement;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var svg=fig.querySelector('svg'),live=svg.querySelector('.live'),area=svg.querySelector('.area');
  var out=svg.querySelectorAll('.rho tspan');
  var Y=svg.getAttribute('data-y').split(',').map(Number),G=svg.getAttribute('data-x').split(',').map(Number);
  var NK=25,NR=15,BS=G[2],X=[],i;
  for(i=0;i<NK;i++)X.push(G[0]+(G[1]-G[0])*i/(NK-1));
  // the clock only runs while the curve is on screen; it starts halfway through the first pause
  var STOPS=[-.7,0,.7,0],MOVE=1500,HOLD=1400,el=HOLD/2,last=0,raf=0,seen=true,shown='−0.7';

  // Catmull-Rom through the 25 strikes, written as cubic Béziers (the same curve as the one in the page)
  function curve(ys){
    var d='M'+X[0].toFixed(1)+' '+ys[0].toFixed(1);
    for(var k=0;k<NK-1;k++){
      var a=k>0?k-1:0,b=k+2<NK?k+2:NK-1;
      d+='C'+(X[k]+(X[k+1]-X[a])/6).toFixed(1)+' '+(ys[k]+(ys[k+1]-ys[a])/6).toFixed(1)+' '+
        (X[k+1]-(X[b]-X[k])/6).toFixed(1)+' '+(ys[k+1]-(ys[b]-ys[k])/6).toFixed(1)+' '+X[k+1].toFixed(1)+' '+ys[k+1].toFixed(1);
    }
    return d;
  }
  // the smile for any rho in [-0.7, 0.7], between the two computed ones around it
  function smile(rho){
    var u=Math.min(NR-1,Math.max(0,(rho+.7)/.1)),j=Math.min(NR-2,Math.floor(u)),f=u-j,ys=[];
    for(var k=0;k<NK;k++)ys.push(Y[j*NK+k]*(1-f)+Y[(j+1)*NK+k]*f);
    return ys;
  }
  function ease(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
  function rhoAt(ms){
    var step=MOVE+HOLD,n=Math.floor(ms/step),r=ms-n*step,a=STOPS[n%4],b=STOPS[(n+1)%4];
    return r<HOLD?a:a+(b-a)*ease((r-HOLD)/MOVE);
  }
  function draw(rho){
    var d=curve(smile(rho));
    live.setAttribute('d',d);
    area.setAttribute('d',d+'L'+X[NK-1].toFixed(1)+' '+BS+'L'+X[0].toFixed(1)+' '+BS+'Z');
    var v=Math.round(rho*10)/10,s=(v<0?'−':'')+Math.abs(v).toFixed(1);
    if(s!==shown){shown=s;out[0].textContent='ρ = '+s.replace('.',',');out[1].textContent='ρ = '+s}
  }
  function frame(now){
    if(last)el+=Math.min(now-last,100);
    last=now;
    draw(rhoAt(el));
    if(seen&&!document.hidden)raf=requestAnimationFrame(frame);else{raf=0;last=0}
  }
  function play(){if(!raf&&seen&&!document.hidden){last=0;raf=requestAnimationFrame(frame)}}
  // only while the figure is on screen
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){seen=e[0].isIntersecting;if(seen)play()}).observe(fig);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)play()});
  // start after the opening animation has drawn the curve
  (function wait(n){if(root.classList.contains('settled')||n>30)setTimeout(play,100);else setTimeout(function(){wait(n+1)},150)})(0);
})();
