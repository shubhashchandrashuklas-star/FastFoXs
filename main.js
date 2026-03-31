// =====================================================================
// HELPERS
// =====================================================================
function escH(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function fmtBytes(b){
  if(b<1024)return b+' B';
  if(b<1048576)return (b/1024).toFixed(1)+' KB';
  return (b/1048576).toFixed(1)+' MB';
}
function parseCSVRow(row){
  return row.split(',').map(function(v){return v.replace(/^"|"$/g,'');});
}
function escCSV(v,sep){
  return (v.indexOf(sep)!==-1||v.indexOf('"')!==-1)?'"'+v.replace(/"/g,'""')+'"':v;
}
function jsonToXml(obj,d){
  var p='  '.repeat(d);
  if(Array.isArray(obj)){
    return obj.map(function(item){return p+'<item>\n'+jsonToXml(item,d+1)+p+'</item>\n';}).join('');
  }
  if(obj!==null&&typeof obj==='object'){
    return Object.keys(obj).map(function(k){
      var tag=k.replace(/[^a-zA-Z0-9_-]/g,'_');
      var val=obj[k];
      if(val!==null&&typeof val==='object'){return p+'<'+tag+'>\n'+jsonToXml(val,d+1)+p+'</'+tag+'>\n';}
      return p+'<'+tag+'>'+escH(String(val))+'</'+tag+'>\n';
    }).join('');
  }
  return p+escH(String(obj))+'\n';
}
function jsonToYaml(obj,d){
  var p='  '.repeat(d);
  if(Array.isArray(obj)){
    return obj.map(function(item){
      if(item!==null&&typeof item==='object')return p+'-\n'+jsonToYaml(item,d+1);
      return p+'- '+item;
    }).join('\n');
  }
  if(obj!==null&&typeof obj==='object'){
    return Object.keys(obj).map(function(k){
      var v=obj[k];
      if(v!==null&&typeof v==='object')return p+k+':\n'+jsonToYaml(v,d+1);
      return p+k+': '+v;
    }).join('\n');
  }
  return p+String(obj);
}
function encodeWAV(ab){
  var ch=ab.numberOfChannels,sr=ab.sampleRate;
  var data=[];for(var c=0;c<ch;c++)data.push(ab.getChannelData(c));
  var len=data[0].length,buf=new ArrayBuffer(44+len*ch*2),v=new DataView(buf);
  function ws(o,s){for(var i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));}
  ws(0,'RIFF');v.setUint32(4,36+len*ch*2,true);
  ws(8,'WAVE');ws(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);
  v.setUint16(22,ch,true);v.setUint32(24,sr,true);v.setUint32(28,sr*ch*2,true);
  v.setUint16(32,ch*2,true);v.setUint16(34,16,true);ws(36,'data');v.setUint32(40,len*ch*2,true);
  var off=44;
  for(var i=0;i<len;i++)for(var ci=0;ci<ch;ci++){
    var s=Math.max(-1,Math.min(1,data[ci][i]));
    v.setInt16(off,s<0?s*0x8000:s*0x7FFF,true);off+=2;
  }
  return buf;
}

// =====================================================================
// FORMAT DATA
// =====================================================================
var FMT={
  mp4:{label:'MP4',type:'video',mime:'video/mp4',ext:'mp4'},
  webm:{label:'WebM',type:'video',mime:'video/webm',ext:'webm'},
  ogv:{label:'OGV',type:'video',mime:'video/ogg',ext:'ogv'},
  mp3:{label:'MP3',type:'audio',mime:'audio/mpeg',ext:'mp3'},
  wav:{label:'WAV',type:'audio',mime:'audio/wav',ext:'wav'},
  ogg:{label:'OGG',type:'audio',mime:'audio/ogg',ext:'ogg'},
  aac:{label:'AAC',type:'audio',mime:'audio/aac',ext:'aac'},
  m4a:{label:'M4A',type:'audio',mime:'audio/mp4',ext:'m4a'},
  amr:{label:'AMR',type:'audio',mime:'audio/amr',ext:'amr'},
  flac:{label:'FLAC',type:'audio',mime:'audio/flac',ext:'flac'},
  png:{label:'PNG',type:'image',mime:'image/png',ext:'png'},
  jpg:{label:'JPEG',type:'image',mime:'image/jpeg',ext:'jpg'},
  webp:{label:'WebP',type:'image',mime:'image/webp',ext:'webp'},
  bmp:{label:'BMP',type:'image',mime:'image/bmp',ext:'bmp'},
  gif:{label:'GIF',type:'image',mime:'image/gif',ext:'gif'},
  txt:{label:'TXT',type:'text',mime:'text/plain',ext:'txt'},
  html:{label:'HTML',type:'text',mime:'text/html',ext:'html'},
  md:{label:'Markdown',type:'text',mime:'text/markdown',ext:'md'},
  json:{label:'JSON',type:'data',mime:'application/json',ext:'json'},
  csv:{label:'CSV',type:'data',mime:'text/csv',ext:'csv'},
  xml:{label:'XML',type:'data',mime:'text/xml',ext:'xml'},
  yaml:{label:'YAML',type:'data',mime:'text/yaml',ext:'yaml'},
  tsv:{label:'TSV',type:'data',mime:'text/tab-separated-values',ext:'tsv'},
};
var EXT_MAP={
  mp4:'mp4',mov:'mp4',avi:'mp4',mkv:'mp4',flv:'mp4',wmv:'mp4',m4v:'mp4','3gp':'mp4',
  webm:'webm',ogv:'ogv',
  mp3:'mp3',wav:'wav',ogg:'ogg',aac:'aac',m4a:'m4a',amr:'amr',flac:'flac',wma:'mp3',opus:'ogg',caf:'wav',
  png:'png',jpg:'jpg',jpeg:'jpg',webp:'webp',bmp:'bmp',gif:'gif',tiff:'png',avif:'webp',heic:'jpg',
  txt:'txt',text:'txt',rtf:'txt',html:'html',htm:'html',md:'md',markdown:'md',
  json:'json',csv:'csv',xml:'xml',yaml:'yaml',yml:'yaml',tsv:'tsv',
};
var MIME_MAP={
  'video/mp4':'mp4','video/webm':'webm','video/ogg':'ogv','video/quicktime':'mp4','video/x-msvideo':'mp4','video/x-matroska':'mp4',
  'audio/mpeg':'mp3','audio/mp3':'mp3','audio/wav':'wav','audio/wave':'wav','audio/ogg':'ogg','audio/aac':'aac','audio/mp4':'m4a','audio/amr':'amr','audio/flac':'flac','audio/x-flac':'flac','audio/x-wav':'wav',
  'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/bmp':'bmp','image/gif':'gif','image/tiff':'png',
  'text/plain':'txt','text/html':'html','text/markdown':'md',
  'application/json':'json','text/csv':'csv','text/xml':'xml','application/xml':'xml','text/yaml':'yaml','text/tab-separated-values':'tsv',
};
var OUT_MAP={
  video:['mp4','webm','wav','mp3','png','jpg'],
  audio:['wav','ogg','mp3','webm'],
  image:['png','jpg','webp','bmp','gif'],
  text:['txt','html','md','json','csv'],
  data:['json','csv','xml','yaml','tsv','txt'],
};
var STEPS={
  video:['Read','Decode','Process','Output'],
  audio:['Read','Decode','Encode','Export'],
  image:['Decode','Process','Encode','Save'],
  text:['Parse','Transform','Encode','Export'],
  data:['Parse','Transform','Serialize','Write'],
};

var currentFile=null,detectedKey=null,convertCount=0,lastBlobUrl=null,avAudioEl=null;

// =====================================================================
// FORMAT DETECT + LOCK
// =====================================================================
function detectFormat(file){
  var ext=file.name.split('.').pop().toLowerCase();
  if(EXT_MAP[ext])return EXT_MAP[ext];
  if(MIME_MAP[file.type])return MIME_MAP[file.type];
  if(file.type.indexOf('video')===0)return 'mp4';
  if(file.type.indexOf('audio')===0)return 'mp3';
  if(file.type.indexOf('image')===0)return 'png';
  if(file.type.indexOf('json')!==-1)return 'json';
  if(file.type.indexOf('text')!==-1)return 'txt';
  return 'txt';
}
function lockInput(key){
  detectedKey=key;
  var fmt=FMT[key];
  var sel=document.getElementById('inputFormat');
  sel.innerHTML='<option value="'+key+'">'+fmt.label+' ('+fmt.type+')</option>';
  sel.value=key;sel.classList.add('locked');sel.disabled=true;
  document.getElementById('detectBadge').classList.add('visible');
  document.getElementById('lockIcon').classList.add('visible');
  var swap=document.getElementById('swapBtn');
  swap.style.opacity='1';swap.style.pointerEvents='auto';
  populateOutput(fmt.type);
}
function populateOutput(type){
  var allowed=OUT_MAP[type]||[];
  var sel=document.getElementById('outputFormat');
  var prev=sel.value;
  var def=null;
  for(var i=0;i<allowed.length;i++){if(allowed[i]!==detectedKey){def=allowed[i];break;}}
  if(!def)def=allowed[0];
  var html='';
  for(var j=0;j<allowed.length;j++){
    var k=allowed[j];
    var isSel=(prev&&prev===k)||(k===def&&(!prev||allowed.indexOf(prev)===-1));
    html+='<option value="'+k+'"'+(isSel?' selected':'')+'>'+FMT[k].label+' ('+FMT[k].type+')</option>';
  }
  sel.innerHTML=html;
  updateNote();
}
function updateNote(){
  if(!detectedKey)return;
  var outKey=document.getElementById('outputFormat').value;
  if(!outKey||!FMT[outKey])return;
  var iT=FMT[detectedKey].type,oT=FMT[outKey].type;
  var txt=iT===oT
    ?detectedKey.toUpperCase()+' to '+outKey.toUpperCase()+' ('+iT+')'
    :'Cross-type: '+detectedKey.toUpperCase()+' ('+iT+') to '+outKey.toUpperCase()+' ('+oT+')';
  document.getElementById('convNoteText').textContent=txt;
}
function swapFormats(){
  if(!detectedKey)return;
  var outKey=document.getElementById('outputFormat').value;
  if(outKey&&FMT[outKey]){
    detectedKey=outKey;
    var sel=document.getElementById('inputFormat');
    sel.innerHTML='<option value="'+outKey+'">'+FMT[outKey].label+' ('+FMT[outKey].type+')</option>';
    sel.value=outKey;
    populateOutput(FMT[outKey].type);
  }
}

// =====================================================================
// FILE
// =====================================================================
function onDragOver(e){e.preventDefault();document.getElementById('dropZone').classList.add('drag-over');}
function onDragLeave(e){document.getElementById('dropZone').classList.remove('drag-over');}
function onDrop(e){e.preventDefault();document.getElementById('dropZone').classList.remove('drag-over');var f=e.dataTransfer.files[0];if(f)setFile(f);}
function handleFileSelect(e){var f=e.target.files[0];if(f)setFile(f);}
function setFile(f){
  currentFile=f;
  var key=detectFormat(f);
  document.getElementById('dropZone').style.display='none';
  document.getElementById('filePreview').classList.add('visible');
  document.getElementById('fileName').textContent=f.name;
  document.getElementById('fileMeta').textContent=fmtBytes(f.size);
  document.getElementById('fileTypeTag').textContent=FMT[key].label+' - Auto-Detected';
  lockInput(key);
  document.getElementById('convertBtn').disabled=false;
  document.getElementById('btnText').textContent='Convert '+FMT[key].label;
  hideResult();
  document.getElementById('progressArea').classList.remove('visible');
  showToast(FMT[key].label+' detected','success');
}
function removeFile(){
  // stop any playing audio
  if(avAudioEl){try{avAudioEl.pause();avAudioEl.src='';}catch(e){} avAudioEl=null;}
  currentFile=null;detectedKey=null;
  document.getElementById('dropZone').style.display='';
  document.getElementById('filePreview').classList.remove('visible');
  document.getElementById('fileInput').value='';
  document.getElementById('convertBtn').disabled=true;
  document.getElementById('btnText').textContent='Drop a File to Begin';
  document.getElementById('progressArea').classList.remove('visible');
  document.getElementById('detectBadge').classList.remove('visible');
  document.getElementById('lockIcon').classList.remove('visible');
  var sel=document.getElementById('inputFormat');
  sel.innerHTML='<option value="">- Drop a file -</option>';
  sel.classList.remove('locked');sel.disabled=true;
  document.getElementById('outputFormat').innerHTML='<option value="">- Waiting for file -</option>';
  document.getElementById('convNoteText').textContent='Drop a file - format will be auto-detected instantly';
  var swap=document.getElementById('swapBtn');swap.style.opacity='.4';swap.style.pointerEvents='none';
  hideResult();
}

// =====================================================================
// CONVERT
// =====================================================================
function startConvert(){
  if(!currentFile||!detectedKey){showToast('Drop a file first','error');return;}
  var outKey=document.getElementById('outputFormat').value;
  if(!outKey||!FMT[outKey]){showToast('Select output format','error');return;}
  var inFmt=FMT[detectedKey],outFmt=FMT[outKey];
  var tStart=performance.now();
  var btn=document.getElementById('convertBtn');
  btn.disabled=true;
  // swap icon to spinner
  var oldIcon=document.getElementById('btnIcon');
  var sp=document.createElement('div');sp.className='spinner';sp.id='btnIcon';
  oldIcon.parentNode.replaceChild(sp,oldIcon);
  document.getElementById('btnText').textContent='Converting...';
  hideResult();
  var steps=STEPS[inFmt.type]||STEPS.data;
  document.getElementById('progressArea').classList.add('visible');
  buildSteps(steps);
  var convP=doConvert(currentFile,detectedKey,outKey,inFmt,outFmt);
  var progP=fastProgress(steps);
  Promise.all([convP,progP]).then(function(results){
    var result=results[0];
    var elapsed=((performance.now()-tStart)/1000).toFixed(1)+'s';
    convertCount++;
    document.getElementById('statCount').textContent=convertCount;
    document.getElementById('statTime').textContent=elapsed;
    restoreBtn(outFmt);
    showResult(result,outFmt);
    showToast('Done in '+elapsed,'success');
  }).catch(function(err){
    showToast('Error: '+(err.message||'failed'),'error');
    restoreBtn(outFmt);
  });
}
function buildSteps(steps){
  var h='';for(var i=0;i<steps.length;i++)h+='<div class="step-item" id="step-'+i+'"><div class="step-dot"></div>'+steps[i]+'</div>';
  document.getElementById('progressSteps').innerHTML=h;
}
function fastProgress(steps){
  var fill=document.getElementById('progressFill');
  var lbl=document.getElementById('progressLabel');
  var pct=document.getElementById('progressPct');
  var n=steps.length,dur=Math.floor(1000/n);
  function runStep(i){
    if(i>=n){fill.style.width='100%';pct.textContent='100%';lbl.textContent='Complete';return Promise.resolve();}
    if(i>0){var p=document.getElementById('step-'+(i-1));if(p){p.classList.remove('active');p.classList.add('done');}}
    var c=document.getElementById('step-'+i);if(c)c.classList.add('active');
    lbl.textContent=steps[i];
    var s0=(i/n)*100,s1=((i+1)/n)*100,t0=performance.now();
    return new Promise(function(res){
      (function tick(now){
        var t=Math.min((now-t0)/dur,1),e=t<.5?2*t*t:-1+(4-2*t)*t;
        fill.style.width=(s0+(s1-s0)*e)+'%';pct.textContent=Math.round(s0+(s1-s0)*e)+'%';
        t<1?requestAnimationFrame(tick):res();
      })(t0);
    }).then(function(){return runStep(i+1);});
  }
  return runStep(0).then(function(){var last=document.getElementById('step-'+(n-1));if(last){last.classList.remove('active');last.classList.add('done');}});
}
function restoreBtn(outFmt){
  var old=document.getElementById('btnIcon');
  var tmp=document.createElement('div');
  tmp.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" id="btnIcon"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>';
  if(old&&old.parentNode)old.parentNode.replaceChild(tmp.firstChild,old);
  document.getElementById('convertBtn').disabled=false;
  document.getElementById('btnText').textContent='Convert Again';
  // update download label
  var dl=document.getElementById('downloadBtn');
  if(outFmt)dl.textContent='Download '+outFmt.label;
}

// =====================================================================
// SHOW RESULT
// =====================================================================
function showResult(result, outFmt) {
  if(lastBlobUrl){ URL.revokeObjectURL(lastBlobUrl); lastBlobUrl=null; }
  var url = URL.createObjectURL(result.blob);
  lastBlobUrl = url;
  var dl = document.getElementById('downloadBtn');
  dl.href = url; dl.download = result.name;
  document.getElementById('resultMeta').textContent = result.name + ' - ' + fmtBytes(result.blob.size);
  var wrap = document.getElementById('previewWrap');
  var cont = document.getElementById('previewContainer');
  var label = document.getElementById('previewLabel');
  cont.innerHTML = '';
  var t = outFmt.type;
  if(t==='audio'){
    label.textContent='Audio Preview - tap play';
    var a=document.createElement('audio');
    a.controls=true; a.src=url; a.style.width='100%';
    cont.appendChild(a); wrap.style.display='block';
  } else if(t==='video'){
    if(result.isAudioVideo){
      label.textContent='Audio Player - black background';
      var player=document.createElement('div');player.className='av-player';
      var viz=document.createElement('div');viz.className='av-visual';
      var lbl2=document.createElement('div');lbl2.className='av-label';lbl2.textContent='FoX';
      var fn2=document.createElement('div');fn2.className='av-fname';fn2.textContent=result.originalName||result.name;
      viz.appendChild(lbl2);viz.appendChild(fn2);
      var heights=[30,55,80,110,90,130,100,70,120,85,60,140,95,75,115,105,65,125,88,72,135,98,68,118,92,78,110,82];
      var durs=[1.1,0.85,1.3,0.95,1.2,0.8,1.0,1.15,0.9,1.25,1.05,0.75,1.35,1.0,0.88,1.18,0.92,1.28,1.08,0.82,1.22,0.98,1.12,0.86,1.3,1.04,0.78,1.16];
      var dels=[0,0.15,0.3,0.45,0.6,0.75,0.9,0.6,0.45,0.3,0.15,0,0.2,0.4,0.6,0.5,0.3,0.1,0.35,0.55,0.7,0.25,0.5,0.65,0.1,0.4,0.2,0.45];
      for(var b=0;b<28;b++){
        var bar=document.createElement('div');bar.className='av-bar';
        bar.style.height=heights[b]+'px';
        bar.style.animation='barAnim '+durs[b]+'s ease-in-out '+dels[b]+'s infinite';
        viz.appendChild(bar);
      }
      player.appendChild(viz);
      var ac=document.createElement('div');ac.className='av-audio';
      var ael=document.createElement('audio');ael.controls=true;ael.src=url;ael.style.width='100%';
      avAudioEl=ael; ac.appendChild(ael); player.appendChild(ac);
      cont.appendChild(player); wrap.style.display='block';
    } else {
      label.textContent='Video Preview - tap play';
      var v=document.createElement('video');
      v.controls=true;v.src=url;v.playsInline=true;v.style.width='100%';v.style.maxHeight='240px';
      cont.appendChild(v); wrap.style.display='block';
    }
  } else if(t==='image'){
    label.textContent='Image Preview';
    var img=document.createElement('img');img.src=url;img.className='img-preview';
    cont.appendChild(img); wrap.style.display='block';
  } else if(t==='data'||t==='text'){
    label.textContent='Content Preview';
    result.blob.text().then(function(txt){
      var pre=document.createElement('pre');pre.className='text-preview';
      pre.textContent=txt.substring(0,2500)+(txt.length>2500?'\n...(truncated)':'');
      cont.appendChild(pre);
    });
    wrap.style.display='block';
  } else { wrap.style.display='none'; }
  document.getElementById('resultPanel').classList.add('visible');
}
function hideResult(){
  document.getElementById('resultPanel').classList.remove('visible');
  document.getElementById('previewWrap').style.display='none';
  document.getElementById('previewContainer').innerHTML='';
}

// =====================================================================
// TAB SWITCHING
// =====================================================================
function switchTool(id, btn) {
  document.querySelectorAll('.tool-page').forEach(function(p){ p.classList.remove('active'); });
  document.querySelectorAll('.tool-tab').forEach(function(t){ t.classList.remove('active'); });
  var page = document.getElementById('page-'+id);
  if(page) page.classList.add('active');
  if(btn) btn.classList.add('active');
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

// =====================================================================
// TOAST
// =====================================================================
function showToast(msg, type) {
  type = type || 'info';
  var t = document.getElementById('toast');
  document.getElementById('toastMsg').textContent = msg;
  t.className = 'toast ' + type + ' show';
  clearTimeout(t._timer);
  t._timer = setTimeout(function(){ t.classList.remove('show'); }, 3000);
}