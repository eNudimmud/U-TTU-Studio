import os,sys,json,time,urllib.request,uuid,glob,shutil
API='http://127.0.0.1:8188'; KEY=os.environ['COMFY_ORG_API_KEY']; CR=211
D='/workspace/bender/gboy_hq/gen3d'; V='/workspace/bender/gboy_hq/refs_jd/views'
LOG=D+'/spend_log.json'; CAP=850
def bal():
    r=urllib.request.Request('https://api.comfy.org/customers/balance',headers={'X-API-KEY':KEY})
    return round(json.load(urllib.request.urlopen(r,timeout=30))['effective_balance_cents']/100*CR,2)
log=json.load(open(LOG)) if os.path.exists(LOG) else {'plan':'JD go 2026-11-11 "Go pour tout le plan, plafond 850 crédits"','cap':CAP,'start_balance':None,'calls':[]}
def save(): json.dump(log,open(LOG,'w'),indent=1)
def spent(): return round(sum(c.get('credits') or 0 for c in log['calls']),2)
def upload(path,name):
    bnd=uuid.uuid4().hex; data=open(path,'rb').read()
    body=(f'--{bnd}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\nContent-Type: image/png\r\n\r\n').encode()+data+(f'\r\n--{bnd}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--{bnd}--\r\n').encode()
    r=urllib.request.Request(API+'/upload/image',data=body,headers={'Content-Type':'multipart/form-data; boundary='+bnd})
    return json.load(urllib.request.urlopen(r))['name']
views={k:upload(f'{V}/{f}_white_2048.png',f'gboy_da_{k}.png') for k,f in [('front','front'),('left','left'),('back','back'),('right','right_mirrored'),('q34','three_quarter_left')]}
def L(i,k): return {str(i):{'class_type':'LoadImage','inputs':{'image':views[k]}}}
def tripo():
    p={}; [p.update(L(i,k)) for i,k in [(1,'front'),(2,'left'),(3,'back'),(4,'right')]]
    p['10']={'class_type':'TripoMultiviewToModelNode','inputs':{'image':['1',0],'image_left':['2',0],'image_back':['3',0],'image_right':['4',0],
      'model_version':'v3.1-20260211','orientation':'default','texture':True,'pbr':True,'model_seed':42,'texture_seed':42,
      'texture_quality':'detailed','texture_alignment':'original_image','face_limit':-1,'quad':False,'geometry_quality':'detailed','smart_low_poly':False,'auto_size':False}}
    p['11']={'class_type':'SaveGLB','inputs':{'mesh':['10',2],'filename_prefix':'3d/gboy_tripo_mv'}}
    return p,127,'gboy_tripo_mv','tripo_mv.glb'
def rodin():
    p={}; [p.update(L(i,k)) for i,k in [(1,'front'),(2,'q34'),(3,'left'),(4,'back'),(5,'right')]]
    inp={'images.image0':['1',0],'images.image1':['2',0],'images.image2':['3',0],'images.image3':['4',0],'images.image4':['5',0],
      'mode':'Extreme-High','mode.mesh_mode':'Raw','mode.mesh_faces':1000000,'mode.is_micro':False,'mode.creative':False,
      'material':'PBR','geometry_file_format':'glb','texture_mode':'Default','seed':0,'TAPose':False,'hd_texture':True,
      'texture_delight':False,'use_original_alpha':False,'addon_highpack':False,'bbox_width':0,'bbox_height':0,'bbox_length':0,'height_cm':0}
    p['10']={'class_type':'Rodin3D_Gen25_Image','inputs':inp}
    p['11']={'class_type':'SaveGLB','inputs':{'mesh':['10',0],'filename_prefix':'3d/gboy_rodin'}}
    return p,317,'gboy_rodin','rodin.glb'
def run(which,attempt=1):
    p,quote,prefix,out=globals()[which]()
    if spent()+quote>CAP: print(which,'SKIP: cap'); return False
    b0=bal()
    if log['start_balance'] is None: log['start_balance']=b0
    rec={'call':which,'attempt':attempt,'quote':quote,'bal_before':b0,'t0':time.strftime('%H:%M:%S')}; log['calls'].append(rec); save()
    r=urllib.request.Request(API+'/prompt',data=json.dumps({'prompt':p,'client_id':'bender-gen3d','extra_data':{'api_key_comfy_org':KEY}}).encode(),headers={'Content-Type':'application/json'})
    resp=json.load(urllib.request.urlopen(r)); pid=resp['prompt_id']; rec['prompt_id']=pid; save(); t=time.time(); st=None
    while True:
        time.sleep(10); h=json.load(urllib.request.urlopen(API+f'/history/{pid}'))
        if pid in h:
            st=h[pid]['status']; break
        if time.time()-t>3600: break
    time.sleep(5); b1=bal(); rec.update(bal_after=b1,credits=round(b0-b1,2),secs=int(time.time()-t),status=(st or {}).get('status_str','timeout'))
    if st and st.get('status_str')!='success':
        rec['error']=[m for m in st.get('messages',[]) if m[0]=='execution_error'][:1]
    files=sorted(glob.glob(f'/workspace/comfyui-local/output/3d/{prefix}*.glb'),key=os.path.getmtime)
    ok=rec['status']=='success' and files and os.path.getmtime(files[-1])>t
    if ok: shutil.copy(files[-1],f'{D}/{out}'); rec['out']=f'{D}/{out}'
    save(); print(json.dumps(rec)[:1500]); return ok
for w in sys.argv[1:]:
    if not run(w): 
        print('retry?',w); run(w,2)
print('SPENT',spent(),'of',CAP)
