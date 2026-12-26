(() => {
  'use strict';

  // Keep the standard responsive layout for tablets, desktop mode, iOS
  // and browsers that don't identify themselves as Android phones.
  const hints = navigator.userAgentData;
  const isPhone = hints?.platform ? hints.platform === 'Android' && hints.mobile
    : /\bAndroid\b/i.test(navigator.userAgent) && /\bMobile\b/i.test(navigator.userAgent);
  const compact = matchMedia('(max-width:599px), (max-width:1023px) and (max-height:599px)');
  const phoneCapable = isPhone && navigator.maxTouchPoints > 0 && !!window.HTMLDialogElement?.prototype.showModal;
  let phoneUI;
  const menu = document.querySelector('#menu');
  if (!menu) {
    if (phoneCapable) {
      const sync = () => document.documentElement.classList.toggle('android-phone', compact.matches);
      compact.addEventListener('change', sync);
      sync();
    }
    return;
  }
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
    phoneUI?.toggleMenu(open);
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
      // In the drawer, collapsing a row before the next tap lands moves
      // the intended button. Let the click or drawer dismissal close it.
      if (phoneUI) return;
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
    phoneUI?.toggleSearch(open);
    if (open) {
      showMenu(false);
      query.focus();
    } else searchButton.focus({preventScroll:true});
  }
  searchButton.addEventListener('click', () => showSearch(panel.hidden));
  panel.querySelector('.dismiss').addEventListener('click', () => showSearch(false));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (phoneUI && (menu.classList.contains('open') || !panel.hidden)) return;
    const open = triggers.find(b => b.parentElement.classList.contains('expanded'));
    if (open) { showSection(null); open.focus(); }
    else if (menu.classList.contains('open')) { showMenu(false); mobile.focus(); }
    else if (!panel.hidden) showSearch(false);
  });

  // Use the original links and search form so every page keeps a single
  // source for navigation, search indexing and section selection.
  function mountPhone() {
    const bar = mobile.parentElement;
    const utilities = searchButton.parentElement;
    const drawer = document.createElement('dialog');
    drawer.className = 'phone-drawer';
    drawer.id = 'phone-menu';
    drawer.setAttribute('aria-label', 'Main menu');
    drawer.innerHTML = `
      <div class="drawer-track">
        <div class="drawer-sheet">
          <div class="drawer-title">Menu
            <button type="button" autofocus aria-label="Close menu">×</button>
          </div>
          <div class="drawer-links"></div>
        </div>
      </div>`;
    const track = drawer.querySelector('.drawer-track');
    const links = drawer.querySelector('.drawer-links');
    bar.append(searchButton, drawer);
    links.append(menu, utilities);
    mobile.setAttribute('aria-controls', drawer.id);
    mobile.setAttribute('aria-haspopup','dialog');
    drawer.querySelector('button').addEventListener('click', () => showMenu(false));
    drawer.addEventListener('click', e => { if (e.target === track) showMenu(false); });
    drawer.addEventListener('cancel', e => { e.preventDefault(); showMenu(false); });
    // Native scroll snap handles a left swipe, including a partial swipe back.
    track.addEventListener('scroll', () => {
      if (drawer.open && track.scrollLeft >= track.firstElementChild.offsetWidth - 1) showMenu(false);
    });

    const searchDialog = document.createElement('dialog');
    searchDialog.className = 'phone-search';
    searchDialog.id = 'phone-search';
    searchDialog.setAttribute('aria-labelledby','phone-search-title');
    searchDialog.innerHTML = '<h2 id="phone-search-title">Search DESH</h2>';
    panel.before(searchDialog);
    searchDialog.append(panel);
    searchButton.setAttribute('aria-controls',searchDialog.id);
    searchButton.setAttribute('aria-haspopup','dialog');
    query.setAttribute('enterkeyhint','search');
    query.setAttribute('autofocus','');
    const hint = query.placeholder;
    query.placeholder = 'People, research, papers…';
    searchDialog.addEventListener('cancel', e => { e.preventDefault(); showSearch(false); });
    const viewport = window.visualViewport;
    function sizeSearch() {
      if (searchDialog.open && viewport) searchDialog.style.height = viewport.height + 'px';
    }
    viewport?.addEventListener('resize', sizeSearch);

    // Turn the end-of-article index into a compact jump list at the top.
    const side = document.querySelector('main.inner-page .side');
    const crumbs = document.querySelector('.crumbs');
    const jump = document.createElement('details');
    const row = document.createElement('div');
    if (side) {
      row.className = 'phone-index';
      jump.innerHTML = '<summary>On this page</summary>';
      crumbs.before(row);
      row.append(crumbs,jump);
      jump.append(side);
      jump.addEventListener('click', e => {
        if (e.target.closest('a')) jump.open = false;
      });
    }
    return {
      toggleMenu(open) {
        if (open) {
          drawer.showModal();
          track.scrollLeft = links.scrollTop = 0;
        } else if (drawer.open) drawer.close();
      },
      toggleSearch(open) {
        if (open) {
          searchDialog.showModal();
          sizeSearch();
        } else searchDialog.close();
      },
      restore() {
        viewport?.removeEventListener('resize', sizeSearch);
        bar.append(menu);
        document.querySelector('.mast').append(utilities);
        utilities.prepend(searchButton);
        drawer.remove();
        searchDialog.replaceWith(panel);
        mobile.setAttribute('aria-controls',menu.id);
        searchButton.setAttribute('aria-controls',panel.id);
        mobile.removeAttribute('aria-haspopup');
        searchButton.removeAttribute('aria-haspopup');
        query.removeAttribute('enterkeyhint');
        query.removeAttribute('autofocus');
        query.placeholder = hint;
        if (side) {
          document.querySelector('.columns').prepend(side);
          row.replaceWith(crumbs);
        }
      }
    };
  }
  if (phoneCapable) {
    const sync = () => {
      if (!panel.hidden) showSearch(false);
      showMenu(false);
      phoneUI?.restore();
      document.documentElement.classList.toggle('android-phone', compact.matches);
      phoneUI = compact.matches ? mountPhone() : null;
    };
    compact.addEventListener('change', sync);
    sync();
  }

  // Count the current profiles only. The static HTML also supplies a no-script summary.
  const directory = document.querySelector('.people-directory');
  if (directory) {
    const totals = {};
    for (const group of directory.querySelectorAll('.story > section:not(#alumni)')) {
      totals[group.id] = group.querySelectorAll('.member').length;
    }
    totals.students = totals.doctoral + totals['project-students'];
    totals.total = totals.faculty + totals.researchers + totals.students;
    for (const field of directory.querySelectorAll('[data-count]')) {
      field.textContent = totals[field.dataset.count];
    }
  }

  // Keep the People disclosures and both sidebars in sync with direct links.
  const infoPage = 'site-info.html';
  const joinPage = document.querySelector('.join-page');
  const groups = document.querySelectorAll('.story .expandable');
  if (directory || joinPage) {
    const sidebar = document.querySelectorAll('.side a');
    const oldSections = directory ? {'#masters': '#project-students', '#engineers': '#researchers'} : {};
    const targetFor = hash => oldSections[hash] || hash;
    function selectGroup(hash) {
      for (const group of groups) {
        group.querySelector('details').open = '#' + group.id === hash;
      }
      const parent = document.getElementById(hash.slice(1))?.closest('#faculty, #photos');
      const sideHash = parent ? '#' + parent.id : hash;
      for (const link of sidebar) {
        if (link.hash === sideHash) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
    }

    // Open the requested panel before the browser measures the anchor position.
    function followLocation() {
      const hash = targetFor(location.hash);
      if (joinPage && hash === '#courses') {
        location.replace('people.html#courses');
        return;
      }
      if (joinPage && ['#privacy', '#credits', '#other'].includes(hash)) {
        location.replace(infoPage + (hash === '#other' ? '' : hash));
        return;
      }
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
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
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

  // Follow the reading position on Research, Publications and News. People
  // and Join us already track the user's explicit choice of a group or photo.
  if (!directory && !joinPage) {
    const chapters = [...document.querySelectorAll('.side a[href^="#"]')].map(link => ({
      link, section:document.getElementById(link.hash.slice(1))
    })).filter(item => item.section);
    if (chapters.length) {
      let current, frame;
      function markChapter() {
        frame = null;
        const line = Math.min(innerHeight * .2, 120);
        let next = chapters[0];
        for (const item of chapters) {
          if (item.section.getBoundingClientRect().top > line) break;
          next = item;
        }
        // The last few links can share the same scroll position. Honour
        // the selected heading when it is still visible at the end.
        if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
          const target = document.querySelector(':target')?.closest('.story > section');
          const selected = chapters.find(item => item.section === target);
          if (selected && target.getBoundingClientRect().top >= 0) next = selected;
          else if (scrollY > 0) next = chapters[chapters.length - 1];
        }
        if (next === current) return;
        current?.link.removeAttribute('aria-current');
        next.link.setAttribute('aria-current', 'location');
        current = next;
      }
      const schedule = () => { frame ??= requestAnimationFrame(markChapter); };
      window.addEventListener('scroll', schedule, {passive:true});
      window.addEventListener('resize', schedule);
      window.addEventListener('pageshow', schedule);
      window.addEventListener('hashchange', schedule);
      markChapter();
    }
  }

  // Index the actual page content on demand. No visitor queries leave the site.
  let index;
  const tidy = s => s.replace(/\s+/g, ' ').trim();
  const norm = s => s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  async function loadPages() {
    const home = document.querySelector('.mast-logo');
    const pages = [...menu.querySelectorAll(':scope > li > a'), new URL(infoPage, document.baseURI)];
    const list = await Promise.allSettled(pages.map(async link => {
      const response = await fetch(link.href);
      if (!response.ok) throw Error('Page unavailable');
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      const title = link.href === home.href ? link.textContent : doc.querySelector('h1').textContent;
      const entries = doc.querySelectorAll('.introduction, .story section:not(.photos), .photo-track figure');
      return Array.from(entries, section => {
        const owner = section.closest('section');
        const heading = owner.querySelector('h2,h3').textContent;
        // Nested sections such as the course list have their own search result.
        const text = tidy([...section.querySelectorAll('h3,h4,p,li,figcaption,tr')]
          .filter(el => el.closest('section') === owner)
          .map(el => el.tagName === 'TR' ? [...el.cells].map(c => c.textContent).join(' ') : el.textContent)
          .join(' '));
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
    if (reduced.matches || !element?.animate) return;
    const animation = element.animate(frames, {easing:settle, fill:'backwards', ...options});
    running.add(animation);
    const clear = () => running.delete(animation);
    animation.finished.then(clear, clear);
    return animation;
  }
  reduced.addEventListener('change', e => {
    if (e.matches) for (const animation of running) animation.cancel();
  });

  function revealImage(image, delay) {
    move(image, [
      {opacity:.58,clipPath:'inset(0 0 16% 0)'},
      {opacity:1,clipPath:'inset(0)'}
    ], {delay,duration:600});
  }

  // Group visible cards together. Below the fold, bring in each heading
  // and its opening text as one sequence, without delaying anchor targets.
  if (!reduced.matches && 'IntersectionObserver' in window) {
    const reveals = new IntersectionObserver(entries => {
      let order = 0;
      for (const {target, isIntersecting, boundingClientRect} of entries) {
        if (!isIntersecting) continue;
        reveals.unobserve(target);
        if (target.matches(':focus-within') || target.closest(':target') || boundingClientRect.top < 0) continue;
        const card = target.matches('.feature');
        const figure = target.matches('figure');
        const delay = Math.min(order++, 3) * 55;
        if (figure) revealImage(target.querySelector('img'), delay);
        const item = figure ? target.querySelector('figcaption') : target;
        if (!item) continue;
        move(item, [
          {opacity:.35, transform:'translateY(' + (card ? 20 : 10) + 'px)'},
          {opacity:1, transform:'none'}
        ], {delay:delay + (figure ? 90 : 0), duration:card ? 620 : 440});
      }
    }, {rootMargin:'0px 0px 12px'});
    document.querySelectorAll(
      '.feature, .introduction p, .member:not(.roster .member), .papers li, .story figure, ' +
      '.story section + section > h2, .story section + section > h2 + p'
    ).forEach(el => reveals.observe(el));
  }

  // Use the same image and crop as the page. The lens never handles clicks,
  // so the wafer link and the original figure viewer work as usual.
  function setupLens(images) {
    const fine = matchMedia('(hover:hover) and (pointer:fine)');
    const lens = document.createElement('span');
    lens.className = 'inspection-lens';
    lens.setAttribute('aria-hidden', 'true');
    const detail = new Image();
    detail.alt = '';
    lens.append(detail);
    let frame, point, inset;
    function hide() {
      if (frame != null) cancelAnimationFrame(frame);
      frame = null;
      if (lens.isConnected) lens.remove();
    }
    const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
    function draw() {
      frame = null;
      const {target, clientX, clientY} = point;
      const rect = target.getBoundingClientRect();
      const stage = target.closest('.stage');
      const bounds = stage ? stage.getBoundingClientRect() : rect;
      const zoom = 1.8;
      if (!lens.isConnected) {
        const crop = getComputedStyle(target);
        detail.src = target.currentSrc;
        detail.style.objectFit = crop.objectFit;
        detail.style.objectPosition = crop.objectPosition;
        lens.style.maxWidth = Math.floor(Math.min(bounds.width, bounds.height) - 8) + 'px';
        document.body.append(lens);
        inset = lens.offsetWidth / 2 + 4;
      }
      // Keep the rim inside the picture. Compensate for the offset so the
      // magnified point under the mouse stays aligned right up to an edge.
      const x = clamp(clientX, bounds.left + inset, bounds.right - inset);
      const y = clamp(clientY, bounds.top + inset, bounds.bottom - inset);
      const dx = (rect.left - clientX) * zoom + clientX - x;
      const dy = (rect.top - clientY) * zoom + clientY - y;
      detail.style.width = rect.width * zoom + 'px';
      detail.style.height = rect.height * zoom + 'px';
      lens.style.transform = `translate(${x}px,${y}px)`;
      detail.style.transform = `translate(${dx}px,${dy}px)`;
    }
    for (const image of images) {
      image.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || e.buttons || !fine.matches || reduced.matches || !image.naturalWidth) return;
        point = e;
        frame ??= requestAnimationFrame(draw);
      });
      image.addEventListener('pointerleave', hide);
      image.addEventListener('pointerdown', hide);
    }
    for (const event of ['scroll','resize','blur','pagehide']) window.addEventListener(event, hide, {passive:true});
    document.addEventListener('keydown', hide);
    reduced.addEventListener('change', hide);
  }
  const inspectable = document.querySelectorAll('.silicon .stage img, .research-page figure a img');
  if (inspectable.length) setupLens(inspectable);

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
  const figures = [...document.querySelectorAll(':is(main, .photos) figure > a[href]')].filter(a => a.querySelector('img'));
  if (figures.length && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
    setupViewer(figures);
  }

  // The Join us strip slides one photo at a time, including across the last/first boundary.
  function setupPhotos(photos) {
    const track = photos.querySelector('.photo-track');
    const cards = [...track.querySelectorAll('figure')];
    const controls = photos.querySelector('.photo-controls');
    const play = controls.querySelector('.photo-play');
    const count = controls.querySelector('.photo-count');
    const status = photos.querySelector('.photo-status');
    const total = cards.length;
    // Fall back to the static grid if there aren't enough photos to loop.
    if (total < 4 || !('inert' in HTMLElement.prototype)) return;
    let current = 0, timer, hovering = false, visible = true, slots;
    let paused = reduced.matches;
    const position = slot => 'translateX(calc(' + slot + ' * (100% + var(--photo-gap))))';
    const number = i => String(i).padStart(2,'0');

    function schedule() {
      clearTimeout(timer);
      if (!paused && !hovering && visible && !document.hidden) {
        timer = setTimeout(() => show(current + 1, 1), 5500);
      }
    }
    function pause(value) {
      paused = value;
      play.classList.toggle('paused', paused);
      play.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
      schedule();
    }
    function show(index, step = 0) {
      current = (index + total) % total;
      slots = Number(getComputedStyle(track).getPropertyValue('--visible'));
      cards.forEach((card, i) => {
        // The departing card ends just beyond the edge it crosses, in either direction.
        const offset = (i - current + total) % total;
        const slot = step >= 0 && offset === total - 1 ? -1 : offset;
        card.getAnimations().forEach(animation => animation.cancel());
        card.inert = slot < 0 || slot >= slots;
        card.style.transform = position(slot);
        if (step) {
          move(card, [{transform:position(slot + step)}, {transform:position(slot)}],
            {duration:820, easing:'cubic-bezier(.65,0,.2,1)'});
        }
      });
      count.textContent = number(current+1) + ' / ' + number(total);
      controls.style.setProperty('--index', current);
      schedule();
    }
    function manual(step) {
      pause(true);
      const focused = track.contains(document.activeElement);
      show(current + step, step);
      if (focused) cards[current].querySelector('a').focus({preventScroll:true});
      status.textContent = count.textContent + '. ' + cards[current].querySelector('figcaption').textContent;
    }
    const linkedPhoto = () => cards.findIndex(card => '#' + card.id === location.hash);
    function followPhoto() {
      const index = linkedPhoto();
      if (index >= 0) show(index);
    }
    photos.classList.add('ready');
    controls.hidden = false;
    controls.style.setProperty('--total', total);
    show(Math.max(0, linkedPhoto()));
    // Leave the track free for an immediate swipe.
    if (!location.hash) {
      for (let slot = 0; slot < slots; slot++) {
        revealImage(cards[slot].querySelector('img'), slot * 75);
      }
    }
    pause(paused);
    window.addEventListener('hashchange', followPhoto);
    // Selecting the same search result after the strip has moved won't fire hashchange.
    results.addEventListener('click', e => {
      if (e.target.closest('a')?.href === location.href) followPhoto();
    });
    window.addEventListener('resize', () => {
      if (Number(getComputedStyle(track).getPropertyValue('--visible')) !== slots) show(current);
    });
    reduced.addEventListener('change', () => pause(true));
    controls.querySelector('.photo-prev').addEventListener('click', () => manual(-1));
    controls.querySelector('.photo-next').addEventListener('click', () => manual(1));
    play.addEventListener('click', () => pause(!paused));
    photos.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      manual(e.key === 'ArrowLeft' ? -1 : 1);
    });
    swipe(track, manual);
    track.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') { hovering = true; schedule(); }
    });
    track.addEventListener('pointerleave', () => { hovering = false; schedule(); });
    track.addEventListener('focusin', () => pause(true));
    track.addEventListener('click', () => pause(true));
    document.addEventListener('visibilitychange', schedule);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      }).observe(track);
    }
  }

  // Settle the columns just below the header once per pass through the photos.
  // Use its height, not its moving bottom edge, for gestures that overshoot.
  function setupJoinSnap(columns) {
    const header = document.querySelector('.join-intro > header');
    const distance = () => columns.getBoundingClientRect().top - header.getBoundingClientRect().height
      - parseFloat(getComputedStyle(columns).scrollMarginTop);
    // Tab and Shift+Tab can otherwise focus a control behind the pinned header.
    header.parentElement.addEventListener('focusin', e => {
      if (header.contains(e.target) || !e.target.matches(':focus-visible')) return;
      const gap = e.target.getBoundingClientRect().top - header.getBoundingClientRect().height - 8;
      if (gap < 0) window.scrollBy({top:gap, behavior:'instant'});
    });
    const reach = () => Math.min(185, innerHeight * .22);
    let idle, frame, startY, lastY = scrollY, touching = false, armed = true;
    function cancel() {
      clearTimeout(idle);
      cancelAnimationFrame(frame);
      startY = undefined;
    }
    function start() {
      cancel();
      if (reduced.matches || !panel.hidden || menu.classList.contains('open') || document.querySelector('.viewer[open]')) return;
      // A passive wheel event can arrive after the compositor moved the page.
      const gap = distance() + scrollY - lastY;
      if (gap > reach()) armed = true;
      if (armed && gap > 0) startY = lastY;
    }
    function settleColumns() {
      if (touching || startY === undefined || scrollY <= startY) return;
      const dy = distance();
      if (dy > reach()) return;
      armed = false;
      startY = undefined;
      if (dy < -48 || Math.abs(dy) < 2 || reduced.matches) return;
      const from = scrollY, began = performance.now();
      // Ease past the target by at most six pixels, then land on the gutter.
      const overshoot = Math.sign(dy) * Math.min(6, Math.abs(dy) * .075);
      function tick(now) {
        const t = Math.max(0, Math.min(1, (now - began) / 360));
        const shift = t < .65 ? (dy + overshoot) * (1 - (1 - t/.65) ** 3)
          : dy + overshoot * (1 + Math.cos(Math.PI * (t-.65)/.35)) / 2;
        window.scrollTo({top: from + shift, behavior:'instant'});
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    function afterScroll() {
      lastY = scrollY;
      if (startY === undefined || touching) return;
      clearTimeout(idle);
      idle = setTimeout(settleColumns, 95);
    }
    window.addEventListener('wheel', e => {
      if (e.deltaY > 0 && !e.ctrlKey && Math.abs(e.deltaX) < e.deltaY) start();
      else cancel();
    }, {passive:true});
    window.addEventListener('touchstart', e => {
      touching = true;
      if (e.touches.length === 1) start();
      else cancel();
    }, {passive:true});
    window.addEventListener('touchend', () => { touching = false; afterScroll(); }, {passive:true});
    window.addEventListener('touchcancel', () => { touching = false; cancel(); }, {passive:true});
    window.addEventListener('scroll', afterScroll, {passive:true});
    for (const event of ['pointerdown','keydown','hashchange','orientationchange','pagehide']) {
      window.addEventListener(event, cancel);
    }
    reduced.addEventListener('change', cancel);
  }
  const photos = document.querySelector('.photos');
  if (photos) {
    setupPhotos(photos);
    setupJoinSnap(document.querySelector('.join-page .columns'));
  }

  const footer = document.querySelector('footer');
  // The standalone information page doubles as the source for the footer.
  function setupFooter() {
    const contacts = footer.querySelector('.footer-grid');
    const noteSelector = `a[href^="${infoPage}#"]`;
    const links = [...contacts.querySelectorAll(noteSelector)];
    let current = contacts, origin, pending, finish, request = 0;
    function makeNote(doc, link) {
      const source = doc.querySelector(link.hash);
      const other = links.find(item => item !== link);
      const note = document.createElement('section');
      note.className = 'container footer-note';
      note.hidden = true;
      note.id = 'footer-' + source.id;
      note.setAttribute('aria-labelledby', note.id + '-title');
      note.innerHTML = `
        <div class="footer-heading">
          <h2 tabindex="-1"></h2>
          <button type="button" aria-label="Close and return to contact details"><span>Close</span></button>
        </div>
        <div class="footer-copy"></div>`;
      const heading = note.querySelector('h2');
      heading.id = note.id + '-title';
      heading.textContent = source.querySelector('h2').textContent;
      heading.after(other.cloneNode(true));
      const copy = note.querySelector('.footer-copy');
      for (const p of source.querySelectorAll('p')) copy.append(p.cloneNode(true));
      for (const a of copy.querySelectorAll('a[href^="#"]')) a.href = infoPage + a.hash;
      return [link.hash, note];
    }
    function prepare() {
      if (!pending) pending = (async () => {
        const response = await fetch(infoPage);
        if (!response.ok) throw Error('Site information unavailable');
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        const notes = new Map(links.map(link => makeNote(doc, link)));
        footer.append(...notes.values());
        return notes;
      })().catch(() => { pending = null; return null; });
      return pending;
    }
    if ('IntersectionObserver' in window) {
      const preload = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) { preload.disconnect(); prepare(); }
      }, {rootMargin:'360px'});
      preload.observe(footer);
    }

    function swap(next) {
      if (current === next) return;
      finish?.();
      const previous = current;
      const before = footer.offsetHeight;
      const animate = !reduced.matches && footer.animate && 'inert' in previous && CSS.supports('mask-position','0% 0%');
      current = next;
      footer.classList.toggle('showing-note', next !== contacts);
      previous.inert = true;
      previous.classList.add('footer-wiping');
      next.hidden = false;
      const after = footer.offsetHeight;
      const target = next === contacts ? origin : next.querySelector('h2');
      target.focus({preventScroll:true});
      if (animate) {
        next.classList.add('footer-wiping');
        const wipe = [{maskPosition:'0% 0%'}, {maskPosition:'100% 0%'}];
        const out = move(previous, wipe, {duration:300, easing:'ease-in-out', fill:'forwards'});
        const enter = move(next, wipe, {direction:'reverse', duration:460, delay:285, easing:'ease-in-out'});
        const shrink = after < before && move(footer, [{height:before+'px'}, {height:after+'px'}],
          {duration:440, delay:200});
        // Complete an interrupted swap before a second click or Escape.
        finish = () => {
          out.cancel();
          enter.cancel();
          if (shrink) shrink.cancel();
          previous.hidden = true;
          previous.inert = false;
          previous.classList.remove('footer-wiping');
          next.classList.remove('footer-wiping');
          finish = null;
        };
        const done = finish;
        enter.finished.then(done, () => { if (finish === done) done(); });
      } else {
        previous.hidden = true;
        previous.inert = false;
        previous.classList.remove('footer-wiping');
      }
      if (after >= before && footer.getBoundingClientRect().bottom > innerHeight) {
        footer.scrollIntoView({block:after > innerHeight ? 'start' : 'nearest', behavior:animate ? 'smooth' : 'instant'});
      }
    }
    footer.addEventListener('click', async event => {
      if (event.target.closest('.footer-heading button')) { swap(contacts); return; }
      const link = event.target.closest(noteSelector);
      if (!link || !links.some(item => item.hash === link.hash) ||
          event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const id = ++request;
      const notes = await prepare();
      if (id !== request) return;
      if (!notes) { location.assign(link.href); return; }
      if (current === contacts) origin = link;
      swap(notes.get(link.hash));
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || document.querySelector('.viewer[open]') || !panel.hidden) return;
      request++;
      if (current !== contacts && (footer.contains(e.target) || footer.getBoundingClientRect().top < innerHeight)) {
        swap(contacts);
      }
    });
  }
  if (footer) setupFooter();

  // Keep the same symbols and rotation on phones, with independent size and path.
  if (footer && window.ResizeObserver) {
    const stacked = matchMedia('(max-width:767px)');
    const svg = name => document.createElementNS('http://www.w3.org/2000/svg', name);
    const orbit = svg('svg');
    orbit.classList.add('phone-orbit');
    orbit.setAttribute('aria-hidden', 'true');
    orbit.setAttribute('focusable', 'false');
    const centre = orbit.appendChild(svg('g'));
    const wheel = centre.appendChild(svg('g'));
    const symbols = ['package', 'wave', 'atom', 'fet', 'hbar', 'wafer', 'ic'];
    function fitPhoneOrbit(box, lines, baseRadius) {
      // The drawn arc meets the bottom at 52% of the width. Its centre sits
      // beyond the right edge, so it meets that edge about 24% down the strip.
      const radius = Math.min(box.width * .6, box.height * .78);
      let offset = Math.max(0, radius - box.width * .48);
      // The original wheel uses a 256-unit radius and larger marks in tight spaces.
      const compact = baseRadius <= 96;
      const scale = 1.3 * baseRadius / 256 * (compact ? 1.6 : 1);
      // Allow for the outermost stroke of any symbol plus a 9px gap to text.
      const clearance = radius + 28 * scale + 9;
      for (const {dx, dy} of lines) {
        if (dy < clearance) {
          offset = Math.max(offset, Math.sqrt(clearance ** 2 - dy ** 2) - dx);
        }
      }
      centre.setAttribute('transform', 'translate(' + (box.width + offset) + ' ' + box.height + ')');
      const count = symbols.length * (compact ? 1 : 2);
      if (wheel.childElementCount !== count) {
        wheel.replaceChildren();
        for (let i = 0; i < count; i++) {
          const mark = svg('use');
          mark.setAttribute('href', 'assets/img/desh-circuit.svg?v=corner-1#' + symbols[i % symbols.length]);
          wheel.append(mark);
        }
      }
      [...wheel.children].forEach((mark, i) => {
        const angle = -45 + 360 * (i % symbols.length) / symbols.length + (i >= symbols.length ? 180 : 0);
        mark.setAttribute('transform', `rotate(${angle}) translate(0 -${radius}) scale(${scale})`);
      });
      if (!orbit.isConnected) footer.append(orbit);
    }
    function fitOrbit() {
      if (footer.classList.contains('showing-note')) return;
      const box = footer.getBoundingClientRect();
      const range = document.createRange();
      const lines = [];
      let radius = Math.min(168, box.height - 10);
      for (const paragraph of footer.querySelectorAll('.footer-grid p')) {
        range.selectNodeContents(paragraph);
        for (const rect of range.getClientRects()) {
          if (!rect.width) continue;
          const dx = Math.max(0, box.right - rect.right);
          const dy = Math.max(0, box.bottom - rect.bottom);
          lines.push({dx, dy});
          radius = Math.min(radius, Math.hypot(dx, dy) - 12);
        }
      }
      radius = Math.max(0, Math.floor(radius));
      if (stacked.matches) fitPhoneOrbit(box, lines, radius);
      else orbit.remove();
      footer.style.setProperty('--corner-radius', radius + 'px');
    }
    const sizes = new ResizeObserver(fitOrbit);
    sizes.observe(footer);
    sizes.observe(footer.querySelector('.footer-grid'));
    stacked.addEventListener('change', fitOrbit);
    document.fonts.ready.then(fitOrbit);
  }

  // Keep links from the former single-page version working.
  const highlights = document.querySelector('.highlights');
  if (!highlights) return;
  const previous = {about:'#group',people:'people.html',research:'research.html',publications:'publications.html',
    teaching:'people.html#courses',news:'news.html',join:'join.html',contact:'join.html#enquiries'};
  function followLegacyLink() {
    const oldKey = location.hash.slice(1);
    if (Object.hasOwn(previous,oldKey)) location.replace(previous[oldKey]);
  }
  followLegacyLink();
  window.addEventListener('hashchange', followLegacyLink);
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
