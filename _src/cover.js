// The first page. Below the opening screen, a thread runs down the essentials and fills in as the page scrolls: its tip
// stays a little below the middle of the screen, and each chapter's mark lights up as the thread reaches it.
// Once the opening screen and its buttons are behind, the bar offers the way into the site. At the very bottom the page
// goes on into the site by itself: the bar under the last button fills to two thirds as the bottom comes near, the rest
// fills at an even pace once the bottom is reached, and the site opens when it is full, unless the visitor scrolls back up. Coming back to this page, which the browser may restore
// at the bottom, sends no one away again: only a scroll of the visitor's own (wheel, touch, keys, pointer) away from the
// bottom arms it, so neither a restored position nor the browser's own scrolling can trigger it.
(function(){
  var root=document.documentElement,story=document.querySelector('.story');
  if(!story)return;
  var chs=[].slice.call(story.querySelectorAll('.ch')),cta=document.querySelector('.cover .cta'),tick=false;
  var fin=document.getElementById('entrer'),way=fin&&fin.querySelector('.btn'),armed=false,touched=false,timer=0;
  ['wheel','touchstart','keydown','pointerdown'].forEach(function(t){addEventListener(t,function(){touched=true},{passive:true})});
  function update(){
    tick=false;
    var line=innerHeight*.6,r=story.getBoundingClientRect();
    story.style.setProperty('--p',Math.max(0,Math.min(1,(line-r.top)/r.height)).toFixed(4));
    chs.forEach(function(c){
      var k=c.querySelector('.ch-k').getBoundingClientRect(),on=k.top+k.height/2<=line;
      if(c.classList.contains('on')!==on)c.classList.toggle('on',on);
    });
    if(cta)root.classList.toggle('past',cta.getBoundingClientRect().bottom<64);
    if(!fin||!way)return;
    var f=fin.getBoundingClientRect(),q=Math.max(0,Math.min(1,(innerHeight-f.top)/f.height));
    var bottom=innerHeight+scrollY>=root.scrollHeight-2;
    if(touched&&!bottom&&q<.9)armed=true;
    var full=armed&&bottom;
    fin.style.setProperty('--q',full?1:(q*.66).toFixed(4));
    fin.classList.toggle('full',full);
    if(full&&!timer)timer=setTimeout(function(){timer=0;if(fin.classList.contains('full'))way.click()},950);
    else if(!full&&timer){clearTimeout(timer);timer=0}
  }
  addEventListener('pageshow',function(e){
    if(!e.persisted)return;
    armed=touched=false;clearTimeout(timer);timer=0;
    if(fin)fin.classList.remove('full');
    update();
  });
  addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(update)}},{passive:true});
  addEventListener('resize',update);
  update();
})();
