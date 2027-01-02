from pathlib import Path
import json,math,re
import nz_shape_morph_fixture as M
p=Path('gateway-out/receipt.json');r=json.loads(p.read_bytes());q=r['check_nativo_estados'];b=r['check_nativo_browser']
M.require(r['estado']=='state_checked' and r['operacao']=='check' and r['motor']==M.MOTOR and r['render_executado'] is False and r['publicacao'] is False and r['qa_artistico']=='PENDENTE')
M.require(r['kit_lock']=='PASS' and r['kit_checkout'] is True and q['samples']==576 and q['boundary_cases']==6 and len(q['cases'])==6)
M.require({(c['trilha'],c['paleta']) for c in q['cases']}=={(t,p) for t in M.TRAILS for p in M.PALETTES})
for c in q['cases']:M.require(c['frames']==576 and c['moving']==575 and c['reverse']==576 and c['intersections']==0 and c['vertices']==160 and 0<=c['maxAreaError']<1e-8 and .005<c['minGap'] and 0<c['maxStep']<12 and 38<=c['minx']<=c['maxx']<=682 and 190<=c['miny']<=c['maxy']<=910)
for k,v in (('samples',576),('unique',576),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10)):M.require(type(b.get(k)) is int and b[k]==v)
M.require(type(b.get('geometry_changed')) is int and 550<=b['geometry_changed']<=575 and b['canvas_readback_context'] is True and type(b['canvas_contexts'])is int and b['canvas_contexts']>=1 and re.fullmatch('[0-9a-f]{64}',b['source_frame_list_sha256']))
for k,field in [('config_sha256','config_sha256'),('origin_sha256','origem_sha256_declarado'),('source_sha256','sha256_fonte_adaptada'),('context_sha256','context_sha256'),('index_sha256','index_sha256')]:M.require(q[k]==b[k]==r[field] and re.fullmatch('[0-9a-f]{64}',r[field]))
r.update(estado='checked',check_nativo=True)
p.write_bytes(M.canonical(r));print('Native check PASS; not export, not production integration.')
