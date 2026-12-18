// Small comforts shared by every page: a back-to-top button, the e-mail address copied when it is
// clicked, the Pages menu opened by a tap or the keyboard, the section in view shown in the bar, a soft
// light that follows the pointer over cards, the definition of a tag shown when it is hovered, focused or
// tapped, and a command palette (Ctrl K, ⌘K on a Mac, or "/").
(function(){
  var root=document.documentElement, doc=document;
  var still=matchMedia('(prefers-reduced-motion: reduce)');
  var MAIL='rorive@insa-toulouse.fr';
  function tr(fr,en){return root.dataset.lang==='en'?en:fr}
  // once the opening animation is over it must not replay, e.g. on the CV button shown by a language switch
  setTimeout(function(){root.classList.add('settled')},2500);

  // back to top: appears once the visitor is well down the page
  var up=doc.createElement('button');
  up.type='button';up.className='up';
  up.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'+
    '<span class="sr" lang="fr">Revenir en haut de la page</span><span class="sr" lang="en">Back to the top of the page</span>';
  doc.body.appendChild(up);
  up.addEventListener('click',function(){
    toTop();
    var b=doc.querySelector('.brand');if(b)b.focus({preventScroll:true});
  });
  function toTop(){glideTo(0)}

  // in-page jumps (menu, links, palette, back to top) glide with the same soft easing as the rest of the site
  // instead of the browser's own jump; a wheel, a touch or a key from the visitor stops the glide at once
  // (the target is measured again on every frame, so images or fonts that load mid-glide do not throw it off)
  var gliding=null;
  function glideTo(to,done){
    function aim(){var y=typeof to==='function'?to():to;return Math.max(0,Math.min(y,root.scrollHeight-innerHeight))}
    if(gliding)gliding();
    var y0=scrollY,d=aim()-y0;
    if(still.matches||Math.abs(d)<2){scrollTo(0,aim());if(done)done();return}
    var dur=Math.min(1100,420+Math.abs(d)*.28),t0=null,live=true,ev=['wheel','touchstart','keydown','mousedown'];
    function stop(){if(!live)return;live=false;gliding=null;root.style.scrollBehavior='';ev.forEach(function(t){removeEventListener(t,stop)})}
    gliding=stop;root.style.scrollBehavior='auto';
    ev.forEach(function(t){addEventListener(t,stop,{passive:true})});
    requestAnimationFrame(function step(t){
      if(!live)return;
      if(t0===null)t0=t;
      var p=Math.min(1,(t-t0)/dur);
      scrollTo(0,y0+(aim()-y0)*(p<.5?4*p*p*p:1-Math.pow(2-2*p,3)/2));
      if(p<1)requestAnimationFrame(step);else{stop();if(done)done()}
    });
  }
  function jump(t,hash){
    if(hash&&location.hash!==hash)history.pushState(null,'',hash);
    var pad=parseFloat(getComputedStyle(root).scrollPaddingTop)||0;
    glideTo(function(){return scrollY+t.getBoundingClientRect().top-pad},function(){
      if(!t.hasAttribute('tabindex'))t.setAttribute('tabindex','-1');
      t.focus({preventScroll:true});
    });
  }
  doc.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href*="#"]');
    if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.classList.contains('skip'))return;
    var u=new URL(a.href,location.href);
    if(u.origin!==location.origin||u.pathname!==location.pathname||u.search!==location.search||!u.hash)return;
    var t=doc.getElementById(decodeURIComponent(u.hash.slice(1)));
    if(!t)return;
    e.preventDefault();jump(t,u.hash);
  });

  // the e-mail address is also copied, for visitors who have no mail app set up
  var toast=null,hide=0;
  function say(m){
    if(!toast){toast=doc.createElement('div');toast.className='toast';toast.setAttribute('role','status');doc.body.appendChild(toast)}
    toast.textContent=m;void toast.offsetWidth;toast.classList.add('show');
    clearTimeout(hide);hide=setTimeout(function(){toast.classList.remove('show')},2800);
  }
  function copyMail(){
    if(!navigator.clipboard||!window.isSecureContext){say(MAIL);return}
    navigator.clipboard.writeText(MAIL).then(function(){say(tr('Adresse copiée : ','Address copied: ')+MAIL)},function(){say(MAIL)});
  }
  doc.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href^="mailto:"]');
    if(!a||!navigator.clipboard||!window.isSecureContext)return;
    var addr=decodeURIComponent(a.getAttribute('href').slice(7).split('?')[0]);
    navigator.clipboard.writeText(addr).then(function(){say(tr('Adresse copiée : ','Address copied: ')+addr)},function(){});
  });

  // an age written in a page stays right: data-born holds the year and the month of birth only (the day is left out on
  // purpose), so the age goes up at the start of the month that follows the birthday
  doc.querySelectorAll('[data-born]').forEach(function(el){
    var born=el.getAttribute('data-born').split('-'),now=new Date();
    var age=now.getFullYear()-(+born[0])-(now.getMonth()+1<=+born[1]?1:0);
    if(age>0&&age<120)el.textContent=age;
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
  requestAnimationFrame(function(){setTimeout(onScroll)});

  // a project card (home page) or a project line (first page) opens the project it presents: a click anywhere on it
  // that is not on one of its own links, buttons, demos, tags or open details; Ctrl or ⌘ opens it in a new tab
  doc.addEventListener('click',function(e){
    var c=e.target.closest&&e.target.closest('[data-href]');
    if(!c||e.defaultPrevented||e.button)return;
    if(e.target.closest('a,button,input,select,textarea,label,summary,details,figure,.chip'))return;
    if(window.getSelection&&String(getSelection()))return;          // the visitor was selecting text
    var href=c.getAttribute('data-href');
    if(e.ctrlKey||e.metaKey){window.open(href,'_blank','noopener');return}
    var a=doc.createElement('a');a.href=href;a.hidden=true;c.appendChild(a);a.click();a.remove();   // the page change plays as for a link
  });

  // a soft light follows the mouse over cards and tiles
  doc.addEventListener('pointermove',function(e){
    if(e.pointerType!=='mouse')return;
    var c=e.target.closest&&e.target.closest('.card,.sk,.tile,.step,.vbox');if(!c)return;
    var r=c.getBoundingClientRect();
    c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px');
  },{passive:true});

  // every tag under a project explains itself: hovering it, tabbing to it or tapping it shows its definition in a
  // small bubble above the tag (below it when the bar is in the way), kept inside the screen
  var tags=doc.querySelectorAll('.chip[data-fr]');
  if(tags.length){
    var tip=doc.createElement('div'),tipOn=null,tipIn=0,tipOut=0;
    tip.className='tip';tip.id='tip';tip.setAttribute('role','tooltip');
    doc.body.appendChild(tip);
    var tipPlace=function(c){
      tip.style.left='0px';tip.style.top='0px';
      var r=c.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,mid=r.left+r.width/2;
      var x=Math.max(10,Math.min(mid-w/2,root.clientWidth-w-10)),low=r.top-h-12<66;
      tip.style.left=x+'px';tip.style.top=(low?r.bottom+10:r.top-h-10)+'px';
      tip.style.setProperty('--ax',Math.max(14,Math.min(w-14,mid-x))+'px');
      tip.classList.toggle('low',low);
    };
    var tipShow=function(c){
      clearTimeout(tipIn);clearTimeout(tipOut);
      if(tipOn===c)return;
      if(tipOn)tipOn.removeAttribute('aria-describedby');
      tipOn=c;tip.textContent='';
      ['fr','en'].forEach(function(l){var s=doc.createElement('span');s.lang=l;s.textContent=c.getAttribute('data-'+l);tip.appendChild(s)});
      tip.classList.toggle('on-dark',!!c.closest('.band.dark'));
      c.setAttribute('aria-describedby','tip');
      tipPlace(c);tip.classList.add('on');
    };
    var tipHide=function(){
      clearTimeout(tipIn);clearTimeout(tipOut);
      if(!tipOn)return;
      tipOn.removeAttribute('aria-describedby');tipOn=null;tip.classList.remove('on');
    };
    var tipLeave=function(){
      clearTimeout(tipIn);
      if(tipOn&&doc.activeElement!==tipOn){clearTimeout(tipOut);tipOut=setTimeout(tipHide,150)}
    };
    tags.forEach(function(c){
      c.tabIndex=0;
      c.addEventListener('pointerenter',function(e){
        if(e.pointerType!=='mouse')return;
        clearTimeout(tipIn);
        if(tipOn)tipShow(c);else tipIn=setTimeout(function(){tipShow(c)},90);
      });
      c.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')tipLeave()});
      c.addEventListener('focus',function(){tipShow(c)});
      c.addEventListener('click',function(){tipShow(c)});
      c.addEventListener('blur',function(){if(tipOn===c)tipHide()});
    });
    // the bubble itself can be hovered, so it does not vanish while the pointer moves onto it to read
    tip.addEventListener('pointerenter',function(){clearTimeout(tipOut)});
    tip.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')tipLeave()});
    doc.addEventListener('keydown',function(e){if(e.key==='Escape')tipHide()});
    addEventListener('scroll',function(){if(!tipOn)return;if(doc.activeElement===tipOn)tipPlace(tipOn);else tipHide()},{passive:true});
    addEventListener('resize',function(){if(tipOn)tipPlace(tipOn)});
  }

  // command palette: jump to any section, page, document or action from the keyboard
  var mac=/Mac|iPhone|iPad|iPod/.test(navigator.platform||'');
  doc.querySelectorAll('.kbar kbd').forEach(function(k){k.textContent=mac?'⌘K':'Ctrl K'});
  var home=!!doc.getElementById('parcours');
  function sec(id){return home?'#'+id:'/accueil.html#'+id}
  var GROUPS={s:['Sections','Sections'],p:['Pages','Pages'],d:['Documents et liens','Documents and links'],a:['Actions','Actions']};
  var items=[
    {g:'s',i:'#',fr:'Parcours',en:'Timeline',k:'frise',href:sec('parcours')},
    {g:'s',i:'#',fr:'Projets',en:'Projects',href:sec('projets')},
    {g:'s',i:'▶',fr:'Démo : le voyageur de commerce',en:'Demo: the travelling salesman',k:'tsp recuit simule annealing',href:sec('tsp')},
    {g:'s',i:'▶',fr:"Démo : l'arbre binomial face à Black–Scholes",en:'Demo: the binomial tree against Black–Scholes',k:'pricing options derives derivatives cox ross rubinstein crr',href:sec('crr')},
    {g:'s',i:'#',fr:'Compétences',en:'Skills',href:sec('competences')},
    {g:'s',i:'#',fr:'Expérience',en:'Experience',k:'stages internships airbus dmae',href:sec('experience')},
    {g:'s',i:'#',fr:'Formation',en:'Education',k:'insa diplome degree',href:sec('formation')},
    {g:'s',i:'#',fr:'Au-delà des études',en:'Beyond studies',k:'eloquence handball',href:sec('plus')},
    {g:'p',i:'→',fr:"L'essentiel en une minute",en:'At a glance, in one minute',k:'premiere page couverture first cover start',href:'/'},
    {g:'p',i:'→',fr:'Accueil',en:'Home',href:'/accueil.html'},
    {g:'p',i:'→',fr:'Stage : ce que je peux vous apporter',en:'Internship: what I can bring you',k:'stage internship',href:'/stage.html'},
    {g:'p',i:'→',fr:'Tous les projets en détail',en:'All projects in detail',href:'/projets.html'},
    {g:'p',i:'→',fr:'Toutes les compétences',en:'All skills',href:'/competences.html'},
    {g:'p',i:'▶',fr:'Jouer à Gridworld dans le navigateur',en:'Play Gridworld in the browser',k:'jeu game',href:'/gridworld/'},
    {g:'p',i:'→',fr:'LLM : grands modèles de langage',en:'LLMs: large language models',k:'ia ai verifai',href:'/ia.html'},
    {g:'d',i:'CV',fr:'Ouvrir le CV (PDF)',en:'Open the CV (PDF)',k:'resume',ext:1,href:function(){return root.dataset.lang==='en'?'/cv/CV-Marius-Rorive-EN.pdf':'/cv/CV-Marius-Rorive-FR.pdf'}},
    {g:'d',i:'nb',fr:'Notebook : le modèle de Heston',en:'Notebook: the Heston model',k:'python volatilite volatility',ext:1,href:'https://github.com/mariusrorive-del/heston/blob/main/heston.ipynb'},
    {g:'d',i:'nb',fr:'Notebook : régimes de marché et chaînes de Markov',en:'Notebook: market regimes and Markov chains',k:'markov tarifs tariffs volatilite volatility',ext:1,href:'https://github.com/mariusrorive-del/regimes-markov/blob/main/approche.ipynb'},
    {g:'d',i:'nb',fr:'Notebook : sondages de la présidentielle 2027 et ACP',en:'Notebook: 2027 presidential polls and PCA',k:'acp pca sondages polls lisnard presidentielle election statistique',ext:1,href:'https://github.com/mariusrorive-del/acp-sondages-2027/blob/master/lisnard_socio.ipynb'},
    {g:'d',i:'in',fr:'LinkedIn',en:'LinkedIn',ext:1,href:'https://www.linkedin.com/in/marius-rorive-71a400212/'},
    {g:'d',i:'gh',fr:'GitHub',en:'GitHub',k:'code',ext:1,href:'https://github.com/mariusrorive-del'},
    {g:'a',i:'@',fr:"Copier l'adresse e-mail",en:'Copy the e-mail address',k:'mail contact',run:copyMail},
    {g:'a',i:'✉',fr:'Écrire un e-mail',en:'Write an e-mail',k:'mail contact',href:'mailto:'+MAIL},
    {g:'a',i:'Aa',fr:'Passer le site en anglais',en:'Switch the site to French',k:'langue language anglais english francais french',run:swapLang},
    {g:'a',i:'↑',fr:'Revenir en haut de la page',en:'Back to the top of the page',k:'top haut',run:toTop}
  ];
  function swapLang(){var b=doc.querySelector('.seg button:not(.on)');if(b)b.click()}

  var kp=null,box,inp,list,foot,live,esc,sel=0,found=[],last=null;
  function norm(s){return s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()}
  function html(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function build(){
    kp=doc.createElement('div');kp.className='kp';
    kp.innerHTML='<div class="kp-box" role="dialog" aria-modal="true">'+
      '<div class="kp-in"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>'+
      '<input type="text" role="combobox" aria-expanded="true" aria-controls="kp-list" aria-autocomplete="list" autocomplete="off" spellcheck="false">'+
      '<button class="kp-esc" type="button">esc</button></div>'+
      '<div class="kp-list" id="kp-list" role="listbox"></div><div class="kp-foot" aria-hidden="true"></div><div class="sr" role="status"></div></div>';
    doc.body.appendChild(kp);
    box=kp.firstChild;inp=kp.querySelector('input');list=kp.querySelector('.kp-list');
    foot=kp.querySelector('.kp-foot');live=kp.querySelector('[role="status"]');esc=kp.querySelector('.kp-esc');
    kp.addEventListener('mousedown',function(e){if(e.target===kp){e.preventDefault();close(true)}});
    kp.addEventListener('wheel',function(e){if(!list.contains(e.target))e.preventDefault()},{passive:false});
    esc.addEventListener('click',function(){close(true)});
    inp.addEventListener('input',function(){sel=0;draw()});
    inp.addEventListener('keydown',keys);
    list.addEventListener('mousemove',function(e){var o=e.target.closest('.kp-it');if(o&&+o.dataset.i!==sel){sel=+o.dataset.i;mark()}});
    list.addEventListener('mousedown',function(e){e.preventDefault()});
    list.addEventListener('click',function(e){var o=e.target.closest('.kp-it');if(o){sel=+o.dataset.i;go()}});
  }
  // a match in the visible label beats one in the other language or the keywords, and a word start beats the middle of a word
  function score(it,q,en){
    var lab=' '+norm(en?it.en:it.fr),oth=' '+norm((en?it.fr:it.en)+' '+(it.k||'')),s=0;
    for(var i=0;i<q.length;i++){
      var w=q[i];
      if(lab.indexOf(' '+w)===0)continue;
      if(lab.indexOf(' '+w)>0)s+=1;else if(lab.indexOf(w)>0)s+=2;
      else if(oth.indexOf(' '+w)>=0)s+=3;else if(oth.indexOf(w)>0)s+=4;else return -1;
    }
    return s;
  }
  function draw(){
    var q=norm(inp.value.trim()).split(/\s+/).filter(Boolean),en=root.dataset.lang==='en',h='',g=null,n=0,best={},order='spda';
    found=items.map(function(it,i){return{it:it,i:i,s:score(it,q,en)}}).filter(function(x){return x.s>=0});
    found.forEach(function(x){if(!(x.it.g in best)||x.s<best[x.it.g])best[x.it.g]=x.s});
    found.sort(function(a,b){
      var ga=a.it.g,gb=b.it.g;
      if(ga!==gb)return best[ga]-best[gb]||order.indexOf(ga)-order.indexOf(gb);
      return a.s-b.s||a.i-b.i;
    });
    found=found.map(function(x){return x.it});
    found.forEach(function(it,i){
      if(it.g!==g){if(g)h+='</div>';g=it.g;h+='<div role="group" aria-labelledby="kp-g'+n+'"><div class="kp-g" id="kp-g'+n+'">'+GROUPS[g][en?1:0]+'</div>';n++}
      h+='<div class="kp-it" role="option" id="kp-o'+i+'" data-i="'+i+'" aria-selected="false"><span class="ki" aria-hidden="true">'+it.i+'</span>'+
        '<span class="kt">'+html(en?it.en:it.fr)+'</span>'+(it.ext?'<span class="kh" aria-hidden="true">↗</span>':'')+'</div>';
    });
    if(g)h+='</div>';
    list.innerHTML=h||'<div class="kp-empty">'+tr('Aucun résultat','No results')+'</div>';
    if(sel>=found.length)sel=0;
    mark();
    var c=found.length;
    live.textContent=c?c+' '+tr(c>1?'résultats':'résultat',c>1?'results':'result'):tr('Aucun résultat','No results');
  }
  function mark(){
    var os=list.querySelectorAll('.kp-it'),o=os[sel];
    for(var i=0;i<os.length;i++)os[i].setAttribute('aria-selected',i===sel?'true':'false');
    if(!o){inp.removeAttribute('aria-activedescendant');return}
    inp.setAttribute('aria-activedescendant',o.id);
    var t=o.offsetTop,b=t+o.offsetHeight;
    if(sel===0)list.scrollTop=0;
    else if(t<list.scrollTop+6)list.scrollTop=t-34;
    else if(b>list.scrollTop+list.clientHeight-6)list.scrollTop=b-list.clientHeight+6;
  }
  function keys(e){
    var n=found.length;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(n){sel=(sel+(e.key==='ArrowDown'?1:n-1))%n;mark()}}
    else if(e.key==='Enter'){e.preventDefault();go()}
    else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true)}
    else if(e.key==='Tab')e.preventDefault();
  }
  function show(){
    if(!kp)build();
    if(kp.classList.contains('open'))return;
    last=doc.activeElement;
    box.setAttribute('aria-label',tr('Palette de commandes','Command palette'));
    inp.setAttribute('aria-label',tr('Rechercher','Search'));
    esc.setAttribute('aria-label',tr('Fermer','Close'));
    inp.placeholder=tr('Aller à une section, une page, une action…','Go to a section, a page, an action…');
    foot.innerHTML=tr('<span>↑ ↓ choisir</span><span>↵ ouvrir</span><span>esc fermer</span>','<span>↑ ↓ choose</span><span>↵ open</span><span>esc close</span>');
    inp.value='';sel=0;draw();
    kp.classList.add('open');inp.focus();
  }
  function close(back){
    if(!kp||!kp.classList.contains('open'))return;
    kp.classList.remove('open');
    if(back&&last&&last.focus)last.focus({preventScroll:true});
  }
  function go(){
    var it=found[sel];if(!it)return;
    var h=it.href&&(typeof it.href==='function'?it.href():it.href);
    close(!(h&&!it.ext&&h.charAt(0)!=='#'));
    if(it.run){it.run();return}
    if(it.ext){window.open(h,'_blank','noopener');return}
    if(h.charAt(0)==='#'){var t=doc.getElementById(h.slice(1));if(t)jump(t,h);return}
    location.href=h;
  }
  doc.addEventListener('keydown',function(e){
    var on=kp&&kp.classList.contains('open');
    if((e.key==='k'||e.key==='K')&&(e.ctrlKey||e.metaKey)&&!e.altKey){e.preventDefault();if(on)close(true);else show();return}
    if(e.key==='/'&&!on&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      var t=e.target,n=t&&t.tagName;
      if(n==='INPUT'||n==='TEXTAREA'||n==='SELECT'||(t&&t.isContentEditable))return;
      e.preventDefault();show();
    }
  });
  doc.querySelectorAll('.kbar').forEach(function(b){b.addEventListener('click',function(){show()})});
  addEventListener('pagehide',function(){close(false)});
})();
