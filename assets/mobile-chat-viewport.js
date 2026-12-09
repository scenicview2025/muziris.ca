'use strict';
// Presentation only. Keep the existing chat and enquiry request controllers intact.
(() => {
  const body=document.body;
  const viewport=window.visualViewport;
  if(!body?.classList.contains('site-model')||!viewport)return;
  const mobile=matchMedia('(max-width:767px), (hover:none) and (pointer:coarse)');
  let frame=null;

  function clearKeyboardLayout(){
    body.removeAttribute('data-model-chat-keyboard');
    body.style.removeProperty('--model-chat-keyboard-inset');
    body.style.removeProperty('--model-chat-viewport-height');
  }
  function update(){
    frame=null;
    const focused=document.activeElement?.id==='ai-chat-input';
    // Pinch zoom remains under visitor control; only respond to an unzoomed keyboard.
    const unzoomed=Math.abs(viewport.scale-1)<0.05;
    const keyboard=mobile.matches&&focused&&unzoomed&&window.innerHeight-viewport.height>120;
    if(!keyboard){clearKeyboardLayout();return;}
    const inset=Math.max(0,window.innerHeight-viewport.offsetTop-viewport.height);
    body.style.setProperty('--model-chat-keyboard-inset',Math.round(inset)+'px');
    body.style.setProperty('--model-chat-viewport-height',Math.round(viewport.height)+'px');
    body.setAttribute('data-model-chat-keyboard','true');
  }
  function schedule(){
    if(frame===null)frame=requestAnimationFrame(update);
  }
  viewport.addEventListener('resize',schedule);
  viewport.addEventListener('scroll',schedule);
  window.addEventListener('resize',schedule);
  document.addEventListener('focusin',schedule);
  document.addEventListener('focusout',schedule);
  mobile.addEventListener('change',schedule);
  update();
})();
