(function(){
    'use strict';
    var countries="@COUNTRIES@", presets="@PRESETS@", names="@CITIES@", ids="@DEFAULTS@", current, rows, editing=false,
        changing=-1, picture='', reading=false, cancel, stopped=false, requests=[], pending,
        live=typeof familyRoster==='function';
    function el(id){return document.getElementById(id);}
    function node(parent,tag,text){
        var n=document.createElement(tag);n.textContent=text;parent.appendChild(n);return n;
    }
    function say(t){el('notice').textContent=t;}
    function button(parent,text,fn){
        var b=node(parent,'button',text);b.onclick=fn;return b;
    }
    function valid(list){
        return Array.isArray(list)&&list.length>0&&list.length<=10&&list.every(function(id,i){
            return typeof id==='string'&&/^[1-9][0-9]{0,8}$/.test(id)&&list.indexOf(id)===i;
        });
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
        if(!presets[current]&&!a){node(box,'p','City name unavailable. Refresh Weather online for local search.');}
        if(!presets[current]&&a){
            link(box,'Search DuckDuckGo Lite for local news','https://lite.duckduckgo.com/lite/?q='+
                encodeURIComponent(a[1]+' '+(countries[a[2]]||a[2])+' news'),'');
        }
        rows=Directory.read(current)||(presets[current]||[]).map(function(pair){
            return {label:pair[0],url:pair[1],picture:'',hidden:false};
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
    function load(list){
        if(stopped){return;}
        if(editing&&valid(list)){pending=list;return;}
        if(valid(list)){
            ids=ids.filter(function(id){return list.indexOf(id)>=0;});
            list.forEach(function(id){if(ids.indexOf(id)<0){ids.push(id);}});
            el('scope').textContent='Family cities from Weather · links on this device';
        }else if(live){el('scope').textContent='Showing local cities. Open Weather online to refresh.';}
        if(ids.indexOf(current)<0&&current!=='business'&&current!=='world'){current=ids[0];}
        render();
        ids.forEach(function(id){
            if(names[id]||navigator.onLine===false){return;}
            var r=new XMLHttpRequest();requests.push(r);
            r.open('GET','../../geo/i'+(Number(id)%256)+'.json',true);r.timeout=10000;
            r.onload=function(){
                try{
                    if(stopped||r.status!==200||r.responseText.length>32768){return;}
                    var a=JSON.parse(r.responseText)[id];
                    if(known(a,id)){names[id]=a;render();}
                }catch(ignore){}
            };
            r.send();
        });
    }
    el('edit').onclick=function(){
        editing=!editing;form(-1);say('');
        if(!editing&&pending){load(pending);pending=null;}else{render();}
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
    el('scope').textContent='Weather cities and links on this device';
    try{
        var stored=JSON.parse(localStorage.getItem(Directory.key)),raw=localStorage.getItem(Directory.key+'.cache');
        if(stored&&stored.version===1&&valid(stored.cities)){ids=stored.cities;}
        if(raw&&raw.length<=32768){JSON.parse(raw).rows.forEach(function(a){
            if(a&&ids.indexOf(a[0])>=0&&known(a,a[0])&&!names[a[0]]){names[a[0]]=a;}
        });}
    }catch(ignore){say('City settings unavailable. Check Weather.');}
    if(Directory.blocked){el('edit').disabled=true;say('Saved links unavailable. Existing data preserved.');}
    window.addEventListener('offline',network,false);window.addEventListener('online',network,false);
    window.addEventListener('webtabexit',function(){
        stopped=true;if(cancel){cancel();}
        requests.forEach(function(abortable){abortable.abort();});
        window.removeEventListener('offline',network,false);window.removeEventListener('online',network,false);
    },false);
    network();load(null);
    if(live&&navigator.onLine!==false){requests.push({abort:familyRoster(load)});}
}());
