'use strict';
(() => {
  const body=document.body;
  if(!body||!body.classList.contains('site-model')||body.dataset.siteNavigationReady==='true')return;
  body.dataset.siteNavigationReady='true';

  // Presentation only: preserve the existing page-specific chat controllers.
  function initializeChatPresentation(){
    const toggle=document.getElementById('ai-chat-toggle');
    if(!toggle)return;
    if(toggle.dataset.siteIconReady!=='true'){
      toggle.dataset.siteIconReady='true';
      toggle.setAttribute('aria-label','Chat with MUZIRIS');
      toggle.setAttribute('aria-controls','ai-chat-window');
      if(!toggle.hasAttribute('aria-expanded'))toggle.setAttribute('aria-expanded','false');
      toggle.innerHTML='<svg class="model-chat-symbol" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="2" y="3" width="20" height="16" rx="5" fill="currentColor"/><path d="M5 16v6l7-5" fill="currentColor"/><path d="M7.5 9h9M7.5 12.5h6" fill="none" stroke="var(--model-gold-highlight)" stroke-width="1.8" stroke-linecap="round"/></svg><svg class="model-chat-dismiss" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    }
    document.getElementById('ai-chat-close')?.setAttribute('aria-label','Close chat');
    const send=document.getElementById('ai-chat-send');
    send?.setAttribute('aria-label','Send message');
  }
  initializeChatPresentation();
  document.addEventListener('DOMContentLoaded',initializeChatPresentation,{once:true});

  const header=document.getElementById('model-header');
  const nav=document.getElementById('model-nav');
  const mobileToggle=document.getElementById('model-mobile-toggle');
  if(!header||!nav||!mobileToggle)return;
  const disclosures=[...header.querySelectorAll('.model-disclosure')];
  let storedOverflow=null;

  function closeDropdowns(except){
    for(const button of disclosures){
      if(button===except)continue;
      button.setAttribute('aria-expanded','false');
      const panel=document.getElementById(button.getAttribute('aria-controls'));
      if(panel)panel.hidden=true;
    }
  }
  function closeNavigation(returnFocus=false){
    const wasOpen=nav.classList.contains('is-open');
    nav.classList.remove('is-open');
    mobileToggle.setAttribute('aria-expanded','false');
    mobileToggle.setAttribute('aria-label','Open navigation');
    if(wasOpen&&storedOverflow!==null){body.style.overflow=storedOverflow;storedOverflow=null;}
    closeDropdowns();
    if(returnFocus)mobileToggle.focus();
  }
  mobileToggle.addEventListener('click',()=>{
    if(nav.classList.contains('is-open')){closeNavigation(true);return;}
    storedOverflow=body.style.overflow;
    nav.classList.add('is-open');
    mobileToggle.setAttribute('aria-expanded','true');
    mobileToggle.setAttribute('aria-label','Close navigation');
    body.style.overflow='hidden';
    nav.querySelector('a')?.focus();
  });
  for(const button of disclosures){
    button.addEventListener('click',()=>{
      const panel=document.getElementById(button.getAttribute('aria-controls'));
      if(!panel)return;
      const wasOpen=button.getAttribute('aria-expanded')==='true';
      closeDropdowns(button);
      button.setAttribute('aria-expanded',String(!wasOpen));
      panel.hidden=wasOpen;
    });
  }
  header.addEventListener('click',event=>{if(event.target.closest('a[href]'))closeNavigation();});
  document.addEventListener('click',event=>{
    if(header.contains(event.target))return;
    closeDropdowns();
    if(nav.classList.contains('is-open'))closeNavigation();
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const openButton=disclosures.find(button=>button.getAttribute('aria-expanded')==='true');
    if(openButton){closeDropdowns();openButton.focus();}
    else if(nav.classList.contains('is-open'))closeNavigation(true);
  });
  header.addEventListener('focusout',event=>{
    if(event.relatedTarget&&!header.contains(event.relatedTarget)){
      closeDropdowns();
      if(nav.classList.contains('is-open'))closeNavigation();
    }
  });
  matchMedia('(max-width:1100px)').addEventListener('change',()=>closeNavigation());

  const filename=location.pathname.split('/').pop()||'index.html';
  const isHome=body.dataset.modelPage?body.dataset.modelPage==='home':/^(?:index|home-brand-preview)\.html$/.test(filename);
  function updateActiveNavigation(){
    const hash=location.hash;
    const about=isHome&&hash==='#why-muziris';
    const services=isHome&&['#services','#sourcing','#logistics'].includes(hash);
    const contact=isHome&&hash==='#contact';
    const selected={home:isHome&&!about&&!services&&!contact,products:!isHome,about,services,contact};
    for(const link of header.querySelectorAll('[data-model-section]')){
      const key=link.dataset.modelSection;
      if(selected[key])link.setAttribute('aria-current',key==='home'||(key==='products'&&filename==='catalogue.html')?'page':'location');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('hashchange',updateActiveNavigation);
  updateActiveNavigation();
})();

/* Published catalogue categories: sourcing destinations from the shared catalogue data. */
(()=>{'use strict';
 const header=document.getElementById('model-header');if(!header)return;
 const grids=[...header.querySelectorAll('.model-category-grid')];if(!grids.length)return;
 const routes=new Set(['products.html','paper-packaging.html','wooden-shipping.html','industrial-bags.html','wood-panels.html','textiles.html','industrial-supplies.html']);
 function destination(value){const url=new URL(value,location.href);const file=url.pathname.split('/').pop();if(url.origin!==location.origin||!routes.has(file)||url.search)throw Error('Invalid product destination');return file+url.hash;}
 function link(label,href){const a=document.createElement('a');a.textContent=label;a.href=destination(href);return a;}
 function build(categories){return categories.map(category=>{if(typeof category.title!=='string'||!Array.isArray(category.subcategories))throw Error('Invalid category');const section=document.createElement('section');section.className='model-category';section.append(link(category.title,category.href));const list=document.createElement('ul');for(const subcategory of category.subcategories){const li=document.createElement('li');li.append(link(subcategory.label,subcategory.href));list.append(li);}section.append(list);return section;});}
 fetch('assets/catalogue-data.json').then(response=>{if(!response.ok)throw Error('Catalogue unavailable');return response.json();}).then(data=>{if(!Array.isArray(data.categories))throw Error('Invalid catalogue');for(const grid of grids){const sections=build(data.categories);grid.replaceChildren(...sections);}header.dataset.catalogueCategoriesReady='true';}).catch(()=>{});
})();
