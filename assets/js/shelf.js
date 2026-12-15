(() => {
  const prefix='trc.library.v1.';
  const memory={};
  const valid=x=>x && typeof x.title==='string' && /^(sea-starter\/#[-a-z0-9]+|handbook\/read\/\?p=[\w-]+)$/.test(x.path);
  function read(key){
    if(memory[key])return memory[key];
    try{return JSON.parse(localStorage.getItem(prefix+key)||'[]').filter(valid)}catch{return []}
  }
  function write(key,rows){
    try{localStorage.setItem(prefix+key,JSON.stringify(rows))}
    catch{memory[key]=rows}
  }
  window.trackReading=(host,path,title)=>{
    const item={path,title};
    if(!valid(item))return;
    const other=key=>read(key).filter(x=>x.path!==path);
    write('recent',[item,...other('recent')].slice(0,24));
    const b=document.createElement('button');
    b.className='keep';
    function sync(){
      const saved=read('saved').some(x=>x.path===path);
      b.setAttribute('aria-pressed',String(saved));
      b.textContent=(saved?'★ 已收藏':'☆ 收藏这篇')+(memory.saved?'（仅本页）':'');
    }
    b.onclick=()=>{
      const list=other('saved');
      if(!read('saved').some(x=>x.path===path))list.unshift(item);
      write('saved',list);sync();
    };
    sync();host.append(b);
  };
  const shelf=document.querySelector('#shelf');
  if(!shelf)return;
  const bar=document.querySelector('#library');
  function display(){
    const key=['saved','recent'].includes(location.hash.slice(1))?location.hash.slice(1):'start';
    for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.view===key));
    shelf.hidden=key==='start';
    document.querySelector('#start').hidden=!shelf.hidden;
    if(shelf.hidden)return;
    const rows=read(key);
    const hint=document.createElement('p');
    hint.textContent=rows.length?'仅保存在当前浏览器。':key==='saved'?'在东南亚资料详情或跨境实战手册文章中点击「收藏这篇」，即可在这里找到。':'读过的东南亚资料和实战手册文章会显示在这里。';
    shelf.replaceChildren(hint);
    if(key==='recent'&&rows.length){
      const clear=document.createElement('button');clear.className='clear-log';clear.textContent='清空浏览记录';
      clear.onclick=()=>{write(key,[]);display()};shelf.append(clear);
    }
    for(const x of rows){
      const a=document.createElement('a'),meta=document.createElement('small');
      a.href=x.path;
      meta.textContent=x.path.startsWith('sea')?'东南亚从 0 到 1':'跨境实战手册';
      if(x.path.includes('?p='))try{
        const pct=Number(localStorage.getItem('handbook-progress-'+x.path.split('=')[1]));
        if(pct>0&&pct<=100)meta.textContent+=' · 已读 '+pct+'%';
      }catch{}
      a.append(meta,x.title);shelf.append(a);
    }
  }
  for(const b of bar.children)b.onclick=()=>{location.hash=b.dataset.view==='start'?'topics':b.dataset.view};
  for(const event of ['hashchange','pageshow','storage'])addEventListener(event,display);
  display();
})();