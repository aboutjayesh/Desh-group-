(() => {
  'use strict';

  const menu = document.querySelector('#menu');
  const mobile = document.querySelector('.mobile-nav');
  const narrow = matchMedia('(max-width: 1023px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const triggers = Array.from(document.querySelectorAll('.disclose'));
  const searchButton = document.querySelector('.find');
  const panel = document.querySelector('#search-panel');
  const query = panel.querySelector('input');
  const results = panel.querySelector('#results');
  const status = panel.querySelector('#matches');

  function showSection(trigger) {
    for (const button of triggers) {
      button.setAttribute('aria-expanded', button === trigger);
      button.parentElement.classList.toggle('expanded', button === trigger);
    }
  }
  function showMenu(open) {
    menu.classList.toggle('open', open);
    mobile.setAttribute('aria-expanded', open);
    if (!open) showSection(null);
  }
  mobile.addEventListener('click', () => showMenu(!menu.classList.contains('open')));
  narrow.addEventListener('change', () => showMenu(false));
  for (const button of triggers) {
    const item = button.parentElement;
    let openedByPointer = false;
    item.addEventListener('pointerenter', event => {
      if (narrow.matches || event.pointerType !== 'mouse') return;
      openedByPointer = true;
      showSection(button);
    });
    item.addEventListener('pointerleave', event => {
      if (narrow.matches || event.pointerType !== 'mouse') return;
      openedByPointer = false;
      if (!item.querySelector('.submenu:focus-within') && item.classList.contains('expanded')) showSection(null);
    });
    item.addEventListener('focusout', e => {
      if (!item.contains(e.relatedTarget) && item.classList.contains('expanded')) showSection(null);
    });
    button.addEventListener('click', e => {
      const wasHovered = e.detail && openedByPointer;
      showSection(wasHovered || !item.classList.contains('expanded') ? button : null);
      openedByPointer = false;
    });
    item.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && !e.target.closest('.submenu')) {
        e.preventDefault();
        showSection(button);
        item.querySelector('.submenu a').focus();
      }
    });
  }
  document.addEventListener('click', event => {
    if (!event.target.closest('.navigation') || event.target.closest('.navigation a')) showMenu(false);
  });
  function showSearch(open) {
    panel.hidden = !open;
    searchButton.setAttribute('aria-expanded', open);
    if (open) {
      showMenu(false);
      query.focus();
    } else searchButton.focus({preventScroll:true});
  }
  searchButton.addEventListener('click', () => showSearch(panel.hidden));
  panel.querySelector('.dismiss').addEventListener('click', () => showSearch(false));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = triggers.find(b => b.parentElement.classList.contains('expanded'));
    if (open) { showSection(null); open.focus(); }
    else if (menu.classList.contains('open')) { showMenu(false); mobile.focus(); }
    else if (!panel.hidden) showSearch(false);
  });

  // Index the actual page content on demand. No visitor queries leave the site.
  let index;
  const tidy = s => s.replace(/\s+/g, ' ').trim();
  const norm = s => s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  async function loadPages() {
    const pages = Array.from(menu.querySelectorAll(':scope > li > a'));
    const list = await Promise.allSettled(pages.map(async link => {
      const response = await fetch(link.href);
      if (!response.ok) throw Error('Page unavailable');
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const title = doc.querySelector('h1').textContent;
      return Array.from(doc.querySelectorAll('.story section'), section => {
        const heading = section.querySelector('h2').textContent;
        const text = tidy(Array.from(section.querySelectorAll('h3,p,li,figcaption,tr'), el =>
          el.tagName === 'TR' ? [...el.cells].map(c => c.textContent).join(' ') : el.textContent
        ).join(' '));
        return {label: title + ' / ' + heading, text, href:link.href+'#'+section.id};
      });
    }));
    return {sections:list.flatMap(r => r.status === 'fulfilled' ? r.value : []),
            incomplete:list.some(r => r.status === 'rejected')};
  }
  let ticket = 0;
  async function search() {
    const current = ++ticket;
    const terms = norm(query.value).split(' ').filter(Boolean);
    results.replaceChildren();
    status.textContent = '';
    if (!terms.length) return;
    status.textContent = 'Searching…';
    index ||= loadPages();
    const {sections,incomplete} = await index;
    if (current !== ticket) return;
    if (incomplete) index = null;
    const matches = sections.filter(section => {
      const haystack = norm(section.label+' '+section.text);
      return terms.every(term => haystack.includes(term));
    });
    status.textContent = (matches.length ? matches.length + (matches.length === 1 ? ' result' : ' results') : 'No matching sections.') +
      (incomplete ? ' Some pages could not be searched.' : '');
    for (const match of matches) {
      const li = document.createElement('li');
      const link = document.createElement('a');
      const label = document.createElement('strong');
      const snippet = document.createElement('span');
      label.textContent = match.label;
      link.href = match.href;
      const pos = Math.max(0, match.text.toLowerCase().indexOf(terms[0])-35);
      const excerpt = match.text.slice(pos,pos+138);
      snippet.textContent = (pos ? '…' : '') + excerpt + (pos+138<match.text.length ? '…' : '');
      link.append(label,snippet);
      link.addEventListener('click',()=>showSearch(false));
      li.append(link);
      results.append(li);
    }
  }
  panel.querySelector('form').addEventListener('submit', e => { e.preventDefault(); search(); });
  query.addEventListener('input',search);

  // Keep links from the former single-page version working.
  const previous = {about:'about',people:'people',research:'research',publications:'publications',
    teaching:'teaching',news:'news',join:'join',contact:'about#contact'};
  const highlights = document.querySelector('.highlights');
  if (!highlights) return;
  const oldKey = location.hash.slice(1);
  if (Object.hasOwn(previous,oldKey)) {
    const [page,fragment] = previous[oldKey].split('#');
    location.replace(page+'.html'+(fragment ? '#'+fragment : ''));
    return;
  }
  const slides = [...highlights.querySelectorAll('.slide')];
  const announcer = document.querySelector('#slide-status');
  let active = 0;
  function change(step) {
    slides[active].hidden = true;
    active = (active + step + slides.length) % slides.length;
    const slide = slides[active];
    slide.hidden = false;
    if (!reduced.matches && slide.animate) {
      slide.querySelector('img').animate([{opacity:.3,transform:'translateX('+step*12+'px)'},{opacity:1,transform:'none'}],
        {duration:300,easing:'ease-out'});
    }
    announcer.textContent = (active+1)+' of '+slides.length+'. '+tidy(slide.textContent);
  }
  highlights.querySelector('.previous').addEventListener('click',()=>change(-1));
  highlights.querySelector('.next').addEventListener('click',()=>change(1));
  highlights.addEventListener('keydown',e=>{
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const onSlide = e.target.closest('.slide');
    change(e.key === 'ArrowLeft' ? -1 : 1);
    if (onSlide) slides[active].focus({preventScroll:true});
  });
  let start;
  highlights.addEventListener('touchstart',e=>{
    start = e.touches.length === 1 && e.target.closest('.stage') ? e.touches[0] : null;
  },{passive:true});
  highlights.addEventListener('touchend',e=>{
    if (!start) return;
    const end = e.changedTouches[0];
    const dx = end.clientX-start.clientX, dy = end.clientY-start.clientY;
    if (Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.6) {
      if (e.cancelable) e.preventDefault();
      change(dx<0 ? 1 : -1);
    }
    start = null;
  },{passive:false});
})();
