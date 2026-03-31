// =====================================================================
// IMAGE COMPRESSOR
// =====================================================================
var icFiles = [];
function icDragOver(e){ e.preventDefault(); document.getElementById('icDrop').classList.add('drag-over'); }
function icDragLeave(e){ document.getElementById('icDrop').classList.remove('drag-over'); }
function icDrop2(e){
  e.preventDefault(); document.getElementById('icDrop').classList.remove('drag-over');
  var files=Array.from(e.dataTransfer.files).filter(function(f){return f.type.indexOf('image/')===0;});
  if(files.length)icAddFiles(files); else showToast('Drop image files only','error');
}
function icFilesSelected(e){ icAddFiles(Array.from(e.target.files)); e.target.value=''; }
function icAddFiles(files){ files.forEach(function(f){icFiles.push({file:f,origSize:f.size,blob:null,url:null,name:f.name});});icRenderGrid();icShowControls(); }
function icRenderGrid(){
  var grid=document.getElementById('icGrid'); if(!grid)return;
  grid.style.display=icFiles.length?'grid':'none'; grid.innerHTML='';
  icFiles.forEach(function(item,idx){
    var card=document.createElement('div');card.className='ic-img-card';
    var pu=item.url||URL.createObjectURL(item.file);
    card.innerHTML='<img class="ic-img-preview" src="'+pu+'" alt="">'+
      '<button class="ic-img-remove" onclick="icRemove('+idx+')">&#x2715;</button>'+
      '<div class="ic-img-info"><div class="ic-img-name">'+escH(item.name)+'</div>'+
      '<div class="ic-img-meta">'+fmtBytes(item.origSize)+'</div>'+
      '<div class="ic-img-status" id="icStatus-'+idx+'">'+(item.blob?'<span style="color:var(--lime)">Done - '+fmtBytes(item.blob.size)+'</span>':'Ready')+'</div></div>';
    grid.appendChild(card);
  });
  icUpdateStats();
}
function icShowControls(){
  var show=icFiles.length>0;
  ['icControls','icActionBar','icStats'].forEach(function(id){var el=document.getElementById(id);if(el)el.style.display=show?'flex':'none';});
  icUpdateStats();
}
function icRemove(idx){icFiles.splice(idx,1);icRenderGrid();icShowControls();}
function icClearAll(){
  icFiles=[];
  ['icGrid','icControls','icActionBar','icStats'].forEach(function(id){var el=document.getElementById(id);if(el)el.style.display='none';});
  var dlBtn=document.getElementById('icDownloadAllBtn');if(dlBtn)dlBtn.remove();
}
function icResizeModeChange(){
  var mode=document.getElementById('icResizeMode').value;
  var inputs=document.getElementById('icResizeInputs');
  var hCol=document.getElementById('icResizeHeightCol');
  var lbl=document.getElementById('icResizeLabel1');
  if(!inputs)return;
  if(mode==='none'){inputs.style.display='none';}
  else{inputs.style.display='grid';
    if(mode==='percent'){if(lbl)lbl.textContent='Scale (%)';if(hCol)hCol.style.display='none';}
    else if(mode==='maxwidth'){if(lbl)lbl.textContent='Max Width (px)';if(hCol)hCol.style.display='none';}
    else{if(lbl)lbl.textContent='Width (px)';if(hCol)hCol.style.display='flex';}
  }
}
function icWmToggle(){ var el=document.getElementById('icWmInputs');if(el)el.style.display=document.getElementById('icWatermarkCheck').checked?'block':'none'; }
function icUpdateStats(){
  var total=icFiles.length;
  var origTotal=icFiles.reduce(function(s,i){return s+i.origSize;},0);
  var newTotal=icFiles.reduce(function(s,i){return s+(i.blob?i.blob.size:0);},0);
  var processed=icFiles.filter(function(i){return i.blob;}).length;
  var sf=document.getElementById('icStatFiles');if(sf)sf.textContent=total;
  var so=document.getElementById('icStatOrigSize');if(so)so.textContent=origTotal>0?fmtBytes(origTotal):'--';
  var sn=document.getElementById('icStatNewSize');var ss=document.getElementById('icStatSaved');
  if(processed>0&&sn&&ss){
    var saved=origTotal-newTotal,pct=Math.round((saved/origTotal)*100);
    sn.textContent=fmtBytes(newTotal);
    ss.textContent=(saved>0?'-':'')+fmtBytes(Math.abs(saved))+' ('+pct+'%)';
  } else { if(sn)sn.textContent='--'; if(ss)ss.textContent='--'; }
}
async function icCompress(){
  if(!icFiles.length){showToast('Add images first','error');return;}
  var btn=document.getElementById('icCompressBtn');if(btn)btn.disabled=true;
  var btxt=document.getElementById('icBtnText');if(btxt)btxt.textContent='Processing...';
  var quality=parseInt(document.getElementById('icQuality').value)/100;
  var format=document.getElementById('icFormat').value;
  var mode=document.getElementById('icResizeMode').value;
  var resizeW=parseInt(document.getElementById('icResizeW').value)||0;
  var resizeH=parseInt(document.getElementById('icResizeH').value)||0;
  var wmOn=document.getElementById('icWatermarkCheck').checked;
  var wmText=(document.getElementById('icWmText').value)||'FoX';
  var wmOpacity=parseInt(document.getElementById('icWmOpacity').value)/100;
  var wmPos=document.getElementById('icWmPos').value;
  var wmSize=parseInt(document.getElementById('icWmSize').value);
  var extMap={jpeg:'jpg',png:'png',webp:'webp'};
  var mimeMap={jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
  for(var i=0;i<icFiles.length;i++){
    var item=icFiles[i];
    var statusEl=document.getElementById('icStatus-'+i);
    if(statusEl)statusEl.textContent='Processing...';
    try{
      var blob=await icProcessImage(item.file,quality,format,mode,resizeW,resizeH,wmOn,wmText,wmOpacity,wmPos,wmSize,mimeMap[format]);
      var newName=item.file.name.replace(/\.[^.]+$/,'')+'.'+extMap[format];
      item.blob=blob;item.url=URL.createObjectURL(blob);item.name=newName;
      if(statusEl)statusEl.innerHTML='<span style="color:var(--lime)">Done - '+fmtBytes(blob.size)+'</span>';
    }catch(e){if(statusEl)statusEl.innerHTML='<span style="color:#ff5050">Error</span>';}
  }
  icUpdateStats();
  if(btn)btn.disabled=false;if(btxt)btxt.textContent='Compress All';
  var done=icFiles.filter(function(i){return i.blob;});
  if(done.length===1){icDownloadSingle(done[0]);showToast('Done - downloading','success');}
  else if(done.length>1){showToast('Done - '+done.length+' compressed','success');icShowDownloadAll();}
  icRenderGrid();
}
function icProcessImage(file,quality,format,mode,resizeW,resizeH,wmOn,wmText,wmOpacity,wmPos,wmSize,mime){
  return new Promise(function(res,rej){
    var img=new Image(),url=URL.createObjectURL(file);
    img.onload=function(){
      URL.revokeObjectURL(url);
      var w=img.naturalWidth,h=img.naturalHeight;
      if(mode==='pixels'&&resizeW>0&&resizeH>0){w=resizeW;h=resizeH;}
      else if(mode==='pixels'&&resizeW>0){h=Math.round(img.naturalHeight*(resizeW/img.naturalWidth));w=resizeW;}
      else if(mode==='percent'&&resizeW>0){w=Math.round(img.naturalWidth*resizeW/100);h=Math.round(img.naturalHeight*resizeW/100);}
      else if(mode==='maxwidth'&&resizeW>0&&img.naturalWidth>resizeW){h=Math.round(img.naturalHeight*(resizeW/img.naturalWidth));w=resizeW;}
      var c=document.createElement('canvas');c.width=w;c.height=h;
      var ctx=c.getContext('2d');
      if(format==='jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);}
      ctx.drawImage(img,0,0,w,h);
      if(wmOn&&wmText){
        var fs=Math.max(10,Math.min(Math.round(wmSize*(w/800)),Math.round(w*0.1)));
        ctx.save();ctx.font='bold '+fs+'px monospace';ctx.globalAlpha=wmOpacity;ctx.fillStyle='#ffffff';
        var tw=ctx.measureText(wmText).width,pad=Math.round(fs*0.7),x,y;
        if(wmPos==='br'){x=w-tw-pad;y=h-pad;}else if(wmPos==='bl'){x=pad;y=h-pad;}
        else if(wmPos==='tr'){x=w-tw-pad;y=fs+pad;}else if(wmPos==='tl'){x=pad;y=fs+pad;}
        else{x=(w-tw)/2;y=(h+fs)/2;}
        ctx.shadowColor='rgba(0,0,0,0.6)';ctx.shadowBlur=4;ctx.fillText(wmText,x,y);ctx.restore();
      }
      c.toBlob(function(blob){if(blob)res(blob);else rej(new Error('toBlob failed'));},mime,quality);
    };
    img.onerror=function(){URL.revokeObjectURL(url);rej(new Error('Cannot load image'));};
    img.src=url;
  });
}
function icDownloadSingle(item){var a=document.createElement('a');a.href=item.url;a.download=item.name;document.body.appendChild(a);a.click();document.body.removeChild(a);}
function icShowDownloadAll(){
  if(document.getElementById('icDownloadAllBtn'))return;
  var bar=document.getElementById('icActionBar');if(!bar)return;
  var dlBtn=document.createElement('button');dlBtn.className='ic-btn-primary';dlBtn.id='icDownloadAllBtn';dlBtn.style.flex='2';
  dlBtn.innerHTML='Download All';
  dlBtn.onclick=function(){var done=icFiles.filter(function(i){return i.blob;});done.forEach(function(item,idx){setTimeout(function(){icDownloadSingle(item);},idx*300);});showToast('Downloading '+done.length+' files','success');};
  bar.insertBefore(dlBtn,bar.firstChild);
}