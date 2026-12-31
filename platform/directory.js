// Each edited group is a complete ordered snapshot. Omitted groups use current defaults.
var Directory = (function () {
    'use strict';
    var key='@CITYKEY@', storage=key+'.directory', prior, groups={}, blocked=false;
    function valid(list){
        return Array.isArray(list)&&list.length>0&&list.length<=10&&list.every(function(id,i){
            return typeof id==='string'&&/^[1-9][0-9]{0,8}$/.test(id)&&list.indexOf(id)===i;
        });
    }
    function record(raw){
        if(!raw||raw.length>512){throw Error();}
        var o=JSON.parse(raw);
        if(!o||o.version!==1||Object.keys(o).sort().join()!=='cities,version'||!valid(o.cities)){throw Error();}
        return o.cities;
    }
    function encode(list){return JSON.stringify({version:1,cities:list});}
    function ordered(local,members){
        var keep=local.filter(function(id){return members.indexOf(id)>=0;});
        members.forEach(function(id){if(keep.indexOf(id)<0){keep.push(id);}});
        return keep;
    }
    function check(ok){if(!ok){throw Error('Invalid directory');}}
    function exact(value,keys){
        check(value && typeof value==='object' && !Array.isArray(value) && Object.keys(value).sort().join()===keys);
    }
    function url(s){
        // Canonical DNS names and simple paths only. No query, escapes, credentials or ports.
        if(typeof s!=='string'||s.length>512||!/^https:\/\/[a-z0-9.-]+(\/[a-z0-9._~/-]*)?$/i.test(s)||/[\s\\]/.test(s)){return false;}
        var host=s.split('/')[2];
        return s.slice(0,6)==='https:' && host.length<=253 && /\.[a-z]{2,63}$/i.test(host) &&
            !/\.(local|localhost|internal|lan|home|onion)$/i.test(host) &&
            host.split('.').every(function(part){
                return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(part)&&!/^xn--/i.test(part);
            }) && !/\/\.{1,2}(\/|$)|\/\/./.test(s.slice(8));
    }
    function validate(data,local){
        var count=0,photos=0;
        check(data && typeof data==='object' && !Array.isArray(data) && Object.keys(data).length<=32);
        Object.keys(data).forEach(function(id){
            check(/^(world|business|[1-9][0-9]{0,8})$/.test(id)&&Array.isArray(data[id]));
            data[id].forEach(function(item){
                exact(item,local?'hidden,label,picture,url':'hidden,label,url');
                check(++count<=64 && typeof item.hidden==='boolean' && url(item.url));
                check(typeof item.label==='string' && item.label.length<=48 && item.label.trim()===item.label &&
                    item.label && !/[<>\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/.test(item.label));
                if(local){
                    check(typeof item.picture==='string' && item.picture.length<=FramePhotos.limits.encoded);
                    if(item.picture){check(++photos<=FramePhotos.limits.count);FramePhotos.source(item.picture);}
                }
            });
        });
        return data;
    }
    function copy(x){return JSON.parse(JSON.stringify(x));}
    function unchanged(){
        try{return !blocked && localStorage.getItem(storage)===prior;}catch(ignore){return false;}
    }
    function write(next){
        check(unchanged());
        var raw=JSON.stringify({version:1,groups:validate(next,true)});
        localStorage.setItem(storage,raw);
        prior=raw;groups=next;
    }
    function exportList(cities,pending){
        var links={};
        Object.keys(pending||groups).forEach(function(k){
            links[k]=(pending||groups)[k].map(function(x){return {label:x.label,url:x.url,hidden:x.hidden};});
        });
        if(blocked){return JSON.stringify({version:1,cities:cities});}
        return JSON.stringify({version:2,cities:cities,news:links});
    }
    function parse(raw,valid){
        check(raw && raw.length<=65536);
        var obj=JSON.parse(raw);
        check(obj && valid(obj.cities));
        if(obj.version===1){exact(obj,'cities,version');return obj;}
        exact(obj,'cities,news,version');
        check(obj.version===2 && !blocked);
        validate(obj.news,false);
        Object.keys(obj.news).forEach(function(k){
            obj.news[k].forEach(function(item){
                item.picture='';
                (groups[k]||[]).some(function(old){
                    if(old.url===item.url){item.picture=old.picture;return true;}return false;
                });
            });
        });
        validate(obj.news,true);
        return obj;
    }
    try{
        prior=localStorage.getItem(storage);
        if(prior!==null){
            check(prior.length<1500000);
            var saved=JSON.parse(prior);
            exact(saved,'groups,version');check(saved.version===1);
            groups=validate(saved.groups,true);
        }
    }catch(ignore){blocked=true;}
    return {key:key,validCities:valid,record:record,encode:encode,ordered:ordered,blocked:blocked,unchanged:unchanged,parse:parse,backup:exportList,write:write,
        read:function(id){return id?copy(groups[id]||null):copy(groups);},valid:function(item){
            try{validate({world:[item]},true);return true;}catch(ignore){return false;}
        }};
}());
