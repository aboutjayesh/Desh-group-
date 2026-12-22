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

  // Count the current profiles only. The static HTML also supplies a no-script summary.
  const directory = document.querySelector('.people-directory');
  if (directory) {
    const totals = {};
    for (const group of directory.querySelectorAll('.story section:not(#alumni)')) {
      totals[group.id] = group.querySelectorAll('.member').length;
    }
    totals.students = totals.doctoral + totals['project-students'];
    totals.total = totals.faculty + totals.engineers + totals.students;
    for (const field of directory.querySelectorAll('[data-count]')) {
      field.textContent = totals[field.dataset.count];
    }

    const groups = [...directory.querySelectorAll('.people-group')];
    const sidebar = directory.querySelectorAll('.side a');
    const targetFor = hash => hash === '#masters' ? '#project-students' : hash;
    function selectGroup(hash) {
      for (const group of groups) {
        group.querySelector('details').open = '#' + group.id === hash;
      }
      for (const link of sidebar) {
        if (link.hash === hash) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }

    // Open the requested panel before the browser measures the anchor position.
    function followLocation() {
      const hash = targetFor(location.hash);
      selectGroup(hash);
      if (hash !== location.hash) {
        history.replaceState(history.state, '', hash);
        document.getElementById(hash.slice(1)).scrollIntoView();
      }
    }
    followLocation();
    window.addEventListener('hashchange', followLocation);
    window.addEventListener('pageshow', e => { if (e.persisted) followLocation(); });
    document.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest('a[href]');
      if (link && link.origin === location.origin && link.pathname === location.pathname && link.hash) {
        selectGroup(targetFor(link.hash));
      }
    });
    for (const group of groups) {
      const summary = group.querySelector('summary');
      summary.addEventListener('click', e => {
        e.preventDefault();
        const opening = !group.querySelector('details').open;
        const hash = opening ? '#' + group.id : '';
        selectGroup(hash);
        history.replaceState(history.state, '', location.pathname + location.search + hash);
        // Closing a long preceding group can move the selected heading off screen.
        const top = summary.getBoundingClientRect().top;
        if (opening && (top < 0 || top > innerHeight * .5)) {
          group.scrollIntoView({behavior: reduced.matches ? 'instant' : 'smooth'});
        }
      });
    }
  }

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

  // The page always renders in its final state, even when animation APIs are unavailable.
  const settle = 'cubic-bezier(.22,1,.36,1)';
  const running = new Set();
  function move(element, frames, options) {
    if (reduced.matches || !element.animate) return;
    const animation = element.animate(frames, {easing:settle, fill:'backwards', ...options});
    running.add(animation);
    const clear = () => running.delete(animation);
    animation.finished.then(clear, clear);
    return animation;
  }
  reduced.addEventListener('change', e => {
    if (e.matches) for (const animation of running) animation.cancel();
  });

  // Reveal once, staggering only items that enter the viewport together.
  if (!reduced.matches && 'IntersectionObserver' in window) {
    const reveals = new IntersectionObserver(entries => {
      let order = 0;
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        reveals.unobserve(target);
        if (target.matches(':target, :focus-within') || target.closest(':target')) continue;
        const card = target.matches('.feature');
        move(target, [
          {opacity:0, transform:'translateY(' + (card ? 26 : 14) + 'px)'},
          {opacity:1, transform:'none'}
        ], {delay:Math.min(order++, 3) * 70, duration:card ? 760 : 560});
      }
    }, {rootMargin:'0px 0px -12px'});
    document.querySelectorAll(
      '.feature, .introduction, .member, .papers li, .story figure, .story section + section > h2, .story table'
    ).forEach(el => reveals.observe(el));
  }

  function swipe(area, act) {
    let start;
    area.addEventListener('touchstart', e => {
      start = e.touches.length === 1 && !e.target.closest('button') ? e.touches[0] : null;
    }, {passive:true});
    area.addEventListener('touchcancel', () => { start = null; });
    area.addEventListener('touchend', e => {
      if (!start) return;
      const end = e.changedTouches[0];
      const dx = end.clientX-start.clientX, dy = end.clientY-start.clientY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)*1.6) {
        if (e.cancelable) e.preventDefault();
        act(dx < 0 ? 1 : -1);
      }
      start = null;
    }, {passive:false});
  }

  // Expand real figures in place. Modified clicks and the original href still open the image.
  function setupViewer(links) {
    const dialog = document.createElement('dialog');
    dialog.className = 'viewer';
    dialog.setAttribute('aria-label', 'Image viewer');
    dialog.innerHTML = `
      <div class="toolbar">
        <span class="count"></span><a>Open original</a>
        <button type="button" class="close" aria-label="Close image" autofocus>×</button>
      </div>
      <img alt="">
      <div class="legend">
        <button type="button" aria-label="Previous image"></button>
        <p aria-live="polite" aria-atomic="true"></p>
        <button type="button" aria-label="Next image"></button>
      </div>`;
    document.body.append(dialog);
    const image = dialog.querySelector('img');
    const [close, back, next] = dialog.querySelectorAll('button');
    let current, origin, playing;
    function display(index) {
      playing?.cancel();
      current = (index + links.length) % links.length;
      const link = links[current];
      const thumb = link.querySelector('img');
      image.alt = thumb.alt;
      image.width = thumb.naturalWidth || Number(thumb.getAttribute('width'));
      image.height = thumb.naturalHeight || Number(thumb.getAttribute('height'));
      image.style.aspectRatio = 'auto ' + image.width + ' / ' + image.height;
      image.src = link.href;
      dialog.querySelector('a').href = link.href;
      dialog.querySelector('.count').textContent = (current+1) + ' / ' + links.length;
      dialog.querySelector('p').textContent = link.closest('figure').querySelector('figcaption')?.textContent || image.alt;
    }
    function atThumbnail() {
      const from = links[origin].querySelector('img').getBoundingClientRect();
      const to = image.getBoundingClientRect();
      const dx = from.x + from.width/2 - to.x - to.width/2;
      const dy = from.y + from.height/2 - to.y - to.height/2;
      return {transform:`translate(${dx}px,${dy}px) scale(${from.width/to.width})`};
    }
    function turn(direction) {
      if (dialog.classList.contains('leaving')) return;
      display(current + direction);
      playing = move(image, [
        {transform:'translateX(' + direction*36 + 'px)',opacity:.25},
        {transform:'none',opacity:1}
      ], {duration:350});
    }
    function dismiss() {
      if (dialog.classList.contains('leaving')) return;
      playing?.cancel();
      dialog.classList.add('leaving');
      const end = current === origin ? atThumbnail() : {transform:'scale(.96)',opacity:0};
      const exit = move(image, [{transform:'none',opacity:1}, end],
        {duration:220, easing:'cubic-bezier(.4,0,.3,1)',fill:'forwards'});
      function finish() {
        dialog.close();
        dialog.classList.remove('leaving');
        exit?.cancel();
      }
      if (exit) exit.finished.then(finish, finish);
      else finish();
    }
    links.forEach((link, i) => {
      link.setAttribute('aria-haspopup','dialog');
      link.addEventListener('click', e => {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        origin = i;
        display(i);
        dialog.showModal();
        playing = move(image, [atThumbnail(), {transform:'none'}], {duration:440});
      });
    });
    back.addEventListener('click', () => turn(-1));
    next.addEventListener('click', () => turn(1));
    close.addEventListener('click', dismiss);
    dialog.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
    dialog.addEventListener('click', e => { if (e.target === dialog) dismiss(); });
    dialog.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      turn(e.key === 'ArrowRight' ? 1 : -1);
    });
    swipe(dialog, turn);
  }
  const figures = [...document.querySelectorAll('.story figure > a[href]')].filter(a => a.querySelector('img'));
  if (figures.length && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
    setupViewer(figures);
  }

  // All seven symbols share a curve. Only recalculate it when the footer changes size.
  function setupFooterFlow(grid) {
    if (!window.ResizeObserver || !CSS.supports('offset-path', 'path("M0 0 L1 1")')) return;
    const footer = grid.parentElement;
    const layer = document.createElement('div');
    layer.className = 'footer-flow';
    layer.setAttribute('aria-hidden', 'true');
    const svg = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
    const symbols = ['wafer','ic','wave','atom','fet','package','hbar'];
    symbols.forEach((name,i) => {
      const icon = svg('svg');
      icon.setAttribute('viewBox','-28 -28 56 56');
      icon.style.setProperty('--station', i + .5);
      const use = svg('use');
      use.setAttribute('href','assets/img/desh-circuit.svg?v=flow-1#' + name);
      icon.append(use);
      layer.append(icon);
    });

    function layout() {
      const {width:w,height:h,left} = footer.getBoundingClientRect();
      const scale = parseFloat(getComputedStyle(grid,'::after').width) / 504;
      const stacked = matchMedia('(max-width:767px)').matches;
      const textEnd = grid.lastElementChild.getBoundingClientRect().right - left;
      const side = w - Math.max(30 * scale, Math.min(w * .042,(w - textEnd) * .4));
      const turn = Math.min(110, Math.max(0,side - textEnd - 30 * scale));
      const crest = stacked ? w * .39 : w / 2 + Math.min(210,w * .137);
      const start = stacked ? w * .07 : crest - Math.min(242,w * .158);
      const end = crest + Math.min(222,(side - crest) * .46);
      const rise = scale * (stacked ? 92 : 102);
      const top = h - rise;
      const leftRun = crest - start, rightRun = end - crest;

      // Rise under the contact columns, dip below the bottom edge, then curl up and out.
      const route = svg('path');
      const d = `M ${start - leftRun * .14} ${h + rise * .34}
        C ${start + leftRun * .14} ${h - rise * .34} ${crest - leftRun * .28} ${top} ${crest} ${top}
        C ${crest + rightRun * .44} ${top} ${end - rightRun * .26} ${h - rise * .6} ${end} ${h}
        C ${end + rightRun * .36} ${h + rise * .83} ${side} ${h + rise} ${side} ${h - rise * .38}
        L ${side} ${h * .54}
        Q ${side} ${h * .07} ${side - turn} -36`;
      route.setAttribute('d',d);
      // Finish the loop above the clip to retain the earlier 190px pitch and 12s interval.
      const tail = Math.max(0, symbols.length * 190 * scale - route.getTotalLength());
      layer.style.setProperty('--route',`path("${d.replace(/\s+/g,' ')} v ${-tail}")`);
      layer.style.setProperty('--size',56 * 1.2 * .8 * scale + 'px');
    }
    layout();
    footer.append(layer);
    grid.classList.add('has-flow');
    const observer = new ResizeObserver(layout);
    observer.observe(footer);
    observer.observe(grid.lastElementChild);
  }
  const footerGrid = document.querySelector('.footer-grid');
  if (footerGrid) setupFooterFlow(footerGrid);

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
  let curtain;
  let transitions = [];
  function change(step) {
    // Remove the last wipe immediately on rapid clicks. Only one real slide is focusable.
    transitions.forEach(animation => animation.cancel());
    transitions = [];
    curtain?.remove();
    const oldSlide = slides[active];
    oldSlide.hidden = true;
    active = (active + step + slides.length) % slides.length;
    const slide = slides[active];
    highlights.classList.add('advanced');
    slide.hidden = false;
    if (!reduced.matches && slide.animate) {
      const layer = document.createElement('div');
      curtain = layer;
      layer.className = oldSlide.className;
      layer.classList.replace('slide','curtain');
      if (step < 0) layer.classList.add('reverse');
      layer.setAttribute('aria-hidden','true');
      const oldStage = oldSlide.querySelector('.stage').cloneNode(true);
      layer.append(oldStage);
      highlights.append(layer);
      const sweep = {duration:630,easing:'cubic-bezier(.65,0,.18,1)'};
      const travel = percent => ({transform:'translateX(' + step*percent + '%)'});
      const wipe = move(layer,[travel(0),travel(-100)],sweep);
      const remove = () => layer.remove();
      wipe.finished.then(remove, remove);
      transitions.push(
        wipe,
        move(oldStage,[travel(0),travel(82)],sweep),
        move(slide.querySelector('img'),[travel(18),travel(0)],sweep),
        move(slide.querySelector('.caption span'),[
          {opacity:0,transform:'translateY(17px)'},
          {opacity:1,transform:'none'}
        ], {duration:540,delay:95})
      );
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
  swipe(highlights,change);
})();
