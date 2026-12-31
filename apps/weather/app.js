(function(){
    'use strict';
    var initial="@CITIES@", defaults=['5128581','2643743','1819729','993800','3448439'],
        key=Directory.key, ids=defaults.slice(),draft,selected,replace=-1,
        names={},editing=false,generation=0,index,last={},recent=[],stopped=false,
        damaged=false,requests=[];
    function el(id){return document.getElementById(id);}
    function message(t){el('feedback').textContent=t;}
    function node(p,tag,text){
        var n=document.createElement(tag);n.textContent=text;p.appendChild(n);return n;
    }
    function button(parent,label,fn){
        var n=node(parent,'button',label);n.onclick=fn;return n;
    }
    var valid=Directory.validCities, record=Directory.record, encode=Directory.encode;
    function cache(){
        if(damaged){message('Unreadable saved list preserved. Local changes are temporary.');return;}
        try{
            var rows=ids.map(function(id){return names[id];});
            localStorage.setItem(key,encode(ids));
            localStorage.setItem(key+'.cache',JSON.stringify({rows:rows}));
            return true;
        }catch(e){message('Local storage unavailable. Keep a backup before leaving.');return false;}
    }
    function request(path,done){
        var r=new XMLHttpRequest(),ended=false;
        function end(value){
            if(ended){return;}ended=true;requests.splice(requests.indexOf(r),1);
            if(!stopped){done(value,r.status);}
        }
        requests.push(r);
        try{
            r.open('GET','../../'+path,true);
            r.setRequestHeader('X-Requested-With','XMLHttpRequest');
            r.timeout=15000;
            r.onload=function(){
                var value=null;
                try{if(r.status===200&&r.responseText.length<=32768){value=JSON.parse(r.responseText);}}catch(e){}
                end(value);
            };
            r.onerror=r.ontimeout=r.onabort=function(){end(null);};
            r.onprogress=function(e){if(e.loaded>32768){r.abort();}};
            r.send(null);
        }catch(e){end(null);}
    }
    function row(a,id){
        return Array.isArray(a)&&a.length===7&&a[0]===id&&valid([id])&&typeof a[1]==='string'&&typeof a[2]==='string'&&typeof a[3]==='string'&&typeof a[6]==='string';
    }
    function title(a){return a[1]+' · '+(a[3]?a[3]+', ':'')+a[2];}
    function resolve(list,done){
        var missing=list.filter(function(id){return !names[id];}),failed=false;
        if(!missing.length){done(true);return;}
        var remaining=missing.length;
        missing.forEach(function(id){
            request('geo/i'+(Number(id)%256)+'.json',function(o){
                if(o&&row(o[id],id)){names[id]=o[id];}else{failed=true;}
                remaining-=1;if(!remaining){done(!failed);}
            });
        });
    }
    function search(){
        var q=el('lookup').value.trim().toLowerCase(),box=el('matches'),seq=++generation;
        box.textContent='';
        if(q.length<2){message('Enter at least two letters.');return;}
        function lookup(routes){
            if(seq!==generation){return;}
            if(!Array.isArray(routes)||routes.length>1500){message('Search unavailable. Try online.');return;}
            index=routes;
            var i=0,hits=[];
            while(i<index.length&&index[i]<q){i+=1;}
            function show(){
                if(!hits.length){message('No match. Try a larger nearby town.');return;}
                message('Choose a city. Type more letters to narrow the list.');
                hits.forEach(function(a){
                    button(box,title(a)+' · '+a[6],function(){
                        if(draft.indexOf(a[0])>=0){message('Already in the list.');return;}
                        if(replace<0&&draft.length>=10){message('Choose Replace or remove a city first.');return;}
                        names[a[0]]=a;
                        if(replace<0){draft.push(a[0]);}else{draft[replace]=a[0];}
                        replace=-1;box.textContent='';order();message('Review and save your changes.');
                    });
                });
            }
            function consume(rows){
                if(seq!==generation){return;}
                if(!Array.isArray(rows)){message('Search unavailable. Try online.');return;}
                if(!last[i]){last[i]=rows;recent.push(i);if(recent.length>2){delete last[recent.shift()];}}
                rows.some(function(pair){
                    if(pair[0].indexOf(q)===0&&row(pair[1],pair[1][0])&&!hits.some(function(a){return a[0]===pair[1][0];})){hits.push(pair[1]);}
                    return hits.length>=12;
                });
                if(hits.length<12&&index[i].indexOf(q)===0&&i+1<index.length){i+=1;load();}else{show();}
            }
            function load(){
                if(i>=index.length){show();}else if(last[i]){consume(last[i]);}else{request('geo/s'+i+'.json',consume);}
            }
            load();
        }
        if(index){lookup(index);}else{request('geo/index.json',lookup);}
    }
    var pendingNews=null;
    function preview(){
        var box=el('previewNews');
        box.textContent='';
        if(!pendingNews){return;}
        Object.keys(pendingNews).forEach(function(id){
            var group=pendingNews[id];
            node(box,'b',(names[id]?title(names[id]):id)+(group.length?'':' · empty'));
            group.forEach(function(x){node(box,'p',x.label+(x.hidden?' (hidden)':'')+' · '+x.url);});
        });
    }
    function applyNews(){
        if(!pendingNews){message('Cities saved for Weather and News.');return;}
        try{Directory.write(pendingNews);message('Cities and News links saved.');}
        catch(ignore){message('Cities saved but News was not replaced. Check storage and reload.');}
        pendingNews=null;
    }
    function order(){
        var box=el('order');box.textContent='';
        draft.forEach(function(id,i){
            var p=node(box,'div','');
            node(p,'p',(i+1)+'. '+(names[id]?title(names[id]):id));
            function move(j){draft.splice(j,0,draft.splice(i,1)[0]);replace=-1;order();}
            if(i){button(p,'Up',function(){move(i-1);});}
            if(i+1<draft.length){button(p,'Down',function(){move(i+1);});}
            button(p,'Replace',function(){replace=i;order();message('Find a replacement for '+id);el('lookup').focus();}).setAttribute('aria-pressed',String(replace===i));
            if(draft.length>1){button(p,'Remove',function(){draft.splice(i,1);replace=-1;order();message('Choose Save cities to update Weather and News.');});}
        });
        preview();
        el('backup').value=Directory.backup(draft,pendingNews);
        el('importNote').textContent=pendingNews?'Saving replaces local News links and pictures without matching addresses.':
            (Directory.blocked?'News unavailable. City-only backup.':'');
        el('saveCities').textContent=pendingNews?'Save cities and replace News':'Save cities';
    }
    function editor(open){

        if(open){pendingNews=null;}
        editing=open;generation+=1;replace=-1;draft=ids.slice();
        el('manage').setAttribute('aria-expanded',String(open));
        el('cityEditor').hidden=!open;el('matches').textContent='';message('');
        if(open){order();}
    }
    function render(){
        var box=el('today'),tabs=el('tabs'),a,v,rows;
        if(ids.indexOf(selected)<0){selected=ids[0];}
        tabs.textContent='';box.textContent='';
        ids.forEach(function(id){
            button(tabs,names[id]?names[id][1]:id,function(){selected=id;render();}).setAttribute('aria-pressed',String(selected===id));
        });
        a=names[selected];
        node(box,'h2',a?title(a):selected);
        var offset=Number(selected)%9;
        v={temp:16+offset,humidity:60+offset,days:[['2026-01-01',11+offset,19+offset,30],['2026-01-02',10+offset,18+offset,55],['2026-01-03',12+offset,20+offset,10]]};
        node(box,'p','Fictional example · 1 Jan 2026, 12:00 UTC');
        node(box,'strong',v.temp+' °C');
        node(box,'p',['Clear','Partly cloudy','Showers'][offset%3]+' · '+v.humidity+'% humidity');
        node(box,'p',(a?a[6]+' · ':'')+'Low / high · chance of precipitation (rain or snow)');
        rows=node(box,'div','');rows.id='forecastRows';
        v.days.forEach(function(d){
            var day=node(rows,'div','');node(day,'b',d[0]);node(day,'span',d[1]+' / '+d[2]+' °C · '+d[3]+'%');
        });
    }
    function sync(next){ids=next;editor(false);render();if(cache()){applyNews();}}
    try{
        var stored=localStorage.getItem(key),c=localStorage.getItem(key+'.cache');
        if(stored!==null){ids=record(stored);}
        if(c&&c.length>32768){throw Error();}
        if(c){
            var cached=JSON.parse(c);
            cached.rows.forEach(function(a){if(a&&row(a,a[0])){names[a[0]]=a;}});

        }
    }catch(e){damaged=true;}
    Object.keys(initial).forEach(function(id){names[id]=initial[id];});
    el('scope').textContent='Sample forecasts · local settings only. No live updates.';
    // Home swaps the document in place and aborts pending requests.
    function dirty(){return editing&&(pendingNews||String(draft)!==String(ids));}
    document.querySelector('header a').addEventListener('click',function(event){
        if(dirty()&&!window.confirm('Leave without saving city changes? News uses the last saved list.')){
            event.preventDefault();event.stopImmediatePropagation();
        }
    },true);
    el('manage').onclick=function(){
        if(dirty()){message('Choose Save cities or Cancel before closing.');return;}
        editor(!editing);
    };
    el('find').onclick=search;
    el('lookup').onkeydown=function(e){if(e.keyCode===13){search();}};
    el('cancelCities').onclick=function(){editor(false);};
    el('defaults').onclick=function(){draft=defaults.slice();replace=-1;order();};
    el('saveCities').onclick=function(){
        generation+=1;
        if(pendingNews){
            if(damaged||!Directory.unchanged()){message('Saved data unavailable or changed. Reload before restoring.');return;}
            if(!window.confirm('Replace local News links with this backup and save cities?')){return;}
        }
        sync(draft.slice());
    };
    el('restore').onclick=function(){
        var list,backup,seq=++generation;
        pendingNews=null;preview();el('importNote').textContent='';el('saveCities').textContent='Save cities';
        try{backup=Directory.parse(el('backup').value,valid);list=backup.cities;}catch(e){message('Invalid backup. Nothing changed.');return;}
        resolve(list,function(ok){
            if(seq!==generation){return;}
            if(ok){pendingNews=backup.news||null;draft=list;replace=-1;order();message('Review the restored list before saving.');}
            else{message('Unknown city or unavailable catalogue. Nothing changed.');}
        });
    };
    window.addEventListener('webtabexit',function(){
        stopped=true;requests.slice().forEach(function(r){r.abort();});
    },false);
    render();
    if(damaged){message('Saved settings unreadable. Existing data preserved.');}
}());
