// Local-only discovery. The ordinary grid remains usable before JS or after a failed download.
(() => {
  const form = document.getElementById('library-tools');
  const grid = document.getElementById('article-grid');
  if (!form || !grid) return;
  // On phones the compact layout can preload several screens of artwork.
  // Observe the reserved frame, including when search brings a card into view.
  // Native lazy loading remains the fallback with no script or observer.
  if ('IntersectionObserver' in window && matchMedia('(max-width:767px)').matches) {
    const nearby = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.firstElementChild.style.removeProperty('display');
        nearby.unobserve(target);
      }
    }, {rootMargin:'640px 0px'});
    for (const img of grid.querySelectorAll('.frame-card > img[loading="lazy"]')) {
      if (img.naturalWidth) continue;
      img.style.display='none';
      nearby.observe(img.parentElement);
    }
  }

  const query = document.getElementById('query');
  const status = document.getElementById('match-count');
  const selected = document.getElementById('selected-tags');
  const checks = Array.from(form.querySelectorAll('[name=tag]'));
  const cards = Array.from(grid.children, el => ({
    el, tags: JSON.parse(el.dataset.tags || '[]'), slug: el.dataset.slug
  }));
  const norm = s => s.normalize('NFC').toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"')
    .replace(/ς/g,'σ').replace(/\s+/g,' ').trim();
  let index, timer, generation = 0;

  function rank(article, terms) {
    if (!article) return null;
    const fields = [[10,article.title,'','title'], ...article.tags.map(t=>[6,t,'','tag']),
      [4,article.description,'','description'],[3,article.author,'','author'],
      ...article.blocks.map(([kind,id,text])=>[kind==='heading'?5:kind==='notes'?1:2,text,id,kind])];
    let score=0, best=0, excerpt;
    for (const term of terms) {
      let strongest=0;
      for (const [weight,raw,id,kind] of fields) {
        const visible=raw.normalize('NFC').replace(/\s+/g,' ').trim();
        const text=norm(visible);
        const at=text.indexOf(term);
        if (at<0) continue;
        const points=weight===10 && text!==term ? 7 : weight;
        strongest=Math.max(strongest, points);
        if (['text','notes','heading','description'].includes(kind) && points>best) {
          best=points;
          excerpt={raw:visible,at,id,kind,term};
        }
      }
      if (!strongest) return null;
      score+=strongest;
    }
    return {score,excerpt};
  }

  function snippet(card, match, terms) {
    const {raw,at,id,kind,term}=match;
    const start=Math.max(0,at-55), end=Math.min(raw.length,at+term.length+95);
    const text=raw.slice(start,end);
    const node=document.createElement('p');
    node.className='match-excerpt';
    if (kind==='notes') node.append('Notes & references · ');
    const link=document.createElement('a');
    link.href=card.slug+'.html'+(id?'#'+encodeURIComponent(id):'');
    if (start) link.append('…');
    const lower=text.normalize('NFC').toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/ς/g,'σ');
    let cursor=0;
    while (cursor<text.length) {
      const hits=terms.map(t=>[lower.indexOf(t,cursor),t.length]).filter(x=>x[0]>=0);
      if (!hits.length) break;
      const [pos,len]=hits.sort((a,b)=>a[0]-b[0] || b[1]-a[1])[0];
      link.append(text.slice(cursor,pos));
      const mark=document.createElement('mark');
      mark.textContent=text.slice(pos,pos+len);
      link.append(mark);
      cursor=pos+len;
    }
    link.append(text.slice(cursor)+(end<raw.length?'…':''));
    node.append(link);
    card.el.querySelector('.card-text').after(node);
  }

  async function update() {
    const run=++generation;
    const tags=checks.filter(c=>c.checked).map(c=>c.value);
    const mode=form.elements.mode.value;
    const terms=[...new Set(Array.from(norm(query.value).matchAll(/"([^"]+)"|[^\s"]+/gu),m=>m[1]||m[0]))];
    selected.replaceChildren();
    for (const tag of tags) {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=tag+' ×';
      button.setAttribute('aria-label','Remove '+tag);
      button.onclick=()=>{
        checks.find(c=>c.value===tag).checked=false;
        save(); query.focus();
      };
      selected.append(button);
    }
    let data, error='';
    if (terms.length) {
      status.textContent='Searching…';
      try {
        if (!index) index=fetch('../assets/search/articles.json',{cache:'no-cache'})
          .then(response=>{if(!response.ok) throw Error(); return response.json();})
          .then(rows=>new Map(rows.map(r=>[r.slug,r])));
        data=await index;
      } catch {
        index=null;
        error='Text search unavailable. Showing the library with any selected tags. ';
      }
    }
    if (run!==generation) return;
    const results=[];
    let count=0;
    for (const card of cards) {
      let show=(!tags.length && !terms.length) || !!card.slug;
      if (tags.length) show=show && tags[mode==='any'?'some':'every'](t=>card.tags.includes(t));
      const match=show && data ? rank(data.get(card.slug),terms) : null;
      if (data && !match) show=false;
      card.el.hidden=!show;
      card.el.querySelector('.match-excerpt')?.remove();
      card.el.querySelector('.card-text').hidden=!!match?.excerpt;
      if (match?.excerpt) snippet(card,match.excerpt,terms);
      if (show && card.slug) count++;
      results.push({el:card.el,score:match?.score || 0});
    }
    grid.replaceChildren(...results.sort((a,b)=>b.score-a.score).map(r=>r.el));
    status.textContent=error || (count || (!tags.length && !terms.length) ? '' : 'No matching articles. Try fewer terms or tags.');
  }

  function restore() {
    clearTimeout(timer);
    const args=new URLSearchParams(location.hash.slice(1));
    query.value=(args.get('q')||'').slice(0,300);
    for(const c of checks) c.checked=args.getAll('tag').includes(c.value);
    form.elements.mode.value=args.get('mode')==='any'?'any':'all';
    update();
  }

  function save() {
    clearTimeout(timer);
    const args=new URLSearchParams();
    if(query.value.trim()) args.set('q',query.value.trim());
    for(const c of checks) if(c.checked) args.append('tag',c.value);
    if(form.elements.mode.value==='any') args.set('mode','any');
    history.replaceState(null,'',location.pathname+location.search+(args.size?'#'+args:''));
    update();
  }
  form.hidden=false;
  form.oninput=e=>{
    if(e.target===query) {
      generation++; clearTimeout(timer); timer=setTimeout(save,180);
    } else save();
  };
  form.onsubmit=e=>{e.preventDefault();save();};
  form.onreset=()=>setTimeout(save,0);
  window.addEventListener('hashchange',restore);
  window.addEventListener('pageshow',restore);
  restore();
})();
