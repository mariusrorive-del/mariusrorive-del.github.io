// The first page. Below the opening screen, a thread runs down the essentials and fills in as the page scrolls: its tip
// stays a little below the middle of the screen, and each chapter's mark lights up as the thread reaches it.
// Once the opening screen and its buttons are behind, the bar offers the way into the site.
(function(){
  var root=document.documentElement,story=document.querySelector('.story');
  if(!story)return;
  var chs=[].slice.call(story.querySelectorAll('.ch')),cta=document.querySelector('.cover .cta'),tick=false;
  function update(){
    tick=false;
    var line=innerHeight*.6,r=story.getBoundingClientRect();
    story.style.setProperty('--p',Math.max(0,Math.min(1,(line-r.top)/r.height)).toFixed(4));
    chs.forEach(function(c){
      var k=c.querySelector('.ch-k').getBoundingClientRect(),on=k.top+k.height/2<=line;
      if(c.classList.contains('on')!==on)c.classList.toggle('on',on);
    });
    if(cta)root.classList.toggle('past',cta.getBoundingClientRect().bottom<64);
  }
  addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(update)}},{passive:true});
  addEventListener('resize',update);
  update();
})();
