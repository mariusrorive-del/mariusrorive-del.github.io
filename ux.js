// Small comforts shared by every page: a back-to-top button, the e-mail address copied when it is
// clicked, the Pages menu opened by a tap or the keyboard, and the section in view shown in the bar.
(function(){
  var root=document.documentElement, doc=document;
  var still=matchMedia('(prefers-reduced-motion: reduce)');
  function tr(fr,en){return root.dataset.lang==='en'?en:fr}

  // back to top: appears once the visitor is well down the page
  var up=doc.createElement('button');
  up.type='button';up.className='up';
  up.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'+
    '<span class="sr" lang="fr">Revenir en haut de la page</span><span class="sr" lang="en">Back to the top of the page</span>';
  doc.body.appendChild(up);
  up.addEventListener('click',function(){
    scrollTo({top:0,behavior:still.matches?'auto':'smooth'});
    var b=doc.querySelector('.brand');if(b)b.focus({preventScroll:true});
  });

  // the e-mail address is also copied, for visitors who have no mail app set up
  var toast=null,hide=0;
  function say(m){
    if(!toast){toast=doc.createElement('div');toast.className='toast';toast.setAttribute('role','status');doc.body.appendChild(toast)}
    toast.textContent=m;void toast.offsetWidth;toast.classList.add('show');
    clearTimeout(hide);hide=setTimeout(function(){toast.classList.remove('show')},2800);
  }
  doc.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href^="mailto:"]');
    if(!a||!navigator.clipboard||!window.isSecureContext)return;
    var addr=decodeURIComponent(a.getAttribute('href').slice(7).split('?')[0]);
    navigator.clipboard.writeText(addr).then(function(){say(tr('Adresse copiée : ','Address copied: ')+addr)},function(){});
  });

  // Pages menu: opens on hover, but also on a tap or with the keyboard; Escape or a click outside closes it
  var dd=doc.querySelector('.dd'),dt=dd&&dd.querySelector('.dd-t');
  if(dt){
    var open=function(o){dd.classList.toggle('open',o);dt.setAttribute('aria-expanded',o?'true':'false')};
    open(false);
    dt.addEventListener('click',function(e){e.stopPropagation();open(!dd.classList.contains('open'))});
    doc.addEventListener('click',function(e){if(!dd.contains(e.target))open(false)});
    doc.addEventListener('keydown',function(e){if(e.key==='Escape'&&dd.classList.contains('open')){open(false);dt.focus()}});
    dd.addEventListener('focusout',function(e){if(e.relatedTarget&&!dd.contains(e.relatedTarget))open(false)});
  }

  // home page: the section in view is underlined in the bar
  var spied=[].slice.call(doc.querySelectorAll('.links > a[href^="#"]')).map(function(a){
    return {a:a,s:doc.getElementById(a.getAttribute('href').slice(1))};
  }).filter(function(x){return x.s});
  function spy(){
    var line=innerHeight*.4,cur=null;
    spied.forEach(function(x){var r=x.s.getBoundingClientRect();if(r.top<=line&&r.bottom>line)cur=x});
    spied.forEach(function(x){
      var on=x===cur;
      if(x.a.classList.contains('on')===on)return;
      x.a.classList.toggle('on',on);
      if(on)x.a.setAttribute('aria-current','location');else x.a.removeAttribute('aria-current');
    });
  }

  var shown=false,tick=false;
  function onScroll(){
    tick=false;
    var s=scrollY>innerHeight*1.2;
    if(s!==shown){shown=s;up.classList.toggle('show',s)}
    if(spied.length)spy();
  }
  addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(onScroll)}},{passive:true});
  addEventListener('resize',onScroll);
  onScroll();
})();
