(() => {
  const data=window.seaStarterResources;
  const groups=['入驻与资质','选品与利润','物流与仓储','短视频与广告','达人与机构','店铺运营','风险与申诉'];
  const goals=['开店前要准备什么？','这件商品值得卖吗？','第一单怎么发？','怎样展示商品、投放广告？','去哪里找合作伙伴？','开店后如何排查问题？','收到违规通知怎么办？'];
  const $=s=>document.querySelector(s);
  const input=$('.sea input'),dialog=$('#reader'),choices=$('.choices');
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const params=new URLSearchParams(location.search);
  let group=groups.includes(params.get('group'))?params.get('group'):'全部';
  input.value=params.get('q')||'';
  function update(){
    const u=new URL(location.href);
    if(input.value)u.searchParams.set('q',input.value);else u.searchParams.delete('q');
    if(group==='全部')u.searchParams.delete('group');else u.searchParams.set('group',group);
    history.replaceState(null,'',u);render();
  }
  const normalize=s=>s.toLowerCase().replace(/[\s、·]/g,'');
  function render(){
    let count=0;
    for(const b of choices.children)b.setAttribute('aria-pressed',b.textContent===group);
    $('#list').innerHTML=groups.map((name,i)=>{
      if(group!=='全部'&&group!==name)return '';
      const rows=data.filter(r=>r.group===name&&normalize([r.title,r.intro,r.market,r.group,r.source,r.scope,r.tip,'东南亚'].join(' ')).includes(normalize(input.value)));
      count+=rows.length;
      if(!rows.length)return '';
      return '<section><div class="grouphead"><b>0'+(i+1)+'</b><h3>'+name+'</h3><span>'+goals[i]+'</span></div><div class="gridsea">'+rows.map(r=>
        '<a class="entry" aria-haspopup="dialog" href="#'+r.id+'"><div class="meta">'+escape(r.market)+(r.scope?'<em>'+escape(r.scope)+'</em>':'')+'</div><h4>'+escape(r.title)+'</h4><p>'+escape(r.intro)+'</p><div class="bottom"><span>'+escape(r.source)+'</span><strong>查看介绍　→</strong></div></a>'
      ).join('')+'</div></section>';
    }).join('');
    $('#total').textContent=' · '+count+' 份资料';
    $('#empty').hidden=count!==0;
  }
  for(const name of ['全部',...groups]){
    const b=document.createElement('button');b.textContent=name;
    b.onclick=()=>{group=name;update()};choices.append(b);
  }
  input.oninput=update;
  $('#empty button').onclick=()=>{group='全部';input.value='';update();input.focus()};
  function show(){
    const r=data.find(x=>'#'+x.id===location.hash);
    if(!r){dialog.close();return}
    $('#detail').innerHTML='<small>'+escape(r.group)+'　/　'+escape(r.market)+'</small><h2 id="docTitle">'+escape(r.title)+'</h2><p>'+escape(r.intro)+'</p><aside><b>阅读建议</b>'+escape(r.tip)+'</aside><p class="note">'+escape(r.source)+' · '+escape(new URL(r.url).hostname)+'<br>本站导读免费。原站访问条件及费用未核实，可能需要登录或申请权限。</p><a href="'+escape(r.url)+'" target="_blank" rel="noopener noreferrer">查看详情，前往原文　↗</a>';
    window.trackReading($('#detail'),'sea-starter/#'+r.id,r.title);
    const more=document.createElement('div');more.className='related';
    for(const next of data.filter(x=>x.group===r.group&&x!==r).slice(0,2)){
      const a=document.createElement('a');a.href='#'+next.id;a.textContent='相关阅读 · '+next.title;more.append(a);
    }
    $('#detail').append(more);
    if(!dialog.open)dialog.showModal();else $('#closeDoc').focus();dialog.scrollTop=0;
  }
  function close(){
    if(history.state?.seaModal)history.back();
    else {history.replaceState(null,'',location.pathname+location.search);dialog.close()}
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('.entry,.banner a,.related a');
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();if(dialog.open)history.replaceState(history.state,'',a.hash);else history.pushState({seaModal:true},'',a.hash);show();
  });
  $('#closeDoc').onclick=close;
  dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
  addEventListener('hashchange',show);
  render();show();
})();