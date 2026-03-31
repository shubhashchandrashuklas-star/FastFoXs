// =====================================================================
// PDF TOOLS
// =====================================================================
var pdfFiles = { merge:[], split:[], compress:[], img2pdf:[] };

function pdfSwitchTool(id, btn) {
  document.querySelectorAll('.pdf-tool-btn').forEach(function(b){ b.classList.remove('active'); });
  document.querySelectorAll('.pdf-section').forEach(function(s){ s.classList.remove('active'); });
  if(btn) btn.classList.add('active');
  var sec = document.getElementById('pdf-section-'+id);
  if(sec) sec.classList.add('active');
  var titles = {merge:'Merge PDFs', split:'Split PDF', compress:'Compress PDF', img2pdf:'Images to PDF'};
  var el = document.getElementById('pdfPanelTitle');
  if(el) el.textContent = titles[id]||id;
}
function pdfDragOver(e,id){ e.preventDefault(); var el=document.getElementById(id); if(el)el.classList.add('drag-over'); }
function pdfDragLeave(e,id){ var el=document.getElementById(id); if(el)el.classList.remove('drag-over'); }
function pdfDropFiles(e, tool){
  e.preventDefault();
  var capT=tool.charAt(0).toUpperCase()+tool.slice(1);
  var dropId='pdf'+capT+'Drop'; var el=document.getElementById(dropId); if(el)el.classList.remove('drag-over');
  pdfProcessFiles(Array.from(e.dataTransfer.files), tool);
}
function pdfAddFiles(e, tool){ pdfProcessFiles(Array.from(e.target.files), tool); e.target.value=''; }
function pdfProcessFiles(files, tool){
  var filtered;
  if(tool==='img2pdf'){
    filtered=files.filter(function(f){ return f.type.indexOf('image/')===0; });
    if(!filtered.length){ showToast('Select image files','error'); return; }
    pdfFiles[tool]=pdfFiles[tool].concat(filtered);
  } else {
    filtered=files.filter(function(f){ return f.type==='application/pdf'||f.name.endsWith('.pdf'); });
    if(!filtered.length){ showToast('Select PDF files','error'); return; }
    pdfFiles[tool]=tool==='merge'?pdfFiles[tool].concat(filtered):[filtered[0]];
  }
  pdfRenderList(tool);
}
function pdfRenderList(tool){
  var capT=tool.charAt(0).toUpperCase()+tool.slice(1);
  var listEl=document.getElementById('pdf'+capT+'List');
  if(!listEl) return;
  listEl.innerHTML='';
  pdfFiles[tool].forEach(function(f,idx){
    var item=document.createElement('div'); item.className='pdf-file-item';
    var iconSvg=tool==='img2pdf'
      ?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>'
      :'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>';
    item.innerHTML='<div class="pdf-file-icon">'+iconSvg+'</div>'+
      '<div class="pdf-file-info"><div class="pdf-file-name">'+escH(f.name)+'</div><div class="pdf-file-meta">'+fmtBytes(f.size)+'</div></div>'+
      (tool==='merge'?'<span class="pdf-file-order">'+(idx+1)+'</span>':'')+
      '<button class="pdf-file-remove" onclick="pdfRemoveFile(\''+tool+'\','+idx+')">'+
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>';
    listEl.appendChild(item);
  });
  var btn=document.getElementById('pdf'+capT+'Btn'); if(btn) btn.disabled=false;
  if(tool==='split'){ var sc=document.getElementById('pdfSplitControls'); if(sc)sc.style.display='grid'; var sh=document.getElementById('pdfSplitHint'); if(sh)sh.style.display='block'; }
  if(tool==='compress'){ var cc=document.getElementById('pdfCompressControls'); if(cc)cc.style.display='block'; }
  if(tool==='img2pdf'){ var ic=document.getElementById('pdfImg2pdfControls'); if(ic)ic.style.display='grid'; }
}
function pdfClearFiles(tool){
  pdfFiles[tool]=[];
  var capT=tool.charAt(0).toUpperCase()+tool.slice(1);
  var listEl=document.getElementById('pdf'+capT+'List'); if(listEl)listEl.innerHTML='';
  var btn=document.getElementById('pdf'+capT+'Btn'); if(btn)btn.disabled=true;
  var res=document.getElementById('pdf'+capT+'Result'); if(res)res.classList.remove('visible');
  if(tool==='split'){var s=document.getElementById('pdfSplitControls');if(s)s.style.display='none'; var h=document.getElementById('pdfSplitHint');if(h)h.style.display='none';}
  if(tool==='compress'){var c=document.getElementById('pdfCompressControls');if(c)c.style.display='none';}
  if(tool==='img2pdf'){var i=document.getElementById('pdfImg2pdfControls');if(i)i.style.display='none';}
}
function pdfRemoveFile(tool,idx){ pdfFiles[tool].splice(idx,1); pdfRenderList(tool); if(!pdfFiles[tool].length)pdfClearFiles(tool); }
function pdfSplitModeChange(){
  var mode=document.getElementById('pdfSplitMode').value;
  var col=document.getElementById('pdfSplitRangeCol');
  var inp=document.getElementById('pdfSplitRange');
  if(!col||!inp) return;
  if(mode==='all'){col.style.display='none';}
  else{col.style.display='flex'; inp.placeholder=mode==='range'?'e.g. 1,3,5-8':'e.g. 3';}
}
function pdfSetBtnLoading(tool,loading){
  var capT=tool.charAt(0).toUpperCase()+tool.slice(1);
  var btn=document.getElementById('pdf'+capT+'Btn');
  var span=document.getElementById('pdf'+capT+'BtnText');
  if(loading){if(btn)btn.disabled=true; if(span)span.textContent='Processing...';}
  else{if(btn)btn.disabled=false;}
}
function pdfShowResult(tool,blob,label,meta){
  var url=URL.createObjectURL(blob);
  var capT=tool.charAt(0).toUpperCase()+tool.slice(1);
  var res=document.getElementById('pdf'+capT+'Result');
  var nameEl=document.getElementById('pdf'+capT+'ResultName');
  var metaEl=document.getElementById('pdf'+capT+'ResultMeta');
  var dlEl=document.getElementById('pdf'+capT+'ResultDl');
  if(nameEl)nameEl.textContent=label;
  if(metaEl)metaEl.textContent=meta;
  if(dlEl){dlEl.href=url; dlEl.download=label;}
  if(res)res.classList.add('visible');
}
async function pdfMerge(){
  if(pdfFiles.merge.length<2){showToast('Add at least 2 PDFs','error');return;}
  pdfSetBtnLoading('merge',true);
  try{
    var PDFLib=window.PDFLib;
    var merged=await PDFLib.PDFDocument.create();
    for(var i=0;i<pdfFiles.merge.length;i++){
      var buf=await pdfFiles.merge[i].arrayBuffer();
      var pdf=await PDFLib.PDFDocument.load(buf,{ignoreEncryption:true});
      var pages=await merged.copyPages(pdf,pdf.getPageIndices());
      pages.forEach(function(p){merged.addPage(p);});
    }
    var bytes=await merged.save();
    var blob=new Blob([bytes],{type:'application/pdf'});
    pdfShowResult('merge',blob,'merged_'+pdfFiles.merge.length+'files.pdf',fmtBytes(blob.size)+' - '+merged.getPageCount()+' pages total');
    showToast('Merged!','success');
  }catch(e){showToast('Error: '+e.message,'error');}
  pdfSetBtnLoading('merge',false);
  var s=document.getElementById('pdfMergeBtnText'); if(s)s.textContent='Merge PDFs';
}
async function pdfSplit(){
  if(!pdfFiles.split.length){showToast('Add a PDF first','error');return;}
  pdfSetBtnLoading('split',true);
  try{
    var PDFLib=window.PDFLib;
    var buf=await pdfFiles.split[0].arrayBuffer();
    var src=await PDFLib.PDFDocument.load(buf,{ignoreEncryption:true});
    var total=src.getPageCount();
    var mode=document.getElementById('pdfSplitMode').value;
    var rangeStr=(document.getElementById('pdfSplitRange').value||'').trim();
    var pageNums=[];
    if(mode==='all'){
      for(var p=0;p<total;p++){
        var np=await PDFLib.PDFDocument.create();
        var cp=await np.copyPages(src,[p]); np.addPage(cp[0]);
        var nb=new Blob([await np.save()],{type:'application/pdf'});
        var a=document.createElement('a');a.href=URL.createObjectURL(nb);a.download='page_'+(p+1)+'.pdf';
        document.body.appendChild(a); setTimeout(function(el){el.click();document.body.removeChild(el);},p*400,a);
      }
      showToast('Downloading '+total+' pages','success');
      pdfSetBtnLoading('split',false);
      var st=document.getElementById('pdfSplitBtnText');if(st)st.textContent='Extract Pages';
      return;
    } else if(mode==='first'){
      var n1=parseInt(rangeStr)||1; for(var q=0;q<Math.min(n1,total);q++) pageNums.push(q);
    } else if(mode==='last'){
      var n2=parseInt(rangeStr)||1; for(var r=Math.max(0,total-n2);r<total;r++) pageNums.push(r);
    } else {
      rangeStr.split(',').forEach(function(part){
        part=part.trim();
        if(part.indexOf('-')!==-1){var rng=part.split('-');var from=parseInt(rng[0])-1,to=parseInt(rng[1])-1;for(var x=from;x<=to&&x<total;x++)if(x>=0)pageNums.push(x);}
        else{var pg=parseInt(part)-1;if(pg>=0&&pg<total)pageNums.push(pg);}
      });
    }
    if(!pageNums.length){showToast('No valid pages','error');pdfSetBtnLoading('split',false);return;}
    pageNums=pageNums.filter(function(v,i,a){return a.indexOf(v)===i;}).sort(function(a,b){return a-b;});
    var newPdf=await PDFLib.PDFDocument.create();
    var copied=await newPdf.copyPages(src,pageNums);
    copied.forEach(function(pg){newPdf.addPage(pg);});
    var bytes2=await newPdf.save();
    var blob2=new Blob([bytes2],{type:'application/pdf'});
    var outName=pdfFiles.split[0].name.replace('.pdf','')+'_pages.pdf';
    pdfShowResult('split',blob2,outName,fmtBytes(blob2.size)+' - '+newPdf.getPageCount()+' pages from '+total);
    showToast('Pages extracted!','success');
  }catch(e){showToast('Error: '+e.message,'error');}
  pdfSetBtnLoading('split',false);
  var sp=document.getElementById('pdfSplitBtnText');if(sp)sp.textContent='Extract Pages';
}
async function pdfCompress(){
  if(!pdfFiles.compress.length){showToast('Add a PDF first','error');return;}
  pdfSetBtnLoading('compress',true);
  try{
    var PDFLib=window.PDFLib;
    var buf=await pdfFiles.compress[0].arrayBuffer();
    var pdf=await PDFLib.PDFDocument.load(buf,{ignoreEncryption:true});
    var bytes=await pdf.save({useObjectStreams:true,addDefaultPage:false,objectsPerTick:100});
    var blob=new Blob([bytes],{type:'application/pdf'});
    var origSize=pdfFiles.compress[0].size;
    var saved=Math.max(0,origSize-blob.size);
    var pct=origSize>0?Math.round((saved/origSize)*100):0;
    var name=pdfFiles.compress[0].name.replace('.pdf','')+'_compressed.pdf';
    pdfShowResult('compress',blob,name,fmtBytes(origSize)+' -> '+fmtBytes(blob.size)+(saved>0?' (saved '+pct+'%)':' (already optimized)'));
    showToast('PDF compressed!','success');
  }catch(e){showToast('Error: '+e.message,'error');}
  pdfSetBtnLoading('compress',false);
  var cs=document.getElementById('pdfCompressBtnText');if(cs)cs.textContent='Compress PDF';
}
async function pdfImgToPdf(){
  if(!pdfFiles.img2pdf.length){showToast('Add images first','error');return;}
  pdfSetBtnLoading('img2pdf',true);
  try{
    var PDFLib=window.PDFLib;
    var newPdf=await PDFLib.PDFDocument.create();
    var sizeKey=document.getElementById('pdfImg2pdfSize').value;
    var orient=document.getElementById('pdfImg2pdfOrient').value;
    var pageSizes={A4:[595.28,841.89],A3:[841.89,1190.55],Letter:[612,792],fit:null};
    for(var i=0;i<pdfFiles.img2pdf.length;i++){
      var f=pdfFiles.img2pdf[i];
      var buf=await f.arrayBuffer();
      var mime=f.type;
      if(mime==='image/webp'||mime==='image/bmp'||mime==='image/gif'){
        buf=await imgToPngBuffer(f); mime='image/png';
      }
      var img=mime==='image/jpeg'||mime==='image/jpg'?await newPdf.embedJpg(buf):await newPdf.embedPng(buf);
      var iw=img.width,ih=img.height,pw,ph;
      if(sizeKey==='fit'){pw=iw;ph=ih;}
      else{var dims=pageSizes[sizeKey];pw=orient==='landscape'?dims[1]:dims[0];ph=orient==='landscape'?dims[0]:dims[1];}
      var page=newPdf.addPage([pw,ph]);
      var pad=sizeKey==='fit'?0:20,maxW=pw-pad*2,maxH=ph-pad*2;
      var scale=Math.min(maxW/iw,maxH/ih,1);
      page.drawImage(img,{x:(pw-iw*scale)/2,y:(ph-ih*scale)/2,width:iw*scale,height:ih*scale});
    }
    var outBytes=await newPdf.save();
    var blob=new Blob([outBytes],{type:'application/pdf'});
    pdfShowResult('img2pdf',blob,'images_'+pdfFiles.img2pdf.length+'pages.pdf',fmtBytes(blob.size)+' - '+newPdf.getPageCount()+' pages');
    showToast('PDF created!','success');
  }catch(e){showToast('Error: '+e.message,'error');}
  pdfSetBtnLoading('img2pdf',false);
  var is=document.getElementById('pdfImg2pdfBtnText');if(is)is.textContent='Convert to PDF';
}
function imgToPngBuffer(file){
  return new Promise(function(res,rej){
    var img=new Image(),url=URL.createObjectURL(file);
    img.onload=function(){
      var c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
      c.getContext('2d').drawImage(img,0,0);URL.revokeObjectURL(url);
      c.toBlob(function(blob){blob.arrayBuffer().then(res).catch(rej);},'image/png');
    };
    img.onerror=function(){URL.revokeObjectURL(url);rej(new Error('Cannot load image'));};
    img.src=url;
  });
}