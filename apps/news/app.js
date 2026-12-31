(function(){
    'use strict';
    var countries="@COUNTRIES@", presets="@PRESETS@", names="@CITIES@", ids="@DEFAULTS@", current, rows, editing=false,
        changing=-1, picture='', reading=false, cancel, stopped=false, requests=[], revision=0, abortRoster, defaults=ids.slice(),
        live=typeof familyRoster==='function';
    // Reuse only country-wide destinations. Never copy another city's edits.
    var national={
        SG:presets['1880252'],PH:presets['1701668'],HK:presets['1819729'],ZA:presets['993800'],
        GB:[['Sky News UK','https://news.sky.com/uk']],
        US:[['NPR Text','https://text.npr.org/']],
        BR:[['Agência Brasil','https://agenciabrasil.ebc.com.br/']],
        ID:[['ANTARA','https://en.antaranews.com/']]
    };
    function el(id){return document.getElementById(id);}
    function node(parent,tag,text){
        var n=document.createElement(tag);n.textContent=text;parent.appendChild(n);return n;
    }
    function say(t){el('notice').textContent=t;}
    function button(parent,text,fn){
        var b=node(parent,'button',text);b.onclick=fn;return b;
    }
    function known(a,id){
        return Array.isArray(a)&&a[0]===id&&typeof a[1]==='string'&&typeof a[2]==='string'&&
            a[1].length<150&&a[2].length<100&&!/[\x00-\x1f\ud800-\udfff]/.test(a[1]+a[2]);
    }
    function name(id){
        if(id==='world'){return 'World';}
        if(id==='business'){return 'Business / Markets';}
        return names[id]?names[id][1]:id;
    }
    function network(){
        el('network').textContent=navigator.onLine===false?'Offline · reconnect to open a site.':
            'Opens in this tab. Use Safari Back to return. Some articles require a subscription.';
    }
    function link(parent,label,url,photo){
        var a=node(parent,'a','');
        a.href=url;a.rel='noreferrer noopener';
        a.onclick=function(){if(navigator.onLine===false){network();return false;}return true;};
        if(photo){
            var img=node(a,'img','');img.alt='';img.width=48;img.height=48;img.src=FramePhotos.source(photo);
        }
        node(a,'strong',label+' ↗');node(a,'small',url.split('/')[2]);
    }
    function form(i){
        if(cancel){cancel();cancel=null;}
        reading=false;
        changing=i;picture=i<0?'':rows[i].picture;
        el('heading').textContent=i<0?'Add a link':'Edit link';
        el('apply').textContent=i<0?'Save link':'Update link';
        el('label').value=i<0?'':rows[i].label;
        el('address').value=i<0?'':rows[i].url;
        el('picture').value='';el('clearPicture').hidden=!picture;
    }
    function save(next,reset){
        var data=Directory.read();
        if(reset){delete data[current];}else{data[current]=next;}
        try{Directory.write(data);}catch(ignore){
            say('Not saved. Check storage, the 64 link or 8 picture limit, or reload after another edit.');return;
        }
        if(el('reset').hidden){editing=false;current=ids[0];}
        form(-1);render();say('Saved on this device.');
    }
    function actions(box,item,i){
        function action(text,fn){
            button(box,text,fn).setAttribute('aria-label',text+' · '+item.label);
        }
        function move(j){
            var next=rows.slice();next.splice(j,0,next.splice(i,1)[0]);save(next);
        }
        action('Edit',function(){form(i);el('label').focus();});
        if(i){action('Up',function(){move(i-1);});}
        if(i+1<rows.length){action('Down',function(){move(i+1);});}
        action(item.hidden?'Show':'Hide',function(){
            var next=rows.slice();
            next[i]={label:item.label,url:item.url,picture:item.picture,hidden:!item.hidden};save(next);
        });
        action('Remove',function(){
            if(window.confirm('Remove '+item.label+' and its picture?')){
                var next=rows.slice();next.splice(i,1);save(next);
            }
        });
    }
    function render(){
        var box=el('links'),tabs=el('groups'),a=names[current];
        tabs.textContent='';box.textContent='';
        ids.concat(['world','business']).forEach(function(id){
            button(tabs,name(id),function(){
                current=id;editing=false;form(-1);say('');render();
            }).setAttribute('aria-pressed',String(id===current));
        });
        el('place').textContent=name(current)+(a?' · '+(countries[a[2]]||a[2]):'');
        el('edit').textContent=editing?'Done':'Manage links';
        el('edit').setAttribute('aria-expanded',String(editing));
        el('editor').hidden=!editing;
        var detached=editing&&ids.indexOf(current)<0&&current!=='world'&&current!=='business';
        el('reset').hidden=detached;
        if(detached){
            el('place').textContent='Editing '+name(current)+' · removed in Weather. Save for later or choose Done.';
            return;
        }
        if(!presets[current]&&!a){node(box,'p','City name unavailable. Refresh Weather online for local search.');}
        if(!presets[current]&&a){
            link(box,'Search DuckDuckGo Lite for local news','https://lite.duckduckgo.com/lite/?q='+
                encodeURIComponent(a[1]+' '+(countries[a[2]]||a[2])+' news'),'');
        }
        var country=a&&/^[A-Z]{2}$/.test(a[2])&&national[a[2]];
        rows=Directory.read(current)||(presets[current]||country||[]).map(function(pair){
            return {label:(presets[current]?'':'National · ')+pair[0],url:pair[1],picture:'',hidden:false};
        });
        rows.forEach(function(item,i){
            if(item.hidden&&!editing){return;}
            var section=node(box,'article','');
            if(item.hidden){node(section,'p',item.label+' · hidden');}
            else{link(section,item.label,item.url,item.picture);}
            if(editing){actions(section,item,i);}
        });
        if(!box.firstChild){node(box,'p','No visible links. Manage links to add or show one.');}
    }
    function show(list,notice,seq){
        if(stopped||seq!==revision){return;}
        ids=list;
        el('scope').textContent=notice;
        if(!editing&&ids.indexOf(current)<0&&current!=='business'&&current!=='world'){current=ids[0];}
        render();
        ids.forEach(function(id){
            if(names[id]||navigator.onLine===false){return;}
            var r=new XMLHttpRequest();requests.push(r);
            r.open('GET','../../geo/i'+(Number(id)%256)+'.json',true);r.timeout=10000;
            r.onload=function(){
                if(stopped||seq!==revision||r.status!==200||r.responseText.length>32768){return;}
                var a;
                try{a=JSON.parse(r.responseText)[id];}catch(ignore){return;}
                if(known(a,id)){names[id]=a;render();}
            };
            r.send();
        });
    }
    function stopRequests(){
        revision+=1;
        if(abortRoster){abortRoster();abortRoster=null;}
        requests.forEach(function(r){r.abort();});requests=[];
    }
    function refresh(){
        if(stopped){return;}
        stopRequests();network();
        var seq=revision, stored, raw, local=ids.slice(), readable=false, offline=navigator.onLine===false;
        try{
            stored=localStorage.getItem(Directory.key);
            local=stored===null?defaults.slice():Directory.record(stored);
            readable=true;
            raw=localStorage.getItem(Directory.key+'.cache');
            if(raw&&raw.length<=32768){JSON.parse(raw).rows.forEach(function(a){
                if(a&&local.indexOf(a[0])>=0&&known(a,a[0])&&!names[a[0]]){names[a[0]]=a;}
            });}
        }catch(ignore){say('City settings unavailable. Check Weather.');}
        var label=readable&&stored!==null?'Saved cities on this device':'Local city list';
        if(!live||offline){
            show(local,(offline?'Offline · ':'')+label+(live?' · family changes pending':' · links on this device'),seq);
            return;
        }
        // An in-flight family read must never undo a newer save made in Weather.
        show(local,label+' · checking family cities…',seq);
        abortRoster=familyRoster(function(members){
            if(stopped||seq!==revision){return;}
            abortRoster=null;
            if(!Directory.validCities(members)){
                el('scope').textContent=label+' · family refresh unavailable. Try again online.';
                return;
            }
            var next=Directory.ordered(local,members),notice='Family cities from Weather · links on this device';
            if(readable){
                try{
                    if(localStorage.getItem(Directory.key)!==stored){refresh();return;}
                    if(String(next)!==String(local)){localStorage.setItem(Directory.key,Directory.encode(next));}
                }catch(ignore){notice='Family cities · could not save an offline copy';}
            }
            show(next,notice,seq);
        });
    }
    function resume(event){
        if(event.type==='pageshow'&&!event.persisted){return;}
        if(event.type==='storage'&&event.key!==null&&event.key!==Directory.key){return;}
        if(!document.hidden){refresh();}
    }
    el('refreshCities').onclick=refresh;
    el('edit').onclick=function(){
        if(el('reset').hidden){current=ids[0];}
        editing=!editing;form(-1);say('');render();
    };
    el('cancel').onclick=function(){form(-1);say('');};
    el('reset').onclick=function(){
        if(window.confirm('Replace this group with its original links? Custom links and pictures here will be removed.')){save([],true);}
    };
    el('clearPicture').onclick=function(){picture='';el('clearPicture').hidden=true;};
    el('picture').disabled=!FramePhotos.supported(el('picture'));
    el('picture').onchange=function(){
        var f=this.files[0];
        if(!f||reading){return;}
        reading=true;el('picture').disabled=true;el('clearPicture').hidden=true;say('Checking picture…');
        cancel=FramePhotos.prepare(f,function(value){
            reading=false;el('picture').disabled=false;el('picture').value='';
            if(value){picture=value;el('clearPicture').hidden=false;say('Picture ready. Save link to keep it.');}
            else{el('clearPicture').hidden=!picture;say('Picture rejected. Choose a smaller JPEG or PNG.');}
        });
    };
    el('apply').onclick=function(){
        if(reading){say('Wait for the picture.');return;}
        var item={label:el('label').value.trim(),url:el('address').value.trim(),picture:picture,
            hidden:changing<0?false:rows[changing].hidden},next=rows.slice();
        if(!Directory.valid(item)){say('Enter a plain name and a secure HTTPS domain with a simple path.');return;}
        next[changing<0?rows.length:changing]=item;save(next);
    };
    if(Directory.blocked){el('edit').disabled=true;say('Saved links unavailable. Existing data preserved.');}
    var events=['offline','online','pageshow','storage'];
    events.forEach(function(type){window.addEventListener(type,resume,false);});
    document.addEventListener('visibilitychange',resume,false);
    window.addEventListener('webtabexit',function(){
        stopped=true;if(cancel){cancel();}
        stopRequests();
        events.forEach(function(type){window.removeEventListener(type,resume,false);});
        document.removeEventListener('visibilitychange',resume,false);
    },false);
    refresh();
}());
