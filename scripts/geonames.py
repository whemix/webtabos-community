"""Reproduce the compact pinned catalogue. Use local GeoNames downloads only."""
import gzip, hashlib, json, pathlib, sys, zipfile
root=pathlib.Path(sys.argv[1])
size=sys.argv[2]
pins={'cities500.zip':'ef5a6ac97c3d1fd261565c5f3364706d7452e0ab9623ced2e7c8e94d9b0ae1aa',
'cities5000.zip':'6888833e26d08adbc661fa332d582550bc7ea5a387f1e52912e054cc23a70e85',
'admin1CodesASCII.txt':'f8f097f17c62ce2d751a235be3cae5ca5d099c5794d8eab3afb0385f08f05813'}
def checked(name):
    p=root/name
    if hashlib.sha256(p.read_bytes()).hexdigest()!=pins[name]: raise ValueError(name)
    return p
regions={r[0]:r[1] for r in (line.split('\t') for line in checked('admin1CodesASCII.txt').read_text().splitlines())}
aliases={'5128581':['New York','NYC'],'2950159':['Munich'],'3169070':['Rome'],'3117735':['Madrid'],'2761369':['Vienna'],'2618425':['Copenhagen'],'3067696':['Prague'],'2759794':['Amsterdam'],'1816670':['Beijing'],'1850147':['Tokyo'],'1819729':['Hong Kong'],'3448439':['Sao Paulo'],'1880252':['Singapore'],'1701668':['Manila'],'2643743':['London'],'993800':['Johannesburg']}
rows=[]
with zipfile.ZipFile(checked('cities'+size+'.zip')) as z:
    for line in z.open('cities'+size+'.txt'):
        r=line.decode().strip().split('\t')
        names=list(dict.fromkeys([r[1],r[2]]+aliases.get(r[0],[])))
        rows.append([r[0],names,r[8],regions.get(r[8]+'.'+r[10],r[10]),float(r[4]),float(r[5]),r[17],int(r[14])])
assert len(rows)==len(set(x[0] for x in rows))
raw=json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode()
out=gzip.compress(raw,mtime=0)
pathlib.Path(sys.argv[3]).write_bytes(out)
print(size,len(rows),len(raw),len(out),hashlib.sha256(out).hexdigest())
