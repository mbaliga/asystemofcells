export const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>[...e.querySelectorAll(s)];
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sm=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
export const RM=matchMedia('(prefers-reduced-motion: reduce)');
/** 0..1 through a .pin section */
export const through=(el)=>{const r=el.getBoundingClientRect();return clamp(-r.top/Math.max(1,r.height-innerHeight))};
export const inView=(el,m=0)=>{const r=el.getBoundingClientRect();return r.bottom>-m&&r.top<innerHeight+m};
/** canvas sized to its box; returns a function giving [ctx,w,h] */
export function fitCanvas(c,maxDpr=2){const x=c.getContext('2d');let w=0,h=0,d=1;const f=()=>{const r=c.getBoundingClientRect();w=r.width;h=r.height;d=Math.min(maxDpr,devicePixelRatio||1);c.width=Math.max(1,Math.round(w*d));c.height=Math.max(1,Math.round(h*d));c._new=true};
 new ResizeObserver(f).observe(c);f();return()=>{x.setTransform(d,0,0,d,0,0);return[x,w,h,d]}}
export function chrome(){
 if(self!==top)$$('a[href^=http]').forEach(a=>{a.target='_blank';a.rel='noopener'});
 document.addEventListener('click',e=>{const b=e.target.closest('.i>button');$$('.i>button[aria-expanded=true]').forEach(o=>{if(o!==b)o.setAttribute('aria-expanded','false')});
  if(b){const on=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',on);if(on){const s=b.nextElementSibling;s.style.marginLeft='0px';const r=s.getBoundingClientRect(),p=12;let d=0;if(r.left<p)d=p-r.left;else if(r.right>innerWidth-p)d=innerWidth-p-r.right;s.style.marginLeft=d+'px'}}
  const g=e.target.closest('[data-get]');if(g)$('dialog.get').showModal();
  if(e.target.matches('dialog.get')||e.target.closest('[data-close]'))$('dialog.get').close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('.i>button[aria-expanded=true]').forEach(o=>o.setAttribute('aria-expanded','false'))});
}
