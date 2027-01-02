"""Build test-only Geo review bundle after original runner success; not live office."""
import argparse,hashlib,json,pathlib,shutil,sys
from intake import decode,canonical,digest,need,engine_piece,MOTOR
def load(p):return json.loads(p.read_text())
def checked(path,h):
 need(path.is_file() and not path.is_symlink() and path.stat().st_size>0 and digest(path.read_bytes())==h,'arquivo/hash divergente '+path.name)
 return path
def status(stage,provenance,qa,source,acting):
 need(stage['estado']=='validated_test_only' and stage['office_route_active'] is False and stage['publicacao'] is False,'stage não autorizado')
 need(provenance['status']=='PASS_TECNICO_REVIEW_ONLY' and provenance['art_approved'] is False and provenance['publication'] is False and provenance['validated_engine_request_sha256']==stage['engine_request_sha256'],'proveniência bloqueada/divergente')
 need(qa['frames']==source['source_frames']==source['source_unique']==qa['unique']==240 and qa['fps']==source['fps']==60 and qa['duration']==4 and qa['color']=='BT.709' and qa['audio'] is False and qa['publication'] is False and qa['art_approved'] is False,'QA nativo incompleto')
 need(acting['status']=='GEOMETRIC_MOTION_PASS_NOT_PIXELS' and acting['frames']==240 and acting['publication'] is False,'gate de atuação ausente')
def bundle(stagepath,review,out,commit):
 stage=load(stagepath/'stage.json');raw=(stagepath/'envelope.json').read_bytes();x=decode(raw)
 need(digest(raw)==stage['request_sha256'] and digest(canonical(x['peca']))==stage['sha256_peca_canonica'] and digest(canonical(engine_piece(x)))==stage['engine_request_sha256'],'pedido comprometido')
 v=load(review/'provenance.json');q=load(review/'receipt.json');s=load(review/'source-qa.json');a=load(review/'acting-qa.json');status(stage,v,q,s,a);cam=load(review/'camera-qa.json');need(cam['status']=='CAMERA_GEOMETRY_QA_PASS_NOT_PIXELS' and cam['frames']==240 and len(cam['shots'])==3 and cam['transitionFrames']==40,'câmeras não verificadas')
 need(v['engine_checkout_head']==commit,'recibo de checkout diferente')
 names=['nz-cena.mp4','review.jpg','receipt.json','source-qa.json','source-frames.json','determinism.json','motion.json','acting-qa.json','camera-qa.json','render.log','quality.log','preparacao.json']
 for n in names:checked(review/n,v['file_sha256'][n])
 need((review/'nz-cena.mp4').stat().st_size<=20_000_000 and (review/'nz-cena.mp4').read_bytes()[4:8]==b'ftyp' and (review/'review.jpg').read_bytes()[:2]==b'\xff\xd8','proxy/folha inválidos')
 need(q['sha256']==v['file_sha256']['nz-cena.mp4'] and load(review/'preparacao.json')['sha256_pedido']==stage['engine_request_sha256'],'master/preparo divergente')
 quality=(review/'quality.log').read_text();need('freeze_start:'not in quality and 'black_start:'not in quality,'gate original bloqueado')
 need(not out.exists() and not out.is_symlink(),'novo destino obrigatório')
 out.mkdir(parents=True);ed=out/'edicao';ed.mkdir()
 (ed/'peca.json').write_bytes(canonical(x['peca']))
 (ed/'montagem.json').write_bytes(canonical({'fps':60,'frames':240,'duracao_s':4,'planos':x['peca']['parametros']['planos'],'transition_frames':40,'audio':'mudo','legendas':[],'publicacao':False,'tipo':'prova'}))
 (ed/'parecer.json').write_bytes(canonical({'qa_tecnico':'PASS','qa_artistico':'PENDENTE','publicacao':False,'prova_neutra':True,'office_route_active':False}))
 shutil.copyfile(review/'nz-cena.mp4',out/'review.mp4');shutil.copyfile(review/'review.jpg',out/'folha.jpg')
 qa_dir=out/'qa';qa_dir.mkdir()
 for n in names[2:]+['provenance.json']:shutil.copyfile(review/n,qa_dir/n)
 rec={**stage,'estado':'rendered','git_commit':commit,'envelope_schema':2,'qa_tecnico':'PASS','qa_artistico':'PENDENTE','render_executado':True,'office_route_active':False,'route_candidate':True,'publicacao':False,'review_mp4_sha256':digest((out/'review.mp4').read_bytes()),'folha_sha256':digest((out/'folha.jpg').read_bytes()),'edicao':{p.name:digest(p.read_bytes()) for p in ed.iterdir()},'qa':{p.name:digest(p.read_bytes()) for p in qa_dir.iterdir()},'source_pin':stage['proof_commit']}
 (out/'receipt.json').write_bytes(canonical(rec));return rec
if __name__=='__main__':
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('--stage',type=pathlib.Path,required=True);a.add_argument('--review',type=pathlib.Path,required=True);a.add_argument('--out',type=pathlib.Path,required=True);a.add_argument('--commit',required=True);v=a.parse_args()
 try:print(json.dumps(bundle(v.stage,v.review,v.out,v.commit)));sys.exit(0)
 except (ValueError,OSError,KeyError,TypeError) as e:print('BLOQUEADO:',e,file=sys.stderr);sys.exit(1)
