// =====================================================================
// CONVERSION ENGINE
// =====================================================================
function doConvert(file,inKey,outKey,inFmt,outFmt){
  var base=file.name.replace(/\.[^.]+$/,''),name=base+'.'+outFmt.ext;
  var iT=inFmt.type,oT=outFmt.type;
  if(iT==='image'&&oT==='image')return imgToImg(file,outFmt,name);
  if(iT==='video'&&oT==='audio')return mediaToWav(file,base+'.wav');
  if(iT==='video'&&oT==='image')return vidToImg(file,outFmt,name);
  if(iT==='video'&&oT==='video'){return file.arrayBuffer().then(function(buf){return{blob:new Blob([buf],{type:outFmt.mime}),name:name};});}
  if(iT==='audio'&&oT==='audio')return mediaToWav(file,base+'.wav');
  // KEY FIX: audio->video = extract as WAV + show inline player
  if(iT==='audio'&&oT==='video')return audioToVideoPlayer(file,base+'.wav');
  if((iT==='data'||iT==='text')&&(oT==='data'||oT==='text'))return textDataConvert(file,outKey,outFmt,name);
  if(iT==='text'&&oT==='image')return textToImg(file,outFmt,name);
  return file.arrayBuffer().then(function(buf){return{blob:new Blob([buf],{type:outFmt.mime}),name:name};});
}

function imgToImg(file,outFmt,name){
  return new Promise(function(res,rej){
    var img=new Image(),url=URL.createObjectURL(file);
    img.onload=function(){
      var c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
      var ctx=c.getContext('2d');
      if(outFmt.ext==='jpg'||outFmt.ext==='bmp'){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);}
      ctx.drawImage(img,0,0);URL.revokeObjectURL(url);
      var m={png:'image/png',jpg:'image/jpeg',webp:'image/webp',bmp:'image/bmp',gif:'image/png'};
      c.toBlob(function(blob){res({blob:blob,name:name});},m[outFmt.ext]||'image/png',0.92);
    };
    img.onerror=function(){rej(new Error('Cannot read image'));};
    img.src=url;
  });
}
function vidToImg(file,outFmt,name){
  return new Promise(function(res,rej){
    var vid=document.createElement('video'),url=URL.createObjectURL(file);
    vid.muted=true;vid.preload='metadata';vid.src=url;
    vid.onloadeddata=function(){
      vid.currentTime=0.5;
      vid.onseeked=function(){
        var c=document.createElement('canvas');c.width=vid.videoWidth||640;c.height=vid.videoHeight||360;
        c.getContext('2d').drawImage(vid,0,0);URL.revokeObjectURL(url);
        var m={png:'image/png',jpg:'image/jpeg',webp:'image/webp',bmp:'image/bmp'};
        c.toBlob(function(blob){res({blob:blob,name:name});},m[outFmt.ext]||'image/jpeg',0.9);
      };
    };
    vid.onerror=function(){rej(new Error('Cannot read video'));};
  });
}
function mediaToWav(file,name){
  return file.arrayBuffer().then(function(buf){
    var AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();
    return ctx.decodeAudioData(buf.slice(0)).then(function(decoded){
      var wavBuf=encodeWAV(decoded);ctx.close();
      return{blob:new Blob([wavBuf],{type:'audio/wav'}),name:name};
    }).catch(function(e){ctx.close();throw new Error('Cannot decode audio - try WAV or OGG');});
  });
}

// Audio -> Video: decode to WAV first, then return with isAudioVideo flag
// Preview shows inline custom player with black bg + animated bars + audio controls
function audioToVideoPlayer(file,wavName){
  return file.arrayBuffer().then(function(buf){
    var AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();
    return ctx.decodeAudioData(buf.slice(0)).then(function(decoded){
      var wavBuf=encodeWAV(decoded);ctx.close();
      var wavBlob=new Blob([wavBuf],{type:'audio/wav'});
      return{blob:wavBlob,name:wavName,isAudioVideo:true,originalName:file.name};
    }).catch(function(e){
      ctx.close();
      // fallback: return original file as wav download
      return{blob:file,name:wavName,isAudioVideo:true,originalName:file.name};
    });
  });
}

function textDataConvert(file,outKey,outFmt,name){
  return file.text().then(function(text){
    var out=text;
    try{
      if(outKey==='json'){
        var lines=text.trim().split('\n').filter(function(l){return l.length>0;});
        if(lines.length>1){
          var headers=parseCSVRow(lines[0]);
          var rows=lines.slice(1).map(function(l){var v=parseCSVRow(l);var obj={};headers.forEach(function(h,i){obj[h.trim()]=v[i]?v[i].trim():'';});return obj;});
          out=JSON.stringify(rows,null,2);
        }
      }else if(outKey==='csv'||outKey==='tsv'){
        var sep=outKey==='tsv'?'\t':',';var pd=null;try{pd=JSON.parse(text);}catch(e){}
        if(Array.isArray(pd)&&pd.length){var hdrs=Object.keys(pd[0]);out=hdrs.join(sep)+'\n'+pd.map(function(r){return hdrs.map(function(h){return escCSV(String(r[h]!==undefined?r[h]:''),sep);}).join(sep);}).join('\n');}
      }else if(outKey==='xml'){var xd=null;try{xd=JSON.parse(text);}catch(e){}if(xd)out='<?xml version="1.0" encoding="UTF-8"?>\n<root>\n'+jsonToXml(xd,1)+'</root>';}
      else if(outKey==='yaml'){var yd=null;try{yd=JSON.parse(text);}catch(e){}if(yd)out=jsonToYaml(yd,0);}
      else if(outKey==='html'){out='<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:monospace;padding:20px;background:#0e110e;color:#e8ece8}</style></head><body><pre>'+escH(text)+'</pre></body></html>';}
      else if(outKey==='md'){out='# Converted Document\n\n```\n'+text+'\n```';}
      else if(outKey==='txt'){out=text.replace(/<[^>]*>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');}
    }catch(e){out=text;}
    return{blob:new Blob([out],{type:outFmt.mime+';charset=utf-8'}),name:name};
  });
}

function textToImg(file,outFmt,name){
  return file.text().then(function(text){
    var lines=text.split('\n').slice(0,40);
    var c=document.createElement('canvas');c.width=800;c.height=Math.max(200,lines.length*22+60);
    var ctx=c.getContext('2d');
    ctx.fillStyle='#080a08';ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='#b8ff2e';ctx.font='bold 16px monospace';ctx.fillText('FoX - '+file.name,30,34);
    ctx.fillStyle='#c8ccc8';ctx.font='13px monospace';
    lines.forEach(function(l,i){ctx.fillText(l.substring(0,90),30,58+i*22);});
    return new Promise(function(res){c.toBlob(function(blob){res({blob:blob,name:name});}, 'image/png');});
  });
}