const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

window.addEventListener('load', () => window.setTimeout(() => document.querySelector('#loader')?.classList.add('hidden'), 350));

document.querySelectorAll('#year').forEach((node) => node.textContent = new Date().getFullYear());

const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
if (menuToggle && nav) menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});

const themeToggle = document.querySelector('.theme-toggle');
if (localStorage.getItem('portfolio-theme') === 'light') document.body.classList.add('light');
themeToggle?.addEventListener('click', () => {
  document.body.classList.toggle('light');
  localStorage.setItem('portfolio-theme', document.body.classList.contains('light') ? 'light' : 'dark');
});

const revealObserver = new IntersectionObserver((entries) => entries.forEach((entry) => {
  if (entry.isIntersecting) entry.target.classList.add('visible');
}), { threshold: 0.12 });
document.querySelectorAll('.reveal, .flip-card, .project-card, .calculator-card, .risk-card').forEach((element) => revealObserver.observe(element));

const roles = ['Firefighter.', 'Forex trader.', 'Web developer.'];
const typingText = document.querySelector('#typing-text');
if (typingText) {
  let roleIndex = 0, characterIndex = 0, deleting = false;
  function typeRole() {
    if (reducedMotion) { typingText.textContent = roles[0]; return; }
    const role = roles[roleIndex];
    typingText.textContent = deleting ? role.slice(0, characterIndex--) : role.slice(0, characterIndex++);
    if (!deleting && characterIndex > role.length) { deleting = true; setTimeout(typeRole, 1400); }
    else if (deleting && characterIndex < 0) { deleting = false; roleIndex = (roleIndex + 1) % roles.length; setTimeout(typeRole, 350); }
    else setTimeout(typeRole, deleting ? 45 : 75);
  }
  typeRole();
}

const concepts = {
  smc: { label: 'Institutional structure', name: 'Smart Money Concepts', description: 'Map liquidity, identify displacement, and wait for price to return to a defined order block.', items: ['Liquidity pool', 'Break of structure', 'Order block entry'] },
  zones: { label: 'Imbalance and reaction', name: 'Supply & Demand', description: 'Focus on origin zones where aggressive buying or selling previously created an imbalance.', items: ['Rally–base–drop', 'Drop–base–rally', 'Fresh zone retest'] },
  liquidity: { label: 'Where orders concentrate', name: 'Liquidity', description: 'Equal highs and lows often mark resting orders. Trade the reaction after price sweeps those levels.', items: ['Buy-side liquidity', 'Sell-side liquidity', 'Inducement and sweep'] }
};
document.querySelectorAll('.concept-tab').forEach((tab) => tab.addEventListener('click', () => {
  document.querySelectorAll('.concept-tab').forEach((item) => { item.classList.remove('active'); item.setAttribute('aria-selected', 'false'); });
  tab.classList.add('active'); tab.setAttribute('aria-selected', 'true');
  const concept = concepts[tab.dataset.concept];
  document.querySelector('#concept-label').textContent = concept.label;
  document.querySelector('#concept-name').textContent = concept.name;
  document.querySelector('#concept-description').textContent = concept.description;
  document.querySelector('#concept-list').innerHTML = concept.items.map((item) => `<li>${item}</li>`).join('');
}));

const diagram = document.querySelector('#smc-diagram');
let diagramTimer, diagramStep = 0;
function runDiagramStep() { diagramStep = (diagramStep + 1) % 7; const path = diagram?.querySelector('.price-path'); if (path) { path.style.strokeDasharray = '1200'; path.style.strokeDashoffset = String(Math.max(0, 1200 - diagramStep * 210)); } }
document.querySelector('#diagram-play')?.addEventListener('click', () => { clearInterval(diagramTimer); diagramTimer = setInterval(runDiagramStep, 900); });
document.querySelector('#diagram-pause')?.addEventListener('click', () => clearInterval(diagramTimer));
document.querySelector('#diagram-replay')?.addEventListener('click', () => { clearInterval(diagramTimer); diagramStep = 0; diagramTimer = setInterval(runDiagramStep, 900); });
document.querySelector('#direction-toggle')?.addEventListener('click', (event) => { const bullish = event.target.textContent === 'Bullish'; event.target.textContent = bullish ? 'Bearish' : 'Bullish'; diagram.querySelector('.price-path').style.transform = bullish ? 'scaleY(-1)' : 'scaleY(1)'; diagram.querySelector('.price-path').style.transformOrigin = 'center'; });

const sessionContainer = document.querySelector('#sessions');
if (sessionContainer) {
  const sessions = [{name:'Sydney',open:22,close:7},{name:'Tokyo',open:0,close:9},{name:'London',open:8,close:17},{name:'New York',open:13,close:22}];
  function updateSessions() { const now = new Date(); const utcHour = now.getUTCHours() + now.getUTCMinutes()/60; const eastAfrica = new Date(now.getTime()+3*3600000); document.querySelector('#east-africa-time').textContent = eastAfrica.toLocaleTimeString([], {timeZone:'UTC',hour:'2-digit',minute:'2-digit',second:'2-digit'}); sessionContainer.innerHTML = sessions.map((session) => { const active = session.open < session.close ? utcHour >= session.open && utcHour < session.close : utcHour >= session.open || utcHour < session.close; return `<div class="session${active?' active':''}"><b>${session.name}</b><small>${active?'OPEN NOW':'CLOSED'}</small></div>`; }).join(''); }
  updateSessions(); setInterval(updateSessions, 1000);
}

const balanceInput = document.querySelector('#balance'), riskInput = document.querySelector('#risk'), pipsInput = document.querySelector('#pips'), pairInput = document.querySelector('#pair');
function calculatePosition() { if (!balanceInput || !riskInput || !pipsInput || !pairInput) return; const balance=Number(balanceInput.value), risk=Number(riskInput.value), pips=Number(pipsInput.value), pipValue=Number(pairInput.value); if (!balance || !risk || !pips) return; const riskAmount=balance*risk/100; document.querySelector('#lot-size').textContent=(riskAmount/(pips*pipValue)).toFixed(2); document.querySelector('#risk-amount').textContent=`Risk: $${riskAmount.toFixed(2)}`; }
[balanceInput,riskInput,pipsInput,pairInput].forEach((input)=>input?.addEventListener('input',calculatePosition)); calculatePosition();

const contactForm=document.querySelector('#contact-form');
contactForm?.addEventListener('submit',async(event)=>{
  event.preventDefault();
  const status=document.querySelector('#form-status');
  const button=contactForm.querySelector('button[type="submit"]');
  if(!contactForm.checkValidity()){
    status.textContent='Please complete all fields with a valid email.';
    status.style.color='var(--ember)';
    contactForm.reportValidity();
    return;
  }
  button.disabled=true;
  button.textContent='Sending…';
  status.textContent='';
  try{
    const response=await fetch(contactForm.action,{method:'POST',body:new FormData(contactForm),headers:{Accept:'application/json'}});
    if(response.ok){
      status.textContent='Thank you — your message has been sent.';
      status.style.color='var(--teal)';
      contactForm.reset();
    }else{
      status.textContent='Sorry, the message could not be sent. Please try again.';
      status.style.color='var(--ember)';
    }
  }catch(error){
    status.textContent='Unable to connect. Please check your connection and try again.';
    status.style.color='var(--ember)';
  }finally{
    button.disabled=false;
    button.innerHTML='Send message <span>↗</span>';
  }
});

const marketCanvas=document.querySelector('#market-canvas'); if(marketCanvas){const context=marketCanvas.getContext('2d');let width=0,height=0,candles=[],embers=[],mouseX=-100,mouseY=-100,active=true;function resize(){const rect=marketCanvas.getBoundingClientRect();width=rect.width;height=rect.height;const dpr=Math.min(window.devicePixelRatio||1,2);marketCanvas.width=width*dpr;marketCanvas.height=height*dpr;context.setTransform(dpr,0,0,dpr,0,0);candles=[];for(let x=0;x<width+30;x+=24){candles.push({x,y:height*.58+(Math.random()-.5)*90,height:18+Math.random()*48,up:Math.random()>.45});}}resize();window.addEventListener('resize',resize);marketCanvas.parentElement.addEventListener('mousemove',(event)=>{const rect=marketCanvas.getBoundingClientRect();mouseX=event.clientX-rect.left;mouseY=event.clientY-rect.top;});function draw(){if(active){context.clearRect(0,0,width,height);candles.forEach((candle)=>{candle.x-=reducedMotion?0:.12;if(candle.x<-30)candle.x=width+20;const near=Math.abs(candle.x-mouseX)<80;context.globalAlpha=near?.9:.28;context.fillStyle=candle.up?'#00e5c0':'#ff5a1f';context.fillRect(candle.x,candle.y-candle.height/2,8,near?candle.height+28:candle.height);});context.globalAlpha=1;}if(!reducedMotion)requestAnimationFrame(draw);}draw();}

const chartCanvas=document.querySelector('#chart-canvas');
if(chartCanvas){
  const context=chartCanvas.getContext('2d');
  const dateInput=document.querySelector('#chart-date');
  const liveStatus=document.querySelector('#chart-live-status');
  let timeframe='1H';
  let selectedDate=new Date();
  let mousePosition=null;
  let liveCandles=[];
  let derivSocket=null;
  let reconnectTimer=null;
  let goldSymbolIndex=0;
  const goldSymbols=['frxXAUUSD','OTC:XAUUSD'];

  if(dateInput) dateInput.value=selectedDate.toISOString().slice(0,10);

  function randomFor(seed){let value=seed%2147483647;if(value<=0)value+=2147483646;return()=>{value=value*16807%2147483647;return value/2147483647;};}
  function createFallbackCandles(){
    const seed=Number(selectedDate.toISOString().slice(0,10).replaceAll('-',''))+timeframe.length*97;
    const random=randomFor(seed),count=timeframe==='1W'?28:timeframe==='1D'?34:42;
    const candles=[];let close=2340;
    for(let i=0;i<count;i+=1){const open=close;close=open+(random()-0.46)*(timeframe==='1W'?26:timeframe==='1D'?18:10);candles.push({epoch:selectedDate.getTime()/1000+(i-count)*3600,open,close,high:Math.max(open,close)+3+random()*9,low:Math.min(open,close)-3-random()*9});}
    return candles;
  }

  function timeframeToDeriv(){return timeframe==='1W'?604800:timeframe==='1D'?86400:timeframe==='4H'?14400:3600;}
  function timeframeLabel(granularity){if(granularity===604800)return '1W';if(granularity===86400)return '1D';if(granularity===14400)return '4H';return '1H';}

  function setLiveStatus(text,state=''){if(liveStatus){liveStatus.textContent=text;liveStatus.className=`chart-symbol ${state}`.trim();}}

  function connectDeriv(){
    if(derivSocket){derivSocket.close();derivSocket=null;}
    if(!('WebSocket' in window)){setLiveStatus('Fallback','offline');return;}
    derivSocket=new WebSocket('wss://ws.derivws.com/websockets/v3?app_id=1089');
    derivSocket.addEventListener('open',()=>{
      const symbol=goldSymbols[goldSymbolIndex];
      derivSocket.send(JSON.stringify({ticks_history:symbol,adjust_start_time:1,count:120,end:'latest',granularity:timeframeToDeriv(),style:'candles',subscribe:1}));
    });
    derivSocket.addEventListener('message',event=>{
      const message=JSON.parse(event.data);
      if(message.error){
        if(goldSymbolIndex<goldSymbols.length-1){goldSymbolIndex+=1;derivSocket.close();derivSocket=null;connectDeriv();}
        else{setLiveStatus('Unavailable','offline');drawChart();}
        return;
      }
      if(message.candles){
        liveCandles=message.candles.map(function(candle){
          return { epoch:candle.epoch, open:Number(candle.open), close:Number(candle.close), high:Number(candle.high), low:Number(candle.low) };
        });
        setLiveStatus('Live','live');drawChart();
      }
      if(message.history&&message.history.candles){
        liveCandles=message.history.candles.map(function(candle){
          return { epoch:candle.epoch, open:Number(candle.open), close:Number(candle.close), high:Number(candle.high), low:Number(candle.low) };
        });
        setLiveStatus('Live','live');drawChart();
      }
    });
    derivSocket.addEventListener('close',()=>{
      setLiveStatus(liveCandles.length?'Reconnecting':'Fallback','offline');
      clearTimeout(reconnectTimer);
      reconnectTimer=setTimeout(()=>connectDeriv(),5000);
    });
    derivSocket.addEventListener('error',()=>setLiveStatus('Fallback','offline'));
  }

  function drawChart(){
    const candles=liveCandles.length?liveCandles:createFallbackCandles();
    const rect=chartCanvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    chartCanvas.width=rect.width*dpr;chartCanvas.height=rect.height*dpr;context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,rect.width,rect.height);
    const rightPadding=58,bottomPadding=26,plotWidth=rect.width-rightPadding,plotHeight=rect.height-bottomPadding;
    const max=Math.max(...candles.map(candle=>candle.high)),min=Math.min(...candles.map(candle=>candle.low)),range=max-min||1,step=plotWidth/candles.length;
    const candleWidth=Math.max(3,Math.min(12,step*0.58)),toY=price=>plotHeight-((price-min)/range)*(plotHeight-18)-9;
    const lineColor=getComputedStyle(document.body).getPropertyValue('--line'),muted=getComputedStyle(document.body).getPropertyValue('--muted');
    context.strokeStyle=lineColor;context.lineWidth=1;context.font='10px Inter, system-ui, sans-serif';
    for(let i=0;i<=5;i+=1){const y=10+i*(plotHeight-20)/5;context.beginPath();context.moveTo(0,y);context.lineTo(plotWidth,y);context.stroke();context.fillStyle=muted;context.textAlign='left';context.fillText((max-i*range/5).toFixed(2),plotWidth+8,y+3);}
    candles.forEach((candle,index)=>{
      const x=step*index+step/2,isUp=candle.close>=candle.open,color=isUp?'#00b894':'#df6a3a';context.strokeStyle=color;context.fillStyle=color;
      context.beginPath();context.moveTo(x,toY(candle.high));context.lineTo(x,toY(candle.low));context.stroke();
      context.fillRect(x-candleWidth/2,Math.min(toY(candle.open),toY(candle.close)),candleWidth,Math.max(2,Math.abs(toY(candle.close)-toY(candle.open))));
      if(index%Math.max(2,Math.floor(candles.length/6))===0){const labelDate=new Date(candle.epoch*1000);context.fillStyle=muted;context.textAlign='center';context.fillText(labelDate.toLocaleDateString([],{month:'short',day:'numeric'}),x,rect.height-8);}
    });
    if(mousePosition){const index=Math.max(0,Math.min(candles.length-1,Math.floor(mousePosition.x/step))),candle=candles[index],x=step*index+step/2;context.setLineDash([4,4]);context.strokeStyle=muted;context.beginPath();context.moveTo(x,0);context.lineTo(x,plotHeight);context.moveTo(0,mousePosition.y);context.lineTo(plotWidth,mousePosition.y);context.stroke();context.setLineDash([]);const label=`O ${candle.open.toFixed(2)}  H ${candle.high.toFixed(2)}  L ${candle.low.toFixed(2)}  C ${candle.close.toFixed(2)}`;context.textAlign='left';context.fillStyle=getComputedStyle(document.body).getPropertyValue('--surface-2');context.fillRect(8,8,context.measureText(label).width+16,24);context.fillStyle=getComputedStyle(document.body).getPropertyValue('--text');context.fillText(label,16,24);}
    const last=candles[candles.length-1],lastY=toY(last.close);context.setLineDash([3,3]);context.strokeStyle=last.close>=last.open?'#00b894':'#df6a3a';context.beginPath();context.moveTo(0,lastY);context.lineTo(plotWidth,lastY);context.stroke();context.setLineDash([]);
  }

  document.querySelectorAll('.chart-timeframe').forEach(button=>button.addEventListener('click',()=>{
    document.querySelectorAll('.chart-timeframe').forEach(item=>item.classList.remove('active'));button.classList.add('active');timeframe=button.dataset.timeframe;liveCandles=[];connectDeriv();drawChart();
  }));
  dateInput?.addEventListener('change',()=>{if(dateInput.value){selectedDate=new Date(`${dateInput.value}T12:00:00`);drawChart();}});
  document.querySelector('#chart-prev')?.addEventListener('click',()=>{selectedDate.setDate(selectedDate.getDate()-1);dateInput.value=selectedDate.toISOString().slice(0,10);drawChart();});
  document.querySelector('#chart-next')?.addEventListener('click',()=>{selectedDate.setDate(selectedDate.getDate()+1);dateInput.value=selectedDate.toISOString().slice(0,10);drawChart();});
  chartCanvas.addEventListener('mousemove',event=>{const rect=chartCanvas.getBoundingClientRect();mousePosition={x:event.clientX-rect.left,y:event.clientY-rect.top};drawChart();});
  chartCanvas.addEventListener('mouseleave',()=>{mousePosition=null;drawChart();});
  window.addEventListener('resize',drawChart);
  setLiveStatus('Connecting','');
  connectDeriv();
  drawChart();
}

const drawingCanvas=document.querySelector('#drawing-canvas');
if(drawingCanvas&&chartCanvas){
  const drawingContext=drawingCanvas.getContext('2d');
  let drawingTool='cursor';
  let drawingStart=null;
  let drawingPointer=null;
  let drawings=[];

  try{drawings=JSON.parse(localStorage.getItem('gold-chart-drawings')||'[]');}catch(error){drawings=[];}

  function saveDrawings(){localStorage.setItem('gold-chart-drawings',JSON.stringify(drawings));}
  function getCanvasPoint(event){const rect=drawingCanvas.getBoundingClientRect();return{x:event.clientX-rect.left,y:event.clientY-rect.top};}

  function drawToolLine(context,start,end,color='#df6a3a',ray=false){
    context.save();context.strokeStyle=color;context.fillStyle=color;context.lineWidth=2;context.setLineDash([6,4]);
    context.beginPath();context.moveTo(start.x,start.y);
    if(ray){const dx=end.x-start.x,dy=end.y-start.y;if(dx===0)return;const slope=dy/dx;context.lineTo(drawingCanvas.clientWidth,start.y+slope*(drawingCanvas.clientWidth-start.x));}
    else context.lineTo(end.x,end.y);
    context.stroke();context.setLineDash([]);context.restore();
  }

  function redrawDrawings(){
    const rect=drawingCanvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
    drawingCanvas.width=rect.width*dpr;drawingCanvas.height=rect.height*dpr;
    drawingContext.setTransform(dpr,0,0,dpr,0,0);drawingContext.clearRect(0,0,rect.width,rect.height);

    drawings.forEach(drawing=>{
      if(drawing.type==='trend'||drawing.type==='ray'){drawToolLine(drawingContext,drawing.start,drawing.end,'#df6a3a',drawing.type==='ray');}
      if(drawing.type==='horizontal'){drawingContext.save();drawingContext.strokeStyle='#df6a3a';drawingContext.setLineDash([7,5]);drawingContext.beginPath();drawingContext.moveTo(0,drawing.start.y);drawingContext.lineTo(rect.width-drawingCanvas.clientWidth*0.076,drawingContext.moveTo(0,drawing.start.y));drawingContext.stroke();drawingContext.restore();
}
      if(drawing.type==='rectangle'){drawingContext.save();drawingContext.strokeStyle='#df6a3a';drawingContext.fillStyle='rgba(223,106,58,.12)';drawingContext.fillRect(drawing.start.x,drawing.start.y,drawing.end.x-drawing.start.x,drawing.end.y-drawing.start.y);drawingContext.strokeRect(drawing.start.x,drawing.start.y,drawing.end.x-drawing.start.x,drawing.end.y-drawing.start.y);drawingContext.restore();
}
      if(drawing.type==='fibonacci'){const levels=[0,0.236,0.382,0.5,0.618,0.786,1];drawingContext.save();drawingContext.strokeStyle='#df6a3a';drawingContext.fillStyle='#df6a3a';drawingContext.font='10px Inter, system-ui, sans-serif';levels.forEach(level=>{const y=drawing.start.y+(drawing.end.y-drawing.start.y)*level;drawingContext.setLineDash([5,4]);drawingContext.beginPath();drawingContext.moveTo(drawing.start.x,y);drawingContext.lineTo(drawing.end.x,y);drawingContext.stroke();drawingContext.setLineDash([]);drawingContext.fillText(String(level),drawing.end.x+6,y+3);});drawingContext.restore();
}
    });

    if(drawingStart&&drawingPointer&&drawingTool!=='cursor'){
      if(drawingTool==='trend'||drawingTool==='ray')drawToolLine(drawingContext,drawingStart,drawingPointer,'#df6a3a',drawingTool==='ray');
      if(drawingTool==='horizontal'){drawingContext.save();drawingContext.strokeStyle='#df6a3a';drawingContext.setLineDash([7,5]);drawingContext.beginPath();drawingContext.moveTo(0,drawingPointer.y);drawingContext.lineTo(rect.width,drawingPointer.y);drawingContext.stroke();drawingContext.restore();
}
      if(drawingTool==='rectangle'){drawingContext.save();drawingContext.strokeStyle='#df6a3a';drawingContext.fillStyle='rgba(223,106,58,.12)';drawingContext.fillRect(drawingStart.x,drawingStart.y,drawingPointer.x-drawingStart.x,drawingPointer.y-drawingStart.y);drawingContext.strokeRect(drawingStart.x,drawingStart.y,drawingPointer.x-drawingStart.x,drawingPointer.y-drawingStart.y);drawingContext.restore();
}
      if(drawingTool==='fibonacci'){const levels=[0,0.236,0.382,0.5,0.618,0.786,1];drawingContext.save();drawingContext.strokeStyle='#df6a3a';drawingContext.fillStyle='#df6a3a';drawingContext.font='10px Inter, system-ui, sans-serif';levels.forEach(level=>{const y=drawingStart.y+(drawingPointer.y-drawingStart.y)*level;drawingContext.setLineDash([5,4]);drawingContext.beginPath();drawingContext.moveTo(drawingStart.x,y);drawingContext.lineTo(drawingPointer.x,y);drawingContext.stroke();drawingContext.setLineDash([]);drawingContext.fillText(String(level),drawingPointer.x+6,y+3);});drawingContext.restore();
}
    }
  }

  document.querySelectorAll('.chart-tool').forEach(button=>button.addEventListener('click',()=>{
    const tool=button.dataset.tool;
    if(tool==='clear'){drawings=[];saveDrawings();redrawDrawings();return;}
    document.querySelectorAll('.chart-tool').forEach(item=>item.classList.remove('active'));button.classList.add('active');drawingTool=tool;
  }));

  drawingCanvas.addEventListener('pointerdown',event=>{
    if(drawingTool==='cursor')return;
    drawingCanvas.setPointerCapture?.(event.pointerId);
    drawingStart=getCanvasPoint(event);drawingPointer=drawingStart;
  });
  drawingCanvas.addEventListener('pointermove',event=>{if(drawingStart&&drawingTool!=='cursor'){drawingPointer=getCanvasPoint(event);redrawDrawings();}});
  drawingCanvas.addEventListener('pointerup',event=>{
    if(!drawingStart||drawingTool==='cursor')return;
    const end=getCanvasPoint(event);
    if(drawingTool==='horizontal')drawings.push({type:'horizontal',start:{x:0,y:drawingStart.y},end:{x:end.x,y:drawingStart.y}});
    else drawings.push({type:drawingTool,start:drawingStart,end});
    saveDrawings();drawingStart=null;drawingPointer=null;redrawDrawings();
  });

  window.addEventListener('resize',redrawDrawings);
  redrawDrawings();
}

const journalForm=document.querySelector('#journal-form');
if(journalForm){
  const storageKey='mwesh-trading-journal';
  const dateInput=document.querySelector('#trade-date');
  const screenshotInput=document.querySelector('#trade-screenshot');
  const preview=document.querySelector('#journal-preview');
  const previewImage=document.querySelector('#journal-preview-image');
  const filterButtons=document.querySelectorAll('.journal-filter button');
  let journalEntries=[];
  let activeFilter='all';
  let pendingScreenshot='';
  try{journalEntries=JSON.parse(localStorage.getItem(storageKey)||'[]');}catch(error){journalEntries=[];}
  dateInput.value=new Date().toISOString().slice(0,10);

  function escapeHtml(value){return String(value??'').replace(/[&<>'"]/g,(character)=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'})[character]);}
  function saveEntries(){try{localStorage.setItem(storageKey,JSON.stringify(journalEntries));return true;}catch(error){alert('Browser storage is full. Remove or resize the chart screenshot.');return false;}}
  function calculateRR(trade){const entry=Number(trade.entry),stop=Number(trade.sl),target=Number(trade.tp);if(!entry||!stop||!target)return 0;const risk=Math.abs(entry-stop),reward=Math.abs(target-entry);return risk?reward/risk:0;}
  function clearForm(){journalForm.reset();document.querySelector('#trade-id').value='';document.querySelector('#journal-form-title').textContent='Log a trade';document.querySelector('.journal-save').textContent='Save trade';dateInput.value=new Date().toISOString().slice(0,10);document.querySelector('#liquidity-field').hidden=true;document.querySelector('#trade-liquidity').value='';pendingScreenshot='';preview.hidden=true;previewImage.removeAttribute('src');}

  const biasSelect=document.querySelector('#trade-bias');
  const liquidityField=document.querySelector('#liquidity-field');
  function updateLiquidityField(){
    const isRanging=biasSelect.value==='Ranging';
    liquidityField.hidden=!isRanging;
    document.querySelector('#trade-liquidity').required=isRanging;
    if(!isRanging)document.querySelector('#trade-liquidity').value='';
  }
  biasSelect.addEventListener('change',updateLiquidityField);

  function updateSummary(){
    const total=journalEntries.length,wins=journalEntries.filter((trade)=>trade.result==='win').length;
    const pnl=journalEntries.reduce((sum,trade)=>sum+(Number(trade.pnl)||0),0);
    const rrValues=journalEntries.map(calculateRR).filter((value)=>value>0);
    const averageRR=rrValues.length?rrValues.reduce((sum,value)=>sum+value,0)/rrValues.length:0;
    document.querySelector('#stat-total').textContent=String(total);
    document.querySelector('#stat-winrate').textContent=`${total?((wins/total)*100).toFixed(1):'0'}%`;
    const pnlNode=document.querySelector('#stat-pnl');
    pnlNode.textContent=`${pnl>=0?'$':'-$'}${Math.abs(pnl).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`;
    pnlNode.style.color=pnl>=0?'var(--teal)':'var(--ember)';
    document.querySelector('#stat-rr').textContent=`1:${averageRR.toFixed(2)}`;
  }

  function renderMonthlyPerformance(){
    const container=document.querySelector('#monthly-performance'),now=new Date(),monthData=[];
    for(let offset=5;offset>=0;offset-=1){const date=new Date(now.getFullYear(),now.getMonth()-offset,1),key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;const pnl=journalEntries.reduce((sum,trade)=>trade.date?.startsWith(key)?sum+(Number(trade.pnl)||0):sum,0);monthData.push({label:date.toLocaleDateString(undefined,{month:'short'}),pnl});}
    const max=Math.max(...monthData.map((month)=>Math.abs(month.pnl)),1);
    container.innerHTML=monthData.map((month)=>{const height=month.pnl?Math.max(8,(Math.abs(month.pnl)/max)*78):3;const value=month.pnl?`${month.pnl>=0?'+':'-'}${Math.abs(month.pnl).toFixed(0)}`:'0';return `<div class="month-bar${month.pnl<0?' negative':''}"><b>${value}</b><div class="month-bar-track"><div class="month-bar-fill" style="height:${height}px"></div></div><span>${escapeHtml(month.label)}</span></div>`;}).join('');
  }

  function renderJournal(){
    const query=document.querySelector('#journal-search').value.trim().toLowerCase();
    const visibleEntries=journalEntries.filter((trade)=>{const matchesFilter=activeFilter==='all'||trade.result===activeFilter;const matchesSearch=!query||`${trade.market} ${trade.bias} ${trade.liquidity} ${trade.notes} ${trade.direction}`.toLowerCase().includes(query);return matchesFilter&&matchesSearch;}).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    const list=document.querySelector('#trade-list');
    if(!visibleEntries.length){list.innerHTML='<div class="trade-empty">No trades match this view.</div>';}
    else{list.innerHTML=visibleEntries.map((trade)=>{const rr=calculateRR(trade),pnl=Number(trade.pnl)||0,resultLabel=trade.result==='breakeven'?'Break-even':trade.result,tags=(trade.tags||[]).map((tag)=>`<span>${escapeHtml(tag)}</span>`).join('');const biasDetail=trade.bias==='Ranging'&&trade.liquidity?`Ranging · Liquidity ${escapeHtml(trade.liquidity)}`:escapeHtml(trade.bias||'—');return `<article class="trade-entry"><div class="trade-entry-head"><b>${escapeHtml(trade.market)} · ${escapeHtml(trade.direction)}</b><span class="trade-status ${trade.result}">${escapeHtml(resultLabel)}</span></div>${trade.screenshot?`<img class="trade-entry-screenshot" src="${trade.screenshot}" alt="Trade chart screenshot">`:''}<dl class="trade-meta"><div><dt>Date</dt><dd>${escapeHtml(trade.date)}</dd></div><div><dt>Daily bias</dt><dd>${biasDetail}</dd></div><div><dt>P&amp;L</dt><dd>${pnl>=0?'+':'-'}${Math.abs(pnl).toFixed(2)}</dd></div><div><dt>R:R</dt><dd>1:${rr.toFixed(2)}</dd></div><div><dt>Entry</dt><dd>${escapeHtml(trade.entry||'—')}</dd></div><div><dt>SL / TP</dt><dd>${escapeHtml(trade.sl||'—')} / ${escapeHtml(trade.tp||'—')}</dd></div></dl>${tags?`<div class="trade-tags">${tags}</div>`:''}${trade.notes?`<p class="trade-entry-notes">${escapeHtml(trade.notes)}</p>`:''}<div class="trade-entry-actions"><button type="button" data-edit="${escapeHtml(trade.id)}">Edit</button><button class="trade-delete" type="button" data-delete="${escapeHtml(trade.id)}">Delete</button></div></article>`;}).join('');}
    updateSummary();renderMonthlyPerformance();
  }

  screenshotInput.addEventListener('change',()=>{const file=screenshotInput.files?.[0];if(!file)return;if(file.size>1200000){alert('Please choose an image smaller than 1.2 MB.');screenshotInput.value='';return;}const reader=new FileReader();reader.addEventListener('load',()=>{pendingScreenshot=String(reader.result);previewImage.src=pendingScreenshot;preview.hidden=false;});reader.readAsDataURL(file);});
  document.querySelector('#journal-preview-remove').addEventListener('click',()=>{pendingScreenshot='';screenshotInput.value='';preview.hidden=true;previewImage.removeAttribute('src');});
  document.querySelector('#journal-clear').addEventListener('click',clearForm);
  document.querySelector('#journal-search').addEventListener('input',renderJournal);
  filterButtons.forEach((button)=>button.addEventListener('click',()=>{filterButtons.forEach((item)=>item.classList.remove('active'));button.classList.add('active');activeFilter=button.dataset.filter;renderJournal();}));

  journalForm.addEventListener('submit',(event)=>{
    event.preventDefault();
    const id=document.querySelector('#trade-id').value;
    const trade={id:id||`${Date.now()}-${Math.random().toString(16).slice(2)}`,date:dateInput.value,market:document.querySelector('#trade-market').value.trim().toUpperCase(),direction:document.querySelector('#trade-direction').value,bias:document.querySelector('#trade-bias').value,liquidity:document.querySelector('#trade-bias').value==='Ranging'?document.querySelector('#trade-liquidity').value:'',entry:document.querySelector('#trade-entry').value,sl:document.querySelector('#trade-sl').value,tp:document.querySelector('#trade-tp').value,pnl:document.querySelector('#trade-pnl').value,result:document.querySelector('#trade-result').value,notes:document.querySelector('#trade-notes').value.trim(),tags:Array.from(journalForm.querySelectorAll('input[name="trade-tags"]:checked')).map((input)=>input.value),screenshot:pendingScreenshot};
    if(!trade.date||!trade.market||!trade.bias)return;
    if(trade.bias==='Ranging'&&!trade.liquidity)return;
    if(id)journalEntries=journalEntries.map((entry)=>entry.id===id?trade:entry);else journalEntries.push(trade);
    if(saveEntries()){clearForm();renderJournal();}
  });

  document.querySelector('#trade-list').addEventListener('click',(event)=>{
    const editButton=event.target.closest('[data-edit]'),deleteButton=event.target.closest('[data-delete]');
    if(editButton){const trade=journalEntries.find((entry)=>entry.id===editButton.dataset.edit);if(!trade)return;document.querySelector('#trade-id').value=trade.id;dateInput.value=trade.date||'';document.querySelector('#trade-market').value=trade.market||'';document.querySelector('#trade-direction').value=trade.direction||'Long';document.querySelector('#trade-bias').value=trade.bias||'';document.querySelector('#trade-liquidity').value=trade.liquidity||'';updateLiquidityField();document.querySelector('#trade-entry').value=trade.entry||'';document.querySelector('#trade-sl').value=trade.sl||'';document.querySelector('#trade-tp').value=trade.tp||'';document.querySelector('#trade-pnl').value=trade.pnl||'';document.querySelector('#trade-result').value=trade.result||'win';document.querySelector('#trade-notes').value=trade.notes||'';journalForm.querySelectorAll('input[name="trade-tags"]').forEach((input)=>{input.checked=(trade.tags||[]).includes(input.value);});pendingScreenshot=trade.screenshot||'';if(pendingScreenshot){previewImage.src=pendingScreenshot;preview.hidden=false;}else{preview.hidden=true;}document.querySelector('#journal-form-title').textContent='Edit trade';document.querySelector('.journal-save').textContent='Update trade';document.querySelector('.journal-entry-card').scrollIntoView({behavior:reducedMotion?'auto':'smooth',block:'start'});}
    if(deleteButton){const trade=journalEntries.find((entry)=>entry.id===deleteButton.dataset.delete);if(trade&&confirm(`Delete ${trade.market} trade from ${trade.date}?`)){journalEntries=journalEntries.filter((entry)=>entry.id!==trade.id);saveEntries();renderJournal();}}
  });

  document.querySelector('#journal-export').addEventListener('click',()=>{const headers=['Date','Market','Direction','Daily Bias','Liquidity','Entry','Stop Loss','Take Profit','Profit Loss','Result','R:R','Tags','Notes'];const rows=journalEntries.map((trade)=>[trade.date,trade.market,trade.direction,trade.bias,trade.liquidity,trade.entry,trade.sl,trade.tp,trade.pnl,trade.result,calculateRR(trade).toFixed(2),(trade.tags||[]).join('; '),trade.notes]);const csv=[headers,...rows].map((row)=>row.map((value)=>`"${String(value??'').replaceAll('"','""')}"`).join(',')).join('\n');const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));link.download=`mwesh-trading-journal-${new Date().toISOString().slice(0,10)}.csv`;link.click();URL.revokeObjectURL(link.href);});
  updateLiquidityField();
  renderJournal();
}
