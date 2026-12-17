(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const menu = document.querySelector("#site-menu");
  const trigger = document.querySelector(".menu-button");
  const close = document.querySelector("#close-menu");
  const menuLinks = [...menu.querySelectorAll(".menu-links a")];
  menuLinks.forEach((a,i) => a.style.setProperty("--i", i));
  let destination = null;
  trigger.addEventListener("click", () => {
    if (menu.open) return;
    menu.showModal();
    trigger.setAttribute("aria-expanded","true");
    document.body.style.overflow = "hidden";
  });
  close.addEventListener("click", () => menu.close());
  menu.addEventListener("click", e => { if (e.target === menu) menu.close(); });
  menu.addEventListener("close", () => {
    trigger.setAttribute("aria-expanded","false");
    document.body.style.overflow = "";
    if (destination) {
      const target = destination;
      destination = null;
      requestAnimationFrame(() => {
        target.scrollIntoView({behavior: reduced.matches ? "instant" : "smooth"});
        const heading = target.querySelector("h1,h2");
        if (heading) { heading.tabIndex=-1; heading.focus({preventScroll:true}); }
      });
    } else trigger.focus({preventScroll:true});
  });
  menuLinks.forEach(a => a.addEventListener("click", e => {
    const target = document.querySelector(a.hash);
    if (!target) return;
    e.preventDefault(); destination = target; history.pushState(null,"",a.hash); menu.close();
  }));

  if ("IntersectionObserver" in window && !reduced.matches) {
    document.documentElement.classList.add("js-motion");
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({target,isIntersecting}) => {
        if (isIntersecting) { target.classList.add("visible"); observer.unobserve(target); }
      });
    }, {threshold:0.02,rootMargin:"0px 0px 40px 0px"});
    document.querySelectorAll(".reveal").forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) el.classList.add("visible"); else observer.observe(el);
    });
    reduced.addEventListener("change", () => {
      if (reduced.matches) { observer.disconnect(); document.documentElement.classList.remove("js-motion"); }
    });
  }
  const navLinks = [...document.querySelectorAll(".desktop-nav a")];
  function updateScroll(){
    const max = document.documentElement.scrollHeight - innerHeight;
    document.querySelector(".reading-progress span").style.transform = "scaleX("+ (max>0 ? scrollY/max : 0) +")";
    let current = null;
    for(const link of navLinks) {
      const section=document.querySelector(link.hash);
      if (section && section.getBoundingClientRect().top <= 145) current=link;
    }
    navLinks.forEach(link => link===current ? link.setAttribute("aria-current","location") : link.removeAttribute("aria-current"));
  }
  let frame = 0;
  addEventListener("scroll", () => { if(!frame) frame=requestAnimationFrame(()=>{frame=0;updateScroll();}); },{passive:true});
  updateScroll();

  const filters = [...document.querySelectorAll(".filter")];
  const members = [...document.querySelectorAll(".person")];
  filters.forEach(btn => btn.addEventListener("click", () => {
    const type=btn.dataset.filter;
    filters.forEach(b => {b.classList.toggle("active",b===btn);b.setAttribute("aria-pressed",String(b===btn));});
    members.forEach((member)=> {
      const show=type==="all" || member.dataset.role===type;
      member.hidden=!show;
      if (show && !reduced.matches && member.animate) member.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:350,easing:"ease-out"});
    });
  }));
  // Remote images are sourced from the lab's existing public site. Fall back
  // gracefully when the source host is unavailable, without displaying broken images.
  document.querySelectorAll("img").forEach(img => {
    const failed=()=>img.classList.add("image-error");
    img.addEventListener("error",failed);
    if(img.complete && !img.naturalWidth) failed();
  });

  const panel=document.querySelector("#stack-panel");
  const canvas=document.querySelector("#chip-canvas");
  const ctx=canvas.getContext("2d");
  const toggle=document.querySelector("#stack-toggle");
  if(!ctx) { toggle.hidden=true; return; }
  let width=1,height=1,dpr=1,scale=1,ox=0,oy=0;
  let px=0,py=0,tx=0,ty=0,spread=1,targetSpread=1,raf=0;
  let isVisible=true;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function p(x,y,z){return [ox+(x-y)*scale+px*10,oy+(x+y)*scale*.48-z*scale+py*8];}
  function polygon(points,fill,stroke=null,lw=1){
    ctx.beginPath(); points.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q)); ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}
  }
  function quad(x0,y0,x1,y1,z,fill,stroke=null){
    polygon([p(x0,y0,z),p(x1,y0,z),p(x1,y1,z),p(x0,y1,z)],fill,stroke);
  }
  function line(points,color,lw=1){
    ctx.beginPath(); points.forEach((q,i)=>i?ctx.lineTo(...q):ctx.moveTo(...q));ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.lineJoin="round";ctx.stroke();
  }
  function box(x0,y0,x1,y1,z0,z1,top,front,side,edge){
    // Visible right and front faces, then the top.
    polygon([p(x0,y1,z0),p(x1,y1,z0),p(x1,y1,z1),p(x0,y1,z1)],front,edge,.6);
    polygon([p(x1,y0,z0),p(x1,y1,z0),p(x1,y1,z1),p(x1,y0,z1)],side,edge,.6);
    quad(x0,y0,x1,y1,z1,top,edge);
  }
  function topGradient(x0,y0,x1,y1,z,c1,c2){
    const a=p(x0,y0,z),b=p(x1,y1,z),g=ctx.createLinearGradient(...a,...b);g.addColorStop(0,c1);g.addColorStop(1,c2);return g;
  }
  function bump(x,y,z,r=.049){
    const q=p(x,y,z);
    const radius=r*scale;
    const gradient=ctx.createRadialGradient(q[0]-radius*.3,q[1]-radius*.4,.1,q[0],q[1],radius);
    gradient.addColorStop(0,"#ffe7b1");gradient.addColorStop(.45,"#c9a16d");gradient.addColorStop(1,"#775038");
    ctx.beginPath();ctx.ellipse(q[0],q[1],radius,radius*.72,0,0,Math.PI*2);ctx.fillStyle=gradient;ctx.fill();ctx.strokeStyle="#f6d19d88";ctx.lineWidth=.5;ctx.stroke();
  }
  function die(x0,y0,x1,y1,z,h,type){
    const colors=type===0?["#b9cbd1","#718e9b","#425a69","#879da8"]:type===1?["#d8b393","#9a7158","#6e4b40","#d4ab81"]:["#8ba6ab","#4f6f72","#324b52","#82a1a4"];
    box(x0,y0,x1,y1,z,z+h,topGradient(x0,y0,x1,y1,z+h,colors[0],colors[1]),colors[2],colors[3],"#d4e0df66");
    const t=z+h+.001,margin=.08;
    quad(x0+margin,y0+margin,x1-margin,y1-margin,t,"#182b3b42","#d6ebe88a");
    // Deliberate fine lithographic grid, not an actual circuit layout.
    const nx=type===0?7:5,ny=type===1?6:5;
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
      const dx=(x1-x0-2*margin)/nx,dy=(y1-y0-2*margin)/ny;
      const x=x0+margin+i*dx,y=y0+margin+j*dy;
      quad(x+.012,y+.012,x+dx-.014,y+dy-.014,t+.001,(i+j)%3===0?"#e6d6ab55":"#17343d60","#e6f6ed32");
    }
    // Metallic bond pads near each edge.
    for(let i=1;i<8;i++){
      const x=x0+(x1-x0)*i/8;
      quad(x-.022,y0+.023,x+.022,y0+.055,t+.002,"#e7cda0");
      quad(x-.022,y1-.055,x+.022,y1-.023,t+.002,"#e7cda0");
    }
  }
  function resize(){
    const rect=panel.getBoundingClientRect();
    width=Math.max(1,rect.width);height=Math.max(1,rect.height);
    dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    scale=Math.min(width*.205,height*.237);ox=width*.50;oy=height*.61;
    draw();
  }
  function draw(){
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const bg=ctx.createRadialGradient(width*.52,height*.52,0,width*.52,height*.52,width*.72);
    bg.addColorStop(0,"#294453");bg.addColorStop(.7,"#152b38");bg.addColorStop(1,"#0e202b");ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    // Fine engineering grid behind the stack.
    ctx.strokeStyle="#91bcc51a";ctx.lineWidth=1;
    const spacing=33;
    for(let x=width%spacing/2;x<width;x+=spacing){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();}
    for(let y=height%spacing/2;y<height;y+=spacing){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
    // A soft shadow on the virtual ground plane.
    ctx.save();ctx.translate(ox,oy+scale*.61);ctx.scale(1,.38);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,scale*2.2);shadow.addColorStop(0,"#07141eb8");shadow.addColorStop(1,"#07141e00");
    ctx.fillStyle=shadow;ctx.beginPath();ctx.arc(0,0,scale*2.2,0,Math.PI*2);ctx.fill();ctx.restore();
    const base=.16;
    box(-1.12,-1.12,1.12,1.12,-.02,base,topGradient(-1.12,-1.12,1.12,1.12,base,"#567377","#263e42"),"#22333b","#30434a","#789194");
    box(-1.08,-1.08,1.08,1.08,base,.205,"#44615e","#7b593e","#957353","#c79d6a77");
    for(let i=0;i<12;i++) {
      const d=-.97+i*.176;
      quad(d-.036,-1.047,d+.036,-.96,.206,"#b78e5b");
      quad(-1.047,d-.036,-.96,d+.036,.206,"#b78e5b");
      quad(d-.036,.96,d+.036,1.047,.206,"#c1a073");
      quad(.96,d-.036,1.047,d+.036,.206,"#c1a073");
    }
    // The interposer moves vertically to reveal the first bump interface.
    const inter=.32+spread*.35;
    for(let i=0;i<8;i++)for(let j=0;j<8;j++)bump(-.85+i*.24,-.85+j*.24,.22,.045);
    if(spread>.13){
      for(const [x,y] of [[-1,-1],[-1,1],[1,-1],[1,1]])line([p(x,y,.22),p(x,y,inter)],"#b8c9c58c",.7);
    }
    box(-1.025,-1.025,1.025,1.025,inter,inter+.12,topGradient(-1,-1,1,1,inter+.12,"#b7b8a7","#677e7c"),"#526b6c","#6d8183","#bed8d8a1");
    const z=inter+.123;
    // RDL tracks and via landings on the interposer.
    for(let i=0;i<17;i++){
      const a=-.94+i*.115;
      const color=i%3===0?"#dfb779bb":"#dbcba86e";
      line([p(-.98,a,z),p(-.62,a,z),p(-.37,a*.82,z),p(.76,a*.82,z),p(.98,a,z)],color,Math.max(.6,scale*.009));
      line([p(a,-.98,z),p(a,-.66,z),p(a*.83,-.32,z),p(a*.83,.8,z),p(a,.98,z)],"#e7c68b59",.8);
    }
    const chips=[[-.9,-.88,-.04,.12,0], [.09,-.88,.9,-.12,1], [-.9,.25,-.04,.9,2], [.09,.03,.9,.9,0]];
    for(const [x0,y0,x1,y1] of chips){
      for(let i=0;i<6;i++)for(let j=0;j<6;j++)bump(x0+.08+(x1-x0-.16)*i/5,y0+.08+(y1-y0-.16)*j/5,z+.025,.032);
    }
    const chipz=z+.08+spread*.64;
    if(spread>.13){
      for(const [x0,y0,x1,y1] of chips){
        line([p(x0,y0,z+.03),p(x0,y0,chipz)],"#cee5e082",.7);
        line([p(x1,y1,z+.03),p(x1,y1,chipz)],"#cee5e082",.7);
      }
    }
    for(const [x0,y0,x1,y1,type] of chips.sort((a,b)=>(a[0]+a[1])-(b[0]+b[1])))die(x0,y0,x1,y1,chipz,.13,type);
    // Tiny callout indicators remain readable at narrow widths.
    ctx.font="10px ui-monospace, monospace";ctx.fillStyle="#e6d3b2";ctx.textBaseline="middle";
    if(width>420 && spread>.4){
      const top=p(.9,-.55,chipz+.13),x=width-16,y=height*.22;
      line([top,[x-94,top[1]],[x-94,y],[x,y]],"#d5b5839c",.8);ctx.textAlign="right";ctx.fillText("CHIPLETS",x,y-8);
      const b=p(-1.025,.1,inter+.05),left=16,by=height*.67;
      line([b,[left+80,b[1]],[left+80,by],[left,by]],"#b3d0d39c",.8);ctx.textAlign="left";ctx.fillStyle="#c6dad9";ctx.fillText("INTERPOSER",left,by-8);
    }
  }
  function tick(){
    raf=0;
    if(!isVisible)return;
    if(reduced.matches){px=py=0;spread=targetSpread;draw();return;}
    px+=(tx-px)*.11;py+=(ty-py)*.11;spread+=(targetSpread-spread)*.09;draw();
    if(Math.abs(tx-px)+Math.abs(ty-py)+Math.abs(targetSpread-spread)>.002)raf=requestAnimationFrame(tick);
  }
  function schedule(){if(!raf && isVisible)raf=requestAnimationFrame(tick);}
  panel.addEventListener("pointermove",e=>{
    if(reduced.matches||e.pointerType==="touch")return;
    const rect=panel.getBoundingClientRect(); tx=clamp((e.clientX-rect.left)/rect.width-.5,-.5,.5);ty=clamp((e.clientY-rect.top)/rect.height-.5,-.5,.5);schedule();
  });
  panel.addEventListener("pointerleave",()=>{tx=ty=0;schedule();});
  toggle.addEventListener("click",()=>{
    targetSpread=targetSpread===1?0:1;
    const assembled=targetSpread===0;toggle.setAttribute("aria-pressed",String(assembled));toggle.innerHTML=assembled?'Explode stack <span aria-hidden="true">↑</span>':'Assemble stack <span aria-hidden="true">↓</span>';
    schedule();
  });
  if("ResizeObserver" in window)new ResizeObserver(resize).observe(panel);else addEventListener("resize",resize);
  if("IntersectionObserver" in window)new IntersectionObserver(([e])=>{isVisible=e.isIntersecting;if(isVisible)schedule();}).observe(panel);
  reduced.addEventListener("change",schedule);
  resize();
})();
