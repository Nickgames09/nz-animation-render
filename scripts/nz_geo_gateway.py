"""NZ Gateway: one immutable public-review JSON, closed routes, no publication."""
import argparse, hashlib, json, math, re, runpy, shutil, subprocess, tempfile, sys
from pathlib import Path
from nz_geo_mail import decode_envelope, inspect, unique, const, stage_mail
from nz_geo_request import KEYS, SLUG, validate_request
import nz_bar_race_fixture as bar
import nz_line_graph_fixture as graph
import nz_timeline_rail_fixture as timeline
import nz_versus_fixture as versus
import nz_code_live_fixture as code_live
import nz_kinetic_black_fixture as kinetic
import nz_map_route_fixture as map_route
import nz_logo_reveal_fixture as logo
import nz_math_manim_fixture as math_manim
import nz_shape_morph_fixture as morph
import nz_stat_reveal_fixture as stat
import nz_kinetic_quote_fixture as quote
import nz_ascii_fixture as ascii_route
import nz_dot_matrix_fixture as dot_matrix
import nz_cyber_hud_fixture as cyber_hud
import nz_probability_physics_fixture as probability
import nz_flat_fish_fixture as flat_fish
import nz_ui_launch_fixture as ui_launch
import nz_glitch_cut_fixture as glitch
import nz_aurora_glass_fixture as aurora
import nz_glow_particles_fixture as glow
import nz_sticker_fixture as sticker
import nz_isometric_fixture as iso
import nz_liquid_motion_fixture as liquid
import nz_pixel16_fixture as pixel16
import nz_single_line_fixture as single_line
import nz_cartoon_explainer_fixture as cartoon
import nz_blueprint_fixture as blueprint
import nz_chalkboard_fixture as chalk
import nz_variety_captions_fixture as variety
import nz_low_poly_city_fixture as city
import nz_data3d_fixture as data3d
import nz_lego_brick_fixture as lego_brick
import nz_pixel_diorama_fixture as pixel_diorama
import nz_miniature_room_fixture as miniature_room
import nz_liminal_fixture as liminal
import nz_cutaway_xray_fixture as cutaway_xray
import nz_pixel_science_3d_fixture as pixel_science_3d
import nz_hero_object_fixture as hero
import nz_landing_replay_fixture as landing_replay
import nz_glossy_fixture as glossy
import nz_billboard_fixture as billboard
import nz_collage_annotated_fixture as collage
import nz_boil_line_fixture as boil
import nz_stickman_fixture as stickman
import nz_audio_viz_fixture as audio_viz
REEL_DATA={hero.MOTOR:hero,landing_replay.MOTOR:landing_replay,pixel_science_3d.MOTOR:pixel_science_3d,glossy.MOTOR:glossy,cutaway_xray.MOTOR:cutaway_xray,liminal.MOTOR:liminal,miniature_room.MOTOR:miniature_room,billboard.MOTOR:billboard,lego_brick.MOTOR:lego_brick,pixel_diorama.MOTOR:pixel_diorama,collage.MOTOR:collage,data3d.MOTOR:data3d,city.MOTOR:city,chalk.MOTOR:chalk,variety.MOTOR:variety,stickman.MOTOR:stickman,audio_viz.MOTOR:audio_viz,boil.MOTOR:boil,blueprint.MOTOR:blueprint,cartoon.MOTOR:cartoon,single_line.MOTOR:single_line,liquid.MOTOR:liquid,sticker.MOTOR:sticker,bar.MOTOR:bar,graph.MOTOR:graph,timeline.MOTOR:timeline,versus.MOTOR:versus,code_live.MOTOR:code_live,kinetic.MOTOR:kinetic,map_route.MOTOR:map_route,logo.MOTOR:logo,stat.MOTOR:stat,quote.MOTOR:quote,ascii_route.MOTOR:ascii_route,math_manim.MOTOR:math_manim,morph.MOTOR:morph,dot_matrix.MOTOR:dot_matrix,cyber_hud.MOTOR:cyber_hud,probability.MOTOR:probability,flat_fish.MOTOR:flat_fish,ui_launch.MOTOR:ui_launch,glitch.MOTOR:glitch,aurora.MOTOR:aurora,glow.MOTOR:glow}
# Archived failed routes remain parseable only for immutable history/dedup.
_ARCHIVED_REEL_DATA={iso.MOTOR:iso,pixel16.MOTOR:pixel16}
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
INBOX="geo/gateway/inbox"
PROPOSALS={"roblox-nativo","low-poly-ps1","reel-recorte-papel"}
NATIVE={"toon-pov","toonshorts-roundfolk","corpo-por-dentro"}
MODES={"validar","check","render","check-regressao","piloto","piloto-revisao-60"}
SHA=re.compile(r"[0-9a-f]{64}\Z")
BLOCK=re.compile(r"<\s*/?\s*(?:script|iframe|object|embed)|javascript:|\beval\s*\(|\b(?:curl|wget|sudo|bash|powershell)\s+|\bGITHUB_TOKEN\b|\b(?:github_pat_|gh[opusr]_|sk-)[A-Za-z0-9_-]+",re.I)
PRIVATE={"narracao","narracao_arquivo","narracao_duracao_segundos","roteiro_arquivo","observacao_schema"}
BASE={"titulo","tema","motor","tipo","fps","total_frames","planos"}
EXTRA={"roblox-nativo":{"duracao_alvo_segundos","formato","personagens","progresso_visivel"},"low-poly-ps1":{"duracao_alvo_s","episodio","formato"},"reel-recorte-papel":{"duracao_segundos"}}
SHOT={"id","frames","acao","fundo","camera","texto","destaque"}
SHOT_EXTRA={"roblox-nativo":{"atores"},"low-poly-ps1":{"atores","inicio_s"},"reel-recorte-papel":{"elementos"}}

def require(ok,reason):
 if not ok:raise ValueError(reason)
def canonical(x):
 return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode("utf-8")
def digest(x):return hashlib.sha256(x).hexdigest()
def read(raw):
 require(len(raw)<=272*1024,"JSON excede 272 KiB")
 try:return json.loads(raw,object_pairs_hook=unique,parse_constant=const)
 except (UnicodeError,json.JSONDecodeError,RecursionError) as e:raise ValueError("JSON inválido") from e
def clean(x):
 inspect(x)
 def walk(v):
  if isinstance(v,str):require(not BLOCK.search(v) and not re.search(r"<\s*/?\s*[a-zA-Z]",v),"Comando ou markup executável não permitido")
  elif isinstance(v,dict):
   for k,w in v.items():
    require(k not in PRIVATE,"Metadado privado não admitido")
    walk(k);walk(w)
  elif isinstance(v,list):
   for w in v:walk(w)
 walk(x)
def string(v,maxlen=400):
 return isinstance(v,str) and 0<len(v.strip())<=maxlen
def precise(v):
 return type(v) in (int,float) and math.isfinite(v)
def fields(x,required,allowed=None):
 require(isinstance(x,dict) and required<=set(x) and set(x)<=(allowed if allowed is not None else required),"Campos fora do contrato")
def proposal(p):
 m=p.get("motor") if isinstance(p,dict) else None
 require(m in PROPOSALS,"Motor de proposta não permitido")
 fields(p,BASE,BASE|EXTRA[m])
 require(p["tipo"]=="episodio-autonomia","Tipo de proposta não é episódio renderizável")
 require(type(p["fps"]) is int and p["fps"]==30 and type(p["total_frames"]) is int and 1800<=p["total_frames"]<=3600,"Quadros da proposta fora da faixa")
 require(string(p["titulo"]) and string(p["tema"]),"Título/tema ausente")
 duration_keys=[k for k in p if k.startswith("duracao_")]
 require(len(duration_keys)==1 and precise(p[duration_keys[0]]) and abs(p[duration_keys[0]]-p["total_frames"]/30)<=.011,"Duração declarada diverge dos quadros")
 if "personagens" in p:
  require(isinstance(p["personagens"],list) and 1<=len(p["personagens"])<=8,"Elenco da proposta")
  for a in p["personagens"]:
   fields(a,{"nome","descricao"});require(all(string(v) for v in a.values()),"Ficha de elenco inválida")
 if "episodio" in p:require(type(p["episodio"]) is int and 1<=p["episodio"]<=9999,"Número de episódio")
 for key in ("formato","progresso_visivel"):
  if key in p:require(string(p[key]),"Metadado visual inválido")
 shots=p["planos"];require(isinstance(shots,list) and 6<=len(shots)<=60,"Quantidade de planos")
 offset=0;seen=set()
 for s in shots:
  fields(s,SHOT|SHOT_EXTRA[m])
  sid=s["id"]
  require((type(sid) is int and 1<=sid<=3600) or (isinstance(sid,str) and re.fullmatch(r"[A-Za-z][A-Za-z0-9_-]{0,45}",sid)),"ID de plano inválido")
  require(str(sid) not in seen,"ID de plano repetido");seen.add(str(sid))
  require(type(s["frames"]) is int and 1<=s["frames"]<=900,"Quadros de plano inválidos")
  require(all(string(s[k]) for k in ("acao","fundo","camera","texto","destaque")),"Descrição visual inválida")
  require(s["destaque"].casefold() in s["texto"].casefold(),"Destaque ausente no texto")
  if m=="low-poly-ps1":
   require(precise(s["inicio_s"]) and abs(s["inicio_s"]-offset/30)<=.011,"Início absoluto diverge da soma de quadros")
  if m=="roblox-nativo":
   require(isinstance(s["atores"],list) and 1<=len(s["atores"])<=8,"Elenco de plano")
   for a in s["atores"]:
    fields(a,{"nome","atuacao"});require(all(string(v) for v in a.values()),"Atuação declarativa inválida")
  else:
   a=s["elementos" if m=="reel-recorte-papel" else "atores"]
   require(isinstance(a,list) and 1<=len(a)<=30 and all(string(v) for v in a),"Lista visual inválida")
  offset+=s["frames"]
 require(offset==p["total_frames"],"Soma de quadros divergente")
 return offset
def pilot_inputs(x):
 # Only the reviewed episode adapter is executable. The external operation
 # is a gateway decision; its prepare-only API receives a projected legacy envelope.
 from engines.reel import preparar_geo_ep as adapter
 r=x["pedido"];p=x["peca"];shot=x.get("plano_id")
 require(r["motor"]=="reel-recorte-papel" and r["peca"]=="ep3-papel-lua" and type(shot) is int and 1<=shot<=12 and shot!=4,"Piloto indisponível; P4 já testado")
 internal={k:v for k,v in x.items() if k!="plano_id"}
 internal["operacao"]="validar"
 adapter.validate(internal)
 offset=0
 for s in p["planos"]:
  if s["id"]==shot:
   require(1<=s["frames"]<=300,"Piloto limitado a um plano de até 10 s")
   interval={"start_frame":offset,"frames":s["frames"],"shot_id":shot}
   return internal,interval,adapter.plan(internal,interval)
  offset+=s["frames"]
 raise ValueError("Plano não localizado")
def decode(raw):
 x=read(raw)
 if isinstance(x,dict) and isinstance(x.get("pedido"),dict):
  m=x["pedido"].get("motor")
  require(not isinstance(m,str) or m not in _ARCHIVED_REEL_DATA,"Motor bloqueado após QA técnico")
 if isinstance(x,dict) and isinstance(x.get('pedido'),dict) and isinstance(x['pedido'].get('motor'),str) and x['pedido']['motor'] in REEL_DATA:
  clean(x)
  from nz_geo_unified import admit
  return admit(REEL_DATA[x['pedido']['motor']].decode(raw))
 fields(x,{"schema","destino","pedido","peca"},{"schema","destino","pedido","peca","operacao","origem_sha256","plano_id"})
 require(type(x["schema"]) is int and x["schema"] in (1,2),"Schema do envelope")
 if x["schema"]==1:
  require(set(x)=={"schema","destino","pedido","peca"},"Schema 1 legado")
  x=x|{"schema":2,"operacao":"validar"}
 require(x.get("operacao") in MODES and x["destino"]=="github-public-review","Operação/destino não permitido")
 require(("plano_id" in x)==(x["operacao"] in ("piloto","piloto-revisao-60")),"plano_id somente em piloto")
 clean(x)
 r,p=x["pedido"],x["peca"]; fields(r,KEYS)
 require(type(r["schema"]) is int and r["schema"]==1 and all(isinstance(r[k],str) and SLUG.fullmatch(r[k]) and r[k]!="ambas" for k in ("id","peca")),"ID ou slug inválido")
 require(isinstance(r["motor"],str) and r["motor"] in NATIVE|PROPOSALS,"Motor não permitido")
 require(isinstance(p,dict) and (p.get("motor"),p.get("tipo"))==(r["motor"],r["modo"]),"Motor/tipo divergem")
 if r["motor"] in PROPOSALS:
  require(isinstance(x.get("origem_sha256"),str) and SHA.fullmatch(x["origem_sha256"]),"Hash da origem declarado obrigatório")
  require(x["operacao"]!="check-regressao","Regressão só rota fixa")
  proposal(p)
  if x["operacao"] in ("piloto","piloto-revisao-60"):
   pilot_inputs(x)
   if x["operacao"]=="piloto-revisao-60":require(x["plano_id"]==1,"Revisão 60 somente P01")
 else:
  require(x["operacao"] not in ("piloto","piloto-revisao-60"),"Piloto permitido só na rota papel")
  require("origem_sha256" not in x or isinstance(x["origem_sha256"],str) and SHA.fullmatch(x["origem_sha256"]),"Hash de origem inválido")
  decode_envelope(canonical({"schema":1,"destino":x["destino"],"pedido":r,"peca":p}))
  if x["operacao"]=="check-regressao":
   require(r["motor"]=="toon-pov" and r["peca"]=="torre" and r["modo"]=="prova","Única regressão permitida: torre")
 return x
def normalize_proposal(raw,request_id,slug):
 p=read(raw);require(isinstance(p,dict) and p.get("motor") in PROPOSALS,"Proposta desconhecida")
 fields(p,BASE,BASE|EXTRA[p["motor"]]|PRIVATE)
 safe={k:v for k,v in p.items() if k not in PRIVATE}
 x={"schema":2,"destino":"github-public-review","operacao":"validar","origem_sha256":digest(raw),"pedido":{"schema":1,"id":request_id,"motor":safe["motor"],"peca":slug,"modo":"episodio-autonomia"},"peca":safe}
 return decode(canonical(x))
def changed_request(diff):
 rows=diff.strip().splitlines()
 require(len(rows)==1,"Um único arquivo de pedido por push")
 m=re.fullmatch(r"A\t(geo/gateway/inbox/[a-z][a-z0-9_-]{0,45}\.json)",rows[0]);require(m,"Intake deve acrescentar um JSON, sem edição de código/arquivo existente")
 return m.group(1)
def history_gate(x,previous):
 r=x["pedido"];h=digest(canonical(x["peca"]))
 for old in previous:
  q=old["pedido"];oldh=digest(canonical(old["peca"]))
  require(q["id"]!=r["id"],"ID já recebido")
  if q["motor"]==r["motor"]==map_route.MOTOR and oldh!=h:
   keys=("inicio_y","fim_y","rampa_frames")
   require(tuple(old["peca"]["parametros"][k] for k in keys)!=tuple(x["peca"]["parametros"][k] for k in keys),"Revisar originalidade: movimento Map Route já recebido com outros rótulos")
  if q["motor"]==r["motor"] and r["motor"] in (flat_fish.MOTOR,probability.MOTOR,aurora.MOTOR,sticker.MOTOR,liquid.MOTOR,single_line.MOTOR,cartoon.MOTOR,blueprint.MOTOR,boil.MOTOR,stickman.MOTOR,audio_viz.MOTOR,chalk.MOTOR,variety.MOTOR,city.MOTOR,data3d.MOTOR,pixel_diorama.MOTOR,collage.MOTOR,lego_brick.MOTOR,billboard.MOTOR,miniature_room.MOTOR,liminal.MOTOR,cutaway_xray.MOTOR,glossy.MOTOR,pixel_science_3d.MOTOR,hero.MOTOR,landing_replay.MOTOR) and oldh!=h:
   mod=REEL_DATA[r["motor"]];require(mod.signature(old)!=mod.signature(x),"Revisar originalidade: mesma trajetória")
  if q["motor"]==r["motor"]==morph.MOTOR and oldh!=h:
   require(morph.signature(old)!=morph.signature(x),"Revisar originalidade: mesma sequência Shape Morph com outra paleta")
  if q["motor"]==r["motor"]==logo.MOTOR and oldh!=h:
   require((old["peca"]["forma"],old["peca"]["paleta"])!=(x["peca"]["forma"],x["peca"]["paleta"]),"Revisar originalidade: preset geométrico e paleta Logo já recebidos; mudar número não basta")
  if q["peca"]==r["peca"] or oldh==h:
   require(q["peca"]==r["peca"] and oldh==h,"Slug ou conteúdo já recebido com outra identidade")
   require(old.get("origem_sha256")==x.get("origem_sha256"),"Hash de origem declarado diverge do pedido anterior")
   if x["operacao"]=="piloto-revisao-60":
    require(old["operacao"] in {"validar","piloto"},"Revisão já pedida ou progressão inválida")
   elif x["operacao"]=="piloto":
    # A revisão de P01 não pode bloquear outro plano da mesma peça.
    require(old["operacao"] in {"validar","piloto","piloto-revisao-60"},"Piloto fora da progressão prevista")
    require(old["operacao"]!="piloto" or old.get("plano_id")!=x["plano_id"],"Piloto deste plano já recebido; consultar recibo")
   else:
    require(old["operacao"]!=x["operacao"],"Operação já recebida; consultar recibo anterior")
    require((old["operacao"],x["operacao"]) in {("validar","check"),("validar","render"),("check","render")},"Operação fora da progressão prevista")
 if x["operacao"]=="piloto-revisao-60":
  require(any(y["operacao"]=="piloto" and y.get("plano_id")==1 and y["pedido"]["peca"]==r["peca"] and digest(canonical(y["peca"]))==h and y.get("origem_sha256")==x.get("origem_sha256") for y in previous),"Revisão exige piloto P01 prévio idêntico")
 if x["operacao"] in ("piloto","piloto-revisao-60"):
  require(any(y["operacao"]=="validar" and y["pedido"]["peca"]==r["peca"] and digest(canonical(y["peca"]))==h and y.get("origem_sha256")==x.get("origem_sha256") for y in previous),"Piloto exige intake anterior idêntico")
 return h
def resolve_request(raw, previous):
 return _resolve_request(raw,previous,history=False)
def _decode_history(raw):
 x=read(raw)
 if isinstance(x,dict) and isinstance(x.get("pedido"),dict):
  m=x["pedido"].get("motor")
  if isinstance(m,str) and m in _ARCHIVED_REEL_DATA:
   clean(x)
   return _ARCHIVED_REEL_DATA[m].decode(raw)
 return decode(raw)
def _resolve_request(raw, previous, *, history):
 """A short follow-up can reuse one full, immutable direction already in the inbox."""
 x=read(raw)
 if not isinstance(x,dict) or x.get("schema")!=3:return (_decode_history if history else decode)(raw)
 clean(x)
 op=x.get("operacao")
 require(type(x["schema"]) is int and x.get("destino")=="github-public-review","Destino explícito obrigatório")
 require(op in ("piloto","check","render"),"Operação de continuação inválida")
 required={"schema","destino","id","base","operacao"}
 if op=="piloto":required.add("plano_id")
 require(set(x)==required,"A continuação não pode alterar a direção")
 require(all(isinstance(x[k],str) and SLUG.fullmatch(x[k]) for k in ("id","base")),"Identidade inválida")
 refs=[p for p in previous if p["pedido"]["id"]==x["base"] and p["operacao"]=="validar"]
 require(len(refs)==1 and x["id"]!=x["base"],"Entrada completa anterior não localizada")
 seed=refs[0]
 permitted=set(REEL_DATA)|(_ARCHIVED_REEL_DATA.keys() if history else set())
 require((op=="piloto" and seed["pedido"]["motor"]=="reel-recorte-papel") or
         (op=="check" and seed["pedido"]["motor"] in {"toon-pov"}|permitted) or
         (op=="render" and seed["pedido"]["motor"] in NATIVE|permitted),"Operação sem executor")
 target={**seed,"operacao":op,"pedido":{**seed["pedido"],"id":x["id"]}}
 if op=="piloto":target["plano_id"]=x["plano_id"]
 return (_decode_history if history else decode)(canonical(target))

def parse_history(entries):
 good=[];rejected=0;short=[]
 for stem,raw in entries:
  try:
   require(isinstance(raw,bytes),"Histórico não regular")
   if isinstance((obj:=read(raw)),dict) and obj.get("schema")==3:
    short.append((stem,raw));continue
   prior=_decode_history(raw)
   require(stem==prior["pedido"]["id"],"ID histórico divergente")
   good.append(prior)
  except (ValueError,TypeError,KeyError,AttributeError,RecursionError):
   rejected+=1
 # Resolve after the full requests, independently of the alphabetical order of IDs.
 for stem,raw in short:
  try:
   prior=_resolve_request(raw,good,history=True)
   require(stem==prior["pedido"]["id"],"ID histórico divergente")
   good.append(prior)
  except (ValueError,TypeError,KeyError,AttributeError,RecursionError):
   rejected+=1
 return good,rejected
def receipt(x):
 require(x["pedido"]["motor"] not in _ARCHIVED_REEL_DATA,"Motor bloqueado após QA técnico")
 r=x["pedido"];p=x["peca"];m=r["motor"];op=x["operacao"]
 blocked=m in PROPOSALS or (op=="check" and m!="toon-pov")
 y={**r,"envelope_schema":2,"operacao":op,"sha256_peca_canonica":digest(canonical(p)),"estado":"blocked_adapter" if blocked else "validating","publicacao":False,"qa_artistico":"PENDENTE","audio":"aguarda_voz_privada","render_interval":None}
 if "origem_sha256" in x:y["origem_sha256_declarado"]=x["origem_sha256"]
 if m in PROPOSALS:
  y.update(frames=p["total_frames"],fps=p["fps"],originalidade="PENDENTE_ADAPTADOR")
  y["motivo"]="Proposta textual válida, adaptador/piloto e QA visual pendentes; sem exportação"
  if op in ("piloto","piloto-revisao-60"):
   _,interval,made=pilot_inputs(x)
   y.pop("motivo",None)
   y.update(estado="pilot_ready",frames_peca=p["total_frames"],frames=interval["frames"],render_interval=interval,
            plano_id=x["plano_id"],sha256_intervalo_canonico=made["sha256_intervalo_canonico"],segments=made["segments"],
            originalidade="GATE_ADAPTADOR_EXISTENTE_QA_HUMANO_PENDENTE")
   if op=="piloto-revisao-60":y.update(estado="revision_ready_60",source_frames=194,source_fps=30,frames=388,fps=60)
 elif blocked:y["motivo"]="Motor já tem rota própria; integração do executor único ainda pendente"
 return y
def stage(x,root,out):
 require(x["pedido"]["motor"] not in _ARCHIVED_REEL_DATA,"Motor bloqueado após QA técnico")
 for mod,slug in ((stat,'stat-reveal'),(quote,'kinetic-quote'),(ascii_route,'ascii-art'),(dot_matrix,'dot-matrix-art'),(cyber_hud,'cyber-hud'),(ui_launch,'ui-launch'),(glitch,'glitch-cut'),(aurora,'aurora-glass'),(glow,'glow-particles')):
  if x["pedido"]["motor"]==mod.MOTOR:
   return mod.stage(x,root/"engines/reel"/(slug+"-gateway")/"pinned",out)
 if x["pedido"]["motor"]==logo.MOTOR:
  return logo.stage(x,root/"engines/reel/logo-reveal-gateway/pinned",out)
 if x["pedido"]["motor"] in REEL_DATA:
  return REEL_DATA[x["pedido"]["motor"]].stage(x,root,out)
 rec=receipt(x);r=x["pedido"];m=r["motor"];op=x["operacao"]
 if m in PROPOSALS:
  if op in ("piloto","piloto-revisao-60"):
   internal,interval,_=pilot_inputs(x)
   dest=out.parent/"gateway-pilot";dest.mkdir(exist_ok=False)
   (dest/"envelope.json").write_bytes(canonical(internal))
   (dest/"intervalo.json").write_bytes(canonical(interval))
  return rec
 if op=="check-regressao":
  actual=root/"engines/toon-pov/nz/torre.json"
  require(json.loads(actual.read_text())==x["peca"],"Regressão exige peça existente byte-semântica")
  rec.update(validate_request(root,r),estado="validated",originalidade="REGRESSAO_HISTORICA_NAO_INEDITA",sha256_peca=digest(actual.read_bytes()))
  return rec
 with tempfile.TemporaryDirectory() as t:
  d=Path(t);env=d/"envelope.json";env.write_bytes(canonical({"schema":1,"destino":x["destino"],"pedido":r,"peca":x["peca"]}))
  p=stage_mail(env,d/"stage",root)
  rec.update(p)
  if rec["estado"]!="blocked_adapter":
   rec["estado"]="validated"
  # No queues are committed; only runner-local staging. Existing scripts retain native checks.
  if m=="toon-pov" and op in ("check","render"):
   dest=root/p["diretorio"]/(r["peca"]+".json")
   require(not dest.exists(),"Peça existente")
   shutil.copyfile(d/"stage"/(r["peca"]+".json"),dest)
   rec.update(validate_request(root,r))
  if m in {"toonshorts-roundfolk","corpo-por-dentro"} and op=="render":
   # Staging is ephemeral and is repeated on each isolated native runner.
   dest=root/p["diretorio"]/(r["peca"]+".json")
   require(not dest.exists() and not dest.is_symlink(),"Peça existente")
   shutil.copyfile(d/"stage"/(r["peca"]+".json"),dest)
   queue=root/p["fila"]
   require(not queue.is_symlink() and queue.resolve().is_relative_to(root.resolve()),"Fila inválida")
   shutil.copyfile(d/"stage"/"request.json",queue)
   rec["estado"]="native_ready"
 return rec
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument("--normalize",type=Path);ap.add_argument("--id");ap.add_argument("--slug");ap.add_argument("--before");ap.add_argument("--only-motor",choices=sorted(REEL_DATA));ap.add_argument("--unified",action="store_true");ap.add_argument("--out",type=Path,default=Path("gateway-out"));a=ap.parse_args()
 if a.unified and (a.only_motor is not None or a.normalize):ap.error("--unified is exclusive")
 if a.normalize:
  print(canonical(normalize_proposal(a.normalize.read_bytes(),a.id,a.slug)).decode(),end="");return
 out=a.out;out.mkdir(parents=True,exist_ok=True);target=out/"receipt.json"
 try:
  import os
  require(os.environ.get("GITHUB_RUN_ATTEMPT","1")=="1","Reexecução automática bloqueada; consultar recibo original")
  # Only the first parent can be the GitHub push's previous head. No batched pushes.
  parent=subprocess.check_output(["git","rev-parse","HEAD^"],text=True).strip()
  require(a.before==parent,"Push deve conter exatamente um commit")
  diff=subprocess.check_output(["git","diff","--name-status","--no-renames",parent,"HEAD"],text=True)
  file=changed_request(diff);p=ROOT/file;require(p.is_file() and not p.is_symlink() and p.stat().st_size<=272*1024,"JSON regular de até 272 KiB obrigatório")
  raw=p.read_bytes()
  def past_records():
   for path in sorted(p.parent.glob("*.json")):
    if path==p:continue
    try:
     raw=path.read_bytes() if path.is_file() and not path.is_symlink() and path.stat().st_size<=272*1024 else None
    except OSError:raw=None
    yield path.stem,raw
  previous,invalid_history=parse_history(past_records())
  x=resolve_request(raw,previous);require(p.stem==x["pedido"]["id"],"Nome do arquivo deve coincidir com ID")
  require(a.only_motor is None or x["pedido"]["motor"]==a.only_motor,"Motor fora da rota isolada")
  if a.unified:
   from nz_geo_unified import admit
   admit(x)
  history_gate(x,previous)
  # Existing native originality also compares the previously submitted gateway pieces.
  m=x["pedido"]["motor"]
  if m in {"toon-pov","toonshorts-roundfolk"} and x["operacao"]!="check-regressao":
   original=runpy.run_path(str(ROOT/"pipeline/scripts/nz_originalidade.py"))
   refs=[y["peca"] for y in previous if y["pedido"]["motor"]==m and y["pedido"]["peca"]!=x["pedido"]["peca"] and y["operacao"]!="check-regressao"]
   if refs:require(not original["comparar"](x["peca"],refs)["alertas"],"Revisar originalidade no histórico da entrada única")
  rec=stage(x,ROOT,out);rec.update(request_sha256=digest(p.read_bytes()),git_commit=subprocess.check_output(["git","rev-parse","HEAD"],text=True).strip(),history_entries=len(previous),invalid_history_entries=invalid_history)
  from nz_geo_edicao import write_edit_kit
  write_edit_kit(out,x,rec)
  target.write_bytes(canonical(rec))
  print("Estado:",rec["estado"],"; motor:",m,"; QA artístico: PENDENTE")
 except (ValueError, OSError, TypeError, KeyError, IndexError, AttributeError, subprocess.CalledProcessError, RecursionError):
  # Never echo untrusted payload or detected secrets to public logs/artifacts.
  target.write_bytes(canonical({"estado":"failed_validation","publicacao":False,"qa_artistico":"PENDENTE","motivo":"Contrato, histórico ou segurança rejeitou o pedido. Revisar localmente."}))
  raise SystemExit(1)
if __name__=="__main__":main()
