"""Closed 35-Reel-route candidate dispatch for the unified public-review gateway.
No renderer, network call or client-supplied executable. Python adapters remain authoritative.
"""
import argparse
import json
import math
import re
import os
from pathlib import Path
from types import MappingProxyType
from dataclasses import dataclass

@dataclass(frozen=True)
class Route:
    style: str
    fixture: str
    stage: str
    ready: str
    check_script: str = ""
    render_script: str = ""

ROUTES = MappingProxyType({
    'reel-skills-bar-race': Route('data-and-charts/bar-race', 'nz_bar_race_fixture.py', 'bar-race-stage', 'bar_ready'),
    'reel-skills-line-graph': Route('data-and-charts/line-graph', 'nz_line_graph_fixture.py', 'line-graph-stage', 'line_ready'),
    'reel-skills-timeline-rail': Route('data-and-charts/timeline-rail', 'nz_timeline_rail_fixture.py', 'timeline-rail-stage', 'timeline_ready'),
    'reel-skills-versus': Route('data-and-charts/versus', 'nz_versus_fixture.py', 'versus-stage', 'versus_ready'),
    'reel-skills-code-live-split': Route('pixel-dot-ascii/code-live-split', 'nz_code_live_fixture.py', 'code-live-stage', 'code_live_ready'),
    'reel-skills-kinetic-black': Route('data-and-charts/kinetic-black', 'nz_kinetic_black_fixture.py', 'kinetic-black-stage', 'kinetic_ready'),
    'reel-skills-map-route': Route('data-and-charts/map-route', 'nz_map_route_fixture.py', 'map-route-stage', 'map_route_ready'),
    'reel-skills-logo-reveal': Route('ui-type-abstract/logo-reveal','nz_logo_reveal_fixture.py','logo-reveal-stage','logo_ready'),
    'reel-skills-stat-reveal': Route('data-and-charts/stat-reveal','nz_stat_reveal_fixture.py','stat-reveal-stage','stat_reveal_ready','scripts/nz_stat_office_check.sh','scripts/nz_stat_office_render.sh'),
    'reel-skills-kinetic-quote': Route('ui-type-abstract/kinetic-quote','nz_kinetic_quote_fixture.py','kinetic-quote-stage','kinetic_quote_ready','scripts/nz_kinetic_quote_office_check.sh','scripts/nz_kinetic_quote_office_render.sh'),
    'reel-skills-ascii-art': Route('pixel-dot-ascii/ascii-art','nz_ascii_fixture.py','ascii-art-stage','ascii_ready','scripts/nz_ascii_office_check.sh','scripts/nz_ascii_office_render.sh'),
    'reel-skills-math-manim': Route('data-and-charts/math-manim','nz_math_manim_fixture.py','math-manim-stage','math_manim_ready'),
    'reel-skills-shape-morph': Route('flat-and-sticker/shape-morph','nz_shape_morph_fixture.py','shape-morph-stage','shape_morph_ready'),
    'reel-skills-dot-matrix-art': Route('pixel-dot-ascii/dot-matrix-art','nz_dot_matrix_fixture.py','dot-matrix-art-stage','dot_matrix_ready','scripts/nz_dot_matrix_office_check.sh','scripts/nz_dot_matrix_office_render.sh'),
    'reel-skills-cyber-hud': Route('ui-type-abstract/cyber-hud','nz_cyber_hud_fixture.py','cyber-hud-stage','cyber_hud_ready','scripts/nz_cyber_hud_office_check.sh','scripts/nz_cyber_hud_office_render.sh'),
    'reel-skills-probability-physics': Route('data-and-charts/probability-physics','nz_probability_physics_fixture.py','probability-physics-stage','probability_physics_ready'),
    'reel-skills-flat-vector': Route('flat-and-sticker/flat-vector','nz_flat_fish_fixture.py','flat-fish-stage','flat_fish_ready'),
    'reel-skills-ui-launch': Route('ui-type-abstract/ui-launch','nz_ui_launch_fixture.py','ui-launch-stage','ui_launch_ready','scripts/nz_ui_launch_office_check.sh','scripts/nz_ui_launch_office_render.sh'),
    'reel-skills-glitch-cut': Route('ui-type-abstract/glitch-cut','nz_glitch_cut_fixture.py','glitch-cut-stage','glitch_ready','scripts/nz_glitch_cut_office_check.sh','scripts/nz_glitch_cut_office_render.sh'),
    'reel-skills-aurora-glass': Route('ui-type-abstract/aurora-glass','nz_aurora_glass_fixture.py','aurora-glass-stage','aurora_glass_ready','scripts/nz_aurora_office_check.sh','scripts/nz_aurora_office_render.sh'),
    'reel-skills-glow-particles': Route('ui-type-abstract/glow-particles','nz_glow_particles_fixture.py','glow-particles-stage','glow_particles_ready','scripts/nz_glow_particles_office_check.sh','scripts/nz_glow_particles_office_render.sh'),
    'reel-skills-sticker-explainer': Route('flat-and-sticker/sticker-explainer','nz_sticker_fixture.py','sticker-explainer-stage','sticker_ready'),
    'reel-skills-liquid-motion': Route('ui-type-abstract/liquid-motion','nz_liquid_motion_fixture.py','liquid-motion-stage','liquid_motion_ready'),
    'reel-skills-single-line-art': Route('paper-and-print/single-line-art','nz_single_line_fixture.py','single-line-stage','single_line_ready'),
    'reel-skills-cartoon-explainer': Route('flat-and-sticker/cartoon-explainer','nz_cartoon_explainer_fixture.py','cartoon-explainer-stage','cartoon_explainer_ready'),
    'reel-skills-audio-viz': Route('ui-type-abstract/audio-viz','nz_audio_viz_fixture.py','audio-viz-stage','audio_viz_ready'),
    'reel-skills-stickman': Route('flat-and-sticker/stickman','nz_stickman_fixture.py','stickman-stage','stickman_ready'),
    'reel-skills-boil-line': Route('paper-and-print/boil-line','nz_boil_line_fixture.py','boil-line-stage','boil_line_ready'),
    'reel-skills-miniature-room': Route('3d-and-cinematic/miniature-room','nz_miniature_room_fixture.py','miniature-room-stage','miniature_room_ready','scripts/nz_miniature_room_office_check.sh','scripts/nz_miniature_room_office_render.sh'),
    'reel-skills-pixel-diorama': Route('game-and-retro/pixel-diorama','nz_pixel_diorama_fixture.py','pixel-diorama-stage','pixel_diorama_ready','scripts/nz_pixel_diorama_office_check.sh','scripts/nz_pixel_diorama_office_render.sh'),
    'reel-skills-data-3d': Route('data-and-charts/data-3d','nz_data3d_fixture.py','data-3d-stage','data_3d_ready','scripts/nz_data3d_office_check.sh','scripts/nz_data3d_office_render.sh'),
    'reel-skills-low-poly-city': Route('game-and-retro/low-poly-city','nz_low_poly_city_fixture.py','low-poly-city-stage','low_poly_city_ready','scripts/nz_low_poly_city_office_check.sh','scripts/nz_low_poly_city_office_render.sh'),
    'reel-skills-variety-captions': Route('flat-and-sticker/variety-captions','nz_variety_captions_fixture.py','variety-captions-stage','variety_captions_ready'),
    'reel-skills-collage-annotated': Route('paper-and-print/collage-annotated','nz_collage_annotated_fixture.py','collage-annotated-stage','collage_annotated_ready'),
    'reel-skills-chalkboard': Route('paper-and-print/chalkboard','nz_chalkboard_fixture.py','chalkboard-stage','chalkboard_ready'),
    'reel-skills-blueprint': Route('paper-and-print/blueprint','nz_blueprint_fixture.py','blueprint-stage','blueprint_ready'),
    'reel-skills-glossy-space': Route('3d-and-cinematic/glossy-space','nz_glossy_fixture.py','glossy-space-stage','glossy_space_ready'),
    'reel-skills-hero-object-doc': Route('3d-and-cinematic/hero-object-doc','nz_hero_object_fixture.py','hero-object-stage','hero_object_ready'),
    'reel-skills-landing-replay': Route('3d-and-cinematic/landing-replay','nz_landing_replay_fixture.py','landing-replay-stage','landing_replay_ready'),
    'reel-skills-pixel-science-3d': Route('pixel-dot-ascii/pixel-science-3d','nz_pixel_science_3d_fixture.py','pixel-science-3d-stage','pixel_science_3d_ready','scripts/nz_pixel_science_3d_office_check.sh','scripts/nz_pixel_science_3d_office_render.sh'),
    'reel-skills-cutaway-xray': Route('3d-and-cinematic/cutaway-xray','nz_cutaway_xray_fixture.py','cutaway-xray-stage','cutaway_xray_ready','scripts/nz_cutaway_xray_office_check.sh','scripts/nz_cutaway_xray_office_render.sh'),
    'reel-skills-liminal-horror': Route('3d-and-cinematic/liminal-horror','nz_liminal_fixture.py','liminal-neutral-stage','liminal_neutral_ready','scripts/nz_liminal_office_check.sh','scripts/nz_liminal_office_render.sh'),
    'reel-skills-lego-brick': Route('game-and-retro/lego-brick','nz_lego_brick_fixture.py','lego-brick-stage','lego_brick_ready'),
    'reel-skills-billboard-2-5d': Route('3d-and-cinematic/billboard-2-5d','nz_billboard_fixture.py','billboard-stage','billboard_ready'),
})
KINETIC='reel-skills-kinetic-black'
MAP_ROUTE='reel-skills-map-route'
LOGO='reel-skills-logo-reveal'
MATH='reel-skills-math-manim'
MORPH='reel-skills-shape-morph'
STAT='reel-skills-stat-reveal'
QUOTE='reel-skills-kinetic-quote'
ASCII='reel-skills-ascii-art'
DOT="reel-skills-dot-matrix-art"
CYBER="reel-skills-cyber-hud"
PROB="reel-skills-probability-physics"
FISH="reel-skills-flat-vector"
UI='reel-skills-ui-launch'
GLITCH='reel-skills-glitch-cut'
AURORA='reel-skills-aurora-glass'
GLOW='reel-skills-glow-particles'
STICKER='reel-skills-sticker-explainer'
ISO='reel-skills-isometric-2-5d'
LIQUID='reel-skills-liquid-motion'
PIXEL16='reel-skills-pixel-16bit'
SINGLE_LINE='reel-skills-single-line-art'
CARTOON='reel-skills-cartoon-explainer'
BLUEPRINT='reel-skills-blueprint'
CHALK='reel-skills-chalkboard'
COLLAGE='reel-skills-collage-annotated'
VARIETY='reel-skills-variety-captions'
CITY='reel-skills-low-poly-city'
DATA3D='reel-skills-data-3d'
LEGO_BRICK='reel-skills-lego-brick'
LIMINAL='reel-skills-liminal-horror'
CUTAWAY_XRAY='reel-skills-cutaway-xray'
PIXEL_SCIENCE_3D='reel-skills-pixel-science-3d'
HERO_OBJECT='reel-skills-hero-object-doc'
LANDING_REPLAY='reel-skills-landing-replay'
GLOSSY='reel-skills-glossy-space'
BILLBOARD='reel-skills-billboard-2-5d'
PIXEL_DIORAMA='reel-skills-pixel-diorama'
MINIATURE_ROOM='reel-skills-miniature-room'
BOIL='reel-skills-boil-line'
STICKMAN='reel-skills-stickman'
AUDIO_VIZ='reel-skills-audio-viz'
MANUAL=(STAT,QUOTE,ASCII,DOT,CYBER,UI,GLITCH,AURORA,GLOW)
def frames_for(motor):
    return 480 if motor==HERO_OBJECT else 600 if motor==MINIATURE_ROOM else 360 if motor==AUDIO_VIZ else 660 if motor==PIXEL16 else 570 if motor==PROB else 540 if motor in (LANDING_REPLAY,PIXEL_SCIENCE_3D,GLOSSY,CUTAWAY_XRAY,LIMINAL,BILLBOARD,LEGO_BRICK,PIXEL_DIORAMA,DATA3D,CITY,CHALK,STICKMAN,LIQUID,ISO,KINETIC,LOGO,ASCII,DOT,CYBER,UI,GLITCH,AURORA,GLOW) else 576

OPS = frozenset(('validar', 'check', 'render'))
PIN = 'abb8f8b0849714fe220bf7a8c49b4e00b6e96079'

def require(ok, message='Unified gateway contract rejected'):
    if not ok:
        raise ValueError(message)

def admit(x):
    """Applied after existing strict decode and before history/staging. No new engine by inheritance."""
    require(type(x) is dict and type(x.get('pedido')) is dict)
    r=x['pedido']
    require(type(r.get('motor')) is str and r['motor'] in ROUTES, 'Motor not allowed in unified gateway')
    require(type(x.get('operacao')) is str and x['operacao'] in OPS)
    require(x.get('schema') == 2 and x.get('destino') == 'github-public-review'
            and r.get('modo') == 'prova')
    return x

def receipt_route(r):
    require(type(r) is dict and type(r.get('motor')) is str and r['motor'] in ROUTES)
    require(type(r.get('operacao')) is str and r['operacao'] in OPS)
    require(r.get('envelope_schema') == 2 and r.get('modo') == 'prova'
            and r.get('frames') == frames_for(r['motor']) and r.get('fps') == 60 and r.get('layout') == [720,1280]
            and r.get('publicacao') is False and r.get('qa_artistico') == 'PENDENTE'
            and r.get('render_executado') is False and r.get('audio') == 'mudo'
            and r.get('source_pin') == PIN)
    if r['motor'] in (KINETIC,LOGO,MATH,MORPH,PROB,FISH,STICKER,LIQUID,SINGLE_LINE,CARTOON,BLUEPRINT,BOIL,STICKMAN,AUDIO_VIZ,CHALK,VARIETY,CITY,DATA3D,PIXEL_DIORAMA,COLLAGE,LEGO_BRICK,BILLBOARD,MINIATURE_ROOM,LIMINAL,CUTAWAY_XRAY,GLOSSY,PIXEL_SCIENCE_3D,HERO_OBJECT,LANDING_REPLAY,*MANUAL):
        require(type(r['frames']) is int and r.get('render_interval')==({'start_frame':0,'frames':frames_for(r['motor']),'shot_id':None} if r['operacao']=='render' else None))
    return ROUTES[r['motor']]

def dispatch(r):
    route=receipt_route(r)
    native=r['operacao'] in ('check','render')
    if native and r['motor']==LIMINAL:
        import nz_liminal_fixture as liminal
        liminal.authorize_dispatch(r)
    require(r.get('estado') == (route.ready if native else 'validated'))
    # Values are constants or closed enums, never client's free text, a path, or shell syntax.
    env={'NZ_NATIVE': '1' if native else '0', 'NZ_MOTOR': r['motor'],
            'NZ_OPERATION': r['operacao'], 'NZ_STYLE': route.style,
            'NZ_FIXTURE': route.fixture, 'NZ_STAGE': route.stage}
    if route.check_script: env.update(NZ_CHECK_SCRIPT=route.check_script,NZ_RENDER_SCRIPT=route.render_script)
    return env

def native_evidence(r):
    receipt_route(r)
    checks=r.get('check_nativo_estados')
    require(r.get('kit_lock') == 'PASS' and r.get('kit_checkout') is True
            and type(checks) is dict and type(checks.get('samples')) is int and checks['samples']==frames_for(r['motor']))
    if r['motor']==LIMINAL:
        import nz_liminal_fixture as liminal
        liminal.native_evidence(r)
        return
    if r['motor']==CARTOON:
        import nz_cartoon_explainer_fixture as c
        c.verify_evidence_files(r)
    if r['motor']==AUDIO_VIZ:
        import nz_audio_viz_fixture as audio_viz
        audio_viz.native_evidence(r)
    if r['motor']==STICKMAN:
        import nz_stickman_fixture as stickman
        stickman.native_evidence(r)
    if r['motor']==BOIL:
        import nz_boil_line_fixture as boil
        boil.native_evidence(r)
    if r['motor']==GLOSSY:
        import nz_glossy_fixture as glossy
        glossy.native_evidence(r)
    if r['motor']==HERO_OBJECT:
        import nz_hero_object_fixture as hero
        hero.native_evidence(r)
    if r['motor']==LANDING_REPLAY:
        import nz_landing_replay_fixture as landing_replay
        landing_replay.native_evidence(r)
    if r['motor']==PIXEL_SCIENCE_3D:
        import nz_pixel_science_3d_fixture as pixel_science_3d
        pixel_science_3d.native_evidence(r)
    if r['motor']==CUTAWAY_XRAY:
        import nz_cutaway_xray_fixture as cutaway_xray
        cutaway_xray.native_evidence(r)
    if r['motor']==MINIATURE_ROOM:
        import nz_miniature_room_fixture as miniature_room
        miniature_room.native_evidence(r)
    if r['motor']==PIXEL_DIORAMA:
        import nz_pixel_diorama_fixture as pixel_diorama
        pixel_diorama.native_evidence(r)
    if r['motor']==LEGO_BRICK:
        import nz_lego_brick_fixture as lego_brick
        lego_brick.native_evidence(r)
    if r['motor']==BILLBOARD:
        import nz_billboard_fixture as billboard
        billboard.native_evidence(r)
    if r['motor']==DATA3D:
        import nz_data3d_fixture as data3d
        data3d.native_evidence(r)
    if r['motor']==CITY:
        import nz_low_poly_city_fixture as city
        city.native_evidence(r)
    if r['motor']==VARIETY:
        import nz_variety_captions_fixture as variety
        variety.native_evidence(r)
    if r['motor']==COLLAGE:
        import nz_collage_annotated_fixture as collage
        collage.native_evidence(r)
    if r['motor']==CHALK:
        import nz_chalkboard_fixture as chalk
        chalk.native_evidence(r)
    if r['motor']==BLUEPRINT:
        import nz_blueprint_fixture as blueprint
        blueprint.native_evidence(r)
    if r['motor']==LIQUID:
        cases=checks.get('cases');require(type(cases) is list and len(cases)==2 and checks.get('boundary_cases')==2)
        require({c.get('sequencia') for c in cases}=={'fita-arqueada','fita-diagonal'})
        def num(v):return type(v) in (int,float) and math.isfinite(v)
        def hx(v):return type(v) is str and re.fullmatch(r'[0-9a-f]{64}',v)
        def contacts(v):return type(v) is list and len(v)==4 and all(type(i) is int for i in v) and v[:3]==[5,1,1] and v[3]>=4
        def bounds(v):return type(v) is list and len(v)==4 and all(num(i) for i in v) and -3.35<v[0]<=v[2]<3.35 and -3.6<v[1]<=v[3]<4.15
        def travel(v):return type(v) is list and len(v)==9 and all(num(i) and i>.35 for i in v)
        for c in cases:
            require(all(type(c.get(k)) is int and c[k]==540 for k in ('frames','unique','reverse')))
            require(all(num(c.get(k)) for k in ('maxErr','maxStep','minR','maxR','minWidth')))
            require(0<=c['maxErr']<.03 and 0<c['maxStep']<.25 and .55<c['minR']<=c['maxR']<1.10 and c['minWidth']>3)
            require(travel(c.get('travel')) and contacts(c.get('contacts')) and bounds(c.get('bounds')) and hx(c.get('state_sha256')) and hx(c.get('geometry_sha256')))
        require(len({c['state_sha256'] for c in cases})==len({c['geometry_sha256'] for c in cases})==2)
        selected=[c for c in cases if c['sequencia']==r['parametros_normalizados']['sequencia']]
        require(len(selected)==1 and checks.get('selected')==selected[0])
        b=r.get('check_nativo_browser')
        require(type(b) is dict and all(type(b.get(k)) is int and b[k]==v for k,v in (('samples',540),('unique_seeks',8),('exact_rounds',2),('warmup_frames',16))) and b.get('deterministic') is True)
        require(b.get('state_sha256')==selected[0]['state_sha256'] and b.get('geometry_sha256')==selected[0]['geometry_sha256'] and hx(b.get('raw_evidence_sha256')))
        p=b.get('physical');require(type(p) is dict and all(type(p.get(k)) is int and p[k]==v for k,v in (('poses',540),('fps',60),('unique_seeks',8),('exact_rounds',2),('warmup_frames',16))) and p.get('deterministic') is True)
        require(num(p.get('camera_error')) and p['camera_error']==0 and num(p.get('uniform_error')) and 0<=p['uniform_error']<=1e-8 and num(p.get('max_audit_volume_error')) and 0<=p['max_audit_volume_error']<.03 and num(p.get('max_world_step')) and 0<p['max_world_step']<.25)
        require(travel(p.get('world_travel_per_second')) and contacts(p.get('contact_components')) and bounds(p.get('world_bounds')))
        v=p.get('radius_range');require(type(v) is list and len(v)==2 and all(num(i) for i in v) and .55<v[0]<=v[1]<1.1)
        require(num(p.get('min_shape_width')) and p['min_shape_width']>3 and p.get('source_raster')==[360,640])
        z=b.get('roi');require(type(z) is dict and z.get('roi')==[12,40,156,232] and type(z.get('samples')) is int and z['samples']==19 and type(z.get('deltas')) is list and len(z['deltas'])==18 and all(num(v) and v>=0 for v in z['deltas']))
        import statistics
        require(num(z.get('median')) and z['median']>=.25 and abs(z['median']-statistics.median(z['deltas']))<1e-8 and num(z.get('tail_median')) and z['tail_median']>=.30 and abs(z['tail_median']-statistics.median(z['deltas'][-2:]))<1e-8)
        for k,field in (('source_sha256','sha256_fonte_adaptada'),('config_sha256','config_sha256'),('origin_sha256','origem_sha256_declarado'),('warmup_sha256','warmup_sha256'),('timeline_sha256','timeline_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')):
            require(hx(r.get(field)) and checks.get(k)==b.get(k)==r[field])
    if r['motor']==STICKER:
        cases=checks.get('cases')
        require(type(cases) is list and len(cases)==3 and checks.get('boundary_cases')==3)
        profiles={'escola':[1,0,2],'lanche':[2,1,0],'atelie':[0,2,1]}
        require({c['perfil'] for c in cases}==set(profiles))
        for c in cases:
            require(all(type(c.get(k)) is int and c[k]==v for k,v in (('frames',576),('reverse',576),('intersections',0),('stored',3))))
            require(type(c.get('moving')) is int and 300<=c['moving']<=575 and type(c.get('closure_frames')) is int and c['closure_frames']>0 and type(c.get('pair_checks')) is int and c['pair_checks']>0)
            require(all(type(c.get(k)) in (int,float) and math.isfinite(c[k]) and c[k]>.1 for k in ('min_bag_bridge','min_bag_tail')))
            require(type(c.get('min_bag_opening')) in (int,float) and math.isfinite(c['min_bag_opening']) and c['min_bag_opening']>.5 and type(c.get('bag_opening_travel')) in (int,float) and math.isfinite(c['bag_opening_travel']) and c['bag_opening_travel']>50)
            require(c.get('stored_order')==profiles[c['perfil']] and type(c.get('max_step')) in (int,float) and math.isfinite(c['max_step']) and 0<=c['max_step']<=11)
            require(type(c.get('state_sha256')) is str and re.fullmatch(r'[0-9a-f]{64}',c['state_sha256']))
        selected=[c for c in cases if c['perfil']==r['parametros_normalizados']['perfil']]
        b=r.get('check_nativo_browser')
        require(len(selected)==1 and type(b) is dict and all(type(b.get(k)) is int and b[k]==v for k,v in (('samples',576),('unique',576),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10))))
        require(type(b.get('geometry_changed')) is int and 300<=b['geometry_changed']<=575 and type(b.get('physical_changed')) is int and type(b.get('physical_samples')) is int and 300<=b['physical_changed']<=b['physical_samples']<=575 and b['physical_samples']==selected[0]['moving'])
        require(b.get('canvas_readback_context') is True and type(b.get('canvas_contexts')) is int and b['canvas_contexts']>0 and type(b.get('source_frame_list_sha256')) is str and re.fullmatch(r'[0-9a-f]{64}',b['source_frame_list_sha256']))
        for k,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256'),('brief_js_sha256','brief_js_sha256')):
            require(type(r.get(field)) is str and re.fullmatch(r'[0-9a-f]{64}',r[field]) and checks.get(k)==b.get(k)==r[field])
    if r['motor']==MORPH:
        import nz_shape_morph_fixture as m
        cases=checks.get('cases')
        require(type(cases) is list and len(cases)==6 and checks.get('boundary_cases')==6)
        require({(c['trilha'],c['paleta']) for c in cases}=={(t,p) for t in m.TRAILS for p in m.PALETTES})
        for c in cases:
            require(all(type(c.get(k)) is int and c[k]==v for k,v in (('frames',576),('moving',575),('reverse',576),('intersections',0),('vertices',160))))
            require(all(type(c.get(k)) in (int,float) and math.isfinite(c[k]) for k in ('maxAreaError','minGap','maxStep','minx','maxx','miny','maxy')))
            require(0<=c['maxAreaError']<1e-8 and .005<c['minGap'] and 0<c['maxStep']<12 and 38<=c['minx']<=c['maxx']<=682 and 190<=c['miny']<=c['maxy']<=910)
        browser=r.get('check_nativo_browser')
        require(type(browser) is dict and all(type(browser.get(k)) is int and browser[k]==v for k,v in (('samples',576),('unique',576),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10))))
        require(type(browser.get('geometry_changed')) is int and 550<=browser['geometry_changed']<=575)
        require(browser.get('canvas_readback_context') is True and type(browser.get('canvas_contexts')) is int and browser['canvas_contexts']==3)
        require(type(browser.get('source_frame_list_sha256')) is str and re.fullmatch(r'[0-9a-f]{64}',browser['source_frame_list_sha256']))
        require(r.get('helpers_sha256')==m.HELPERS_SHA and r.get('sha256_fonte_historica')==m.SOURCE_SHA)
        for key,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256')):
            require(type(r.get(field)) is str and re.fullmatch(r'[0-9a-f]{64}',r[field]) and checks.get(key)==browser.get(key)==r[field])
    if r['motor']==PIXEL16:
        import nz_pixel16_fixture as p
        def hx(v):return type(v) is str and re.fullmatch(r'[0-9a-f]{64}',v)
        cases=checks.get('cases')
        require(type(cases) is list and len(cases)==3 and type(checks.get('boundary_cases')) is int and checks['boundary_cases']==3 and {c['trajeto'] for c in cases}==set(p.PRESETS))
        for c in cases:
            require(all(type(c.get(k)) is int and c[k]==v for k,v in (('samples',660),('reverse',660),('state_unique',660),('wet_planted',0))))
            require(type(c.get('contacts')) is int and c['contacts']>=660 and type(c.get('carry_contacts')) is int and c['carry_contacts']>80 and type(c.get('pixel_draws')) is int and c['pixel_draws']>66000)
            require(all(type(c.get(k)) in (int,float) and math.isfinite(c[k]) for k in ('max_step','max_transition')) and 0<c['max_step']<=3 and 0<=c['max_transition']<.12)
            require(hx(c.get('state_sha256')) and hx(c.get('trajectory_sha256')))
            require(all(type(c.get(k)) is int and c[k]==p.PRESETS[c['trajeto']][k] for k in ('start_x','lamp_x','post_x')))
        require(len({c['trajectory_sha256'] for c in cases})==3)
        selected=checks.get('selected');require(type(selected) is dict and selected in cases and r.get('parametros_normalizados')=={'trajeto':selected['trajeto']})
        b=r.get('check_nativo_browser')
        require(type(b) is dict and all(type(b.get(k)) is int and b[k]==v for k,v in (('samples',660),('unique',660),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10),('pixel_grid_checks',10),('pixel_grid_blocks',302400))))
        require(type(b.get('geometry_changed')) is int and 300<=b['geometry_changed']<=659 and type(b.get('max_static_frames')) is int and 0<=b['max_static_frames']<=30)
        require(b.get('state_sha256')==selected['state_sha256'] and hx(b.get('native_states_sha256')) and hx(b.get('source_frame_list_sha256')))
        require(b.get('canvas_readback_context') is True and b.get('chrome_backend') in ('swiftshader','default-angle') and type(b.get('chrome_product')) is str)
        require(r.get('helpers_sha256')==p.HELPERS_SHA and r.get('sha256_fonte_historica')==p.SOURCE_SHA and r.get('source_blob')==p.SOURCE_BLOB)
        for k,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')):
            require(hx(r.get(field)) and checks.get(k)==b.get(k)==r[field])
    if r['motor']==SINGLE_LINE:
        import nz_single_line_fixture as sl
        sl.native_evidence(r)
    if r['motor']==FISH:
        import nz_flat_fish_fixture as f
        cases=checks.get('cases')
        require(type(cases) is list and len(cases)==3 and checks.get('boundary_cases')==3)
        require({c['trajeto'] for c in cases}==set(f.TRACKS))
        for c in cases:
            require(type(c.get('states')) is int and c['states']==576 and type(c.get('reverse')) is int and c['reverse']==576)
            require(all(type(c.get(k)) in (int,float) and math.isfinite(c[k]) for k in ('minX','maxX','minY','maxY','maxStep')))
            require(20<=c['minX']<=c['maxX']<=700 and 680<=c['minY']<=c['maxY']<=1000 and 0<c['maxStep']<2)
        b=r.get('check_nativo_browser')
        require(type(b) is dict and all(type(b.get(k)) is int and b[k]==v for k,v in (('samples',576),('unique',576),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10))))
        require(type(b.get('geometry_changed')) is int and 550<=b['geometry_changed']<=575 and b.get('canvas_readback_context') is True)
        require(b.get('chrome_backend') in ('swiftshader','default-angle') and type(b.get('chrome_product')) is str)
        require(type(b.get('source_frame_list_sha256')) is str and re.fullmatch(r'[0-9a-f]{64}',b['source_frame_list_sha256']))
        require(r.get('helpers_sha256')==f.HELPERS_SHA and r.get('sha256_fonte_historica')==f.SOURCE_SHA)
        for k,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256')):
            require(type(r.get(field)) is str and re.fullmatch(r'[0-9a-f]{64}',r[field]) and checks.get(k)==b.get(k)==r[field])
    if r['motor']==PROB:
        import nz_probability_physics_fixture as p
        cases=checks.get('cases');require(type(cases) is list and len(cases)==3 and checks.get('boundary_cases')==3)
        require({c['trajeto'] for c in cases}==set(p.PRESETS))
        for c in cases:
            require(all(type(c.get(k)) is int and c[k]==v for k,v in (('frames',570),('subframes',1140),('unique',570),('reverse',570),('contacts',140))))
            require(type(c.get('checks')) is int and c['checks']>0)
            require(all(type(c.get(k)) in (int,float) and math.isfinite(c[k]) for k in ('minPeg','minPair','maxLeap','maxCamLeap','land')))
            require(c['minPeg']>=17.95 and c['minPair']>=21.9 and 0<c['maxLeap']<12 and 0<c['maxCamLeap']<15 and c['land']<8)
            require(type(c.get('counts')) is list and len(c['counts'])==7 and all(type(x)is int and x>=0 for x in c['counts']) and sum(c['counts'])==20)
            require(all(type(c.get(k)) is str and re.fullmatch(r'[0-9a-f]{64}',c[k]) for k in ('state_sha256','trajectory_sha256')))
        require(len({c['state_sha256'] for c in cases})==len({c['trajectory_sha256'] for c in cases})==3)
        selected=[c for c in cases if c['trajeto']==r['parametros_normalizados']['trajeto']]
        require(len(selected)==1 and selected[0]==checks['selected'])
        b=r.get('check_nativo_browser')
        require(type(b) is dict and all(type(b.get(k)) is int and b[k]==v for k,v in (('samples',570),('unique',570),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10))))
        require(type(b.get('board_changed')) is int and 500<=b['board_changed']<=569 and type(b.get('max_static_frames')) is int and 0<=b['max_static_frames']<=38)
        require(type(b.get('board_lag_min_ratio')) in (int,float) and math.isfinite(b['board_lag_min_ratio']) and .002<b['board_lag_min_ratio']<=1 and b.get('state_sha256')==selected[0]['state_sha256'])
        require(b.get('canvas_readback_context') is True and type(b.get('canvas_contexts')) is int and b['canvas_contexts']>0 and type(b.get('source_frame_list_sha256')) is str and re.fullmatch(r'[0-9a-f]{64}',b['source_frame_list_sha256']))
        for k,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')):
            require(type(r.get(field)) is str and re.fullmatch(r'[0-9a-f]{64}',r[field]) and checks.get(k)==b.get(k)==r[field])
    if r['motor']==MATH:
        require(all(type(checks.get(k)) is int and checks[k]==v for k,v in (('areaChecks',576),('reverseChecks',576),('state_unique',576),('collision',0),('boundary_cases',9))))
        require(type(checks.get('introFrames')) is int and checks['introFrames']==165 and type(checks.get('introDisplacement')) is int and checks['introDisplacement']==120 and type(checks.get('maxIntroStep')) in (int,float) and math.isfinite(checks['maxIntroStep']) and 0<checks['maxIntroStep']<1)
        require(checks.get('endpoint') is True and type(checks.get('maxStep')) in (int,float) and math.isfinite(checks['maxStep']) and 0<checks['maxStep']<8)
        q=r.get('parametros_normalizados')
        require(type(q) is dict and all(type(q.get(k)) is int for k in ('base','altura','inclinacao')))
        require(checks.get('area')==q['base']*q['altura'] and checks.get('wedge')==q['inclinacao']*q['altura']/2)
        browser=r.get('check_nativo_browser')
        require(type(browser) is dict and all(type(browser.get(k)) is int and browser[k]==v for k,v in (('samples',576),('unique',576),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10))))
        require(type(browser.get('geometry_changed')) is int and 240<=browser['geometry_changed']<=300)
        require(type(browser.get('source_frame_list_sha256')) is str and re.fullmatch(r'[0-9a-f]{64}',browser['source_frame_list_sha256']))
        require(browser.get('canvas_readback_context') is True and type(browser.get('canvas_contexts')) is int and browser['canvas_contexts']==3)
        for key,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256')):
            require(type(r.get(field)) is str and re.fullmatch(r'[0-9a-f]{64}',r[field]) and checks.get(key)==browser.get(key)==r[field])
    if r['motor']==LOGO:
        require(all(type(checks.get(k)) is int and checks[k]==540 for k in ('state_unique','reverse_seeks')))
        require(type(checks.get('lag_mean_min')) in (int,float) and math.isfinite(checks['lag_mean_min']) and checks['lag_mean_min']>17 and checks.get('pixel_qa') is False)
        browser=r.get('check_nativo_browser')
        require(type(browser) is dict and all(type(browser.get(k)) is int and browser[k]==v for k,v in (('samples',10),('seek_pass',10),('physical_samples',34))))
        require(type(browser.get('physics_min')) in (int,float) and math.isfinite(browser['physics_min']) and browser['physics_min']>=5)
        require(type(browser.get('raw_evidence_sha256')) is str and re.fullmatch(r'[0-9a-f]{64}',browser['raw_evidence_sha256']))
        for key,field in (('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')):
            require(type(r.get(field)) is str and re.fullmatch(r'[0-9a-f]{64}',r[field]) and browser.get(key)==r[field])
            if key in ('source_sha256','brief_sha256'):require(checks.get(key)==r[field])
    if r['motor'] in MANUAL:
        motor=r['motor']; n=frames_for(motor)
        require(all(type(checks.get(k)) is int and checks[k]==n for k in ('state_unique','reverse_seeks')) and checks.get('pixel_qa') is False)
        browser=r.get('check_nativo_browser')
        require(type(browser) is dict)
        def exact(obj,key,value):require(type(obj.get(key)) is type(value) and obj[key]==value)
        def finite(obj,key):
            value=obj.get(key);require(type(value) in (int,float) and math.isfinite(value));return value
        def hexstr(value):return type(value) is str and re.fullmatch(r'[0-9a-f]{64}',value)
        require(hexstr(browser.get('raw_evidence_sha256')))
        for key,field in (('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')):
            require(hexstr(r.get(field)) and browser.get(key)==r[field])
            if key in ('source_sha256','brief_sha256'):require(checks.get(key)==r[field])
        if motor==STAT:
            require(checks.get('origin_sha256')==r['origem_sha256_declarado']==r['sha256_peca_canonica'])
            for k,v in (('samples',8),('seek_pass',8),('physical_samples',576)):exact(browser,k,v)
            require(type(checks.get('pair_checks')) is int and checks['pair_checks']>0 and finite(checks,'min_axis')>=47 and 0<finite(checks,'max_step')<10 and hexstr(checks.get('state_sha256')))
            require(finite(browser,'physics_min')==checks['min_axis'] and finite(browser,'max_step')==checks['max_step'])
            for b,l in [('pair_checks','pair_checks'),('state_sha256','state_sha256')]:exact(browser,b,checks[l])
        elif motor==QUOTE:
            require(checks.get('renderer_sha256')==r['sha256_renderer_adaptado'] and checks.get('origin_sha256')==r['sha256_peca_canonica'])
            for k,v in (('samples',9),('seek_pass',9),('glyph_metrics',12),('roi_windows',24)):exact(browser,k,v)
            require(checks.get('geometry') is True and checks.get('reverseSeeking') is True and 0<finite(checks,'maxStep')<3 and 0<=finite(checks,'maxRotationStep')<.004)
            require(.004<finite(browser,'min_ratio')<=1 and type(browser.get('min_yellow_delta')) is int and 0<browser['min_yellow_delta']<=29520 and hexstr(r.get('sha256_assembled')) and browser.get('assembled_sha256')==r['sha256_assembled'])
        elif motor==DOT:
            for k,v in (('samples',10),('seek_pass',10),('roi_samples',35)):exact(browser,k,v)
            exact(checks,'samples',540);exact(checks,'bubble_births',22)
            require(finite(checks,'min_step')>1.97 and finite(checks,'max_step')<2.39 and finite(checks,'minimum_substrate_gap')>10 and finite(browser,'physical_min')>=1 and finite(browser,'dot_min')>=1)
        elif motor==CYBER:
            for k,v in (('samples',10),('seek_pass',10),('physical_samples',34)):exact(browser,k,v)
            exact(checks,'samples',540);exact(checks,'historical_physics',7);exact(checks,'geometry',True)
            require(0<finite(checks,'maxAngleStep')<.04 and hexstr(checks.get('state_sha256')) and 1<=finite(browser,'physics_min')<=255)
            require((checks.get('activeAtHalf'),checks.get('settleEarly')) in (([0,1],[4,5]),([0,2,4],[1,3,5])))
            for key,field in (('plan_sha256','sha256_plan_adaptado'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')):
                require(hexstr(r.get(field)) and checks.get(key)==browser.get(key)==r[field])
            require(hexstr(r.get('sha256_scene_compilada')) and browser.get('compiled_sha256')==r['sha256_scene_compilada'])
        elif motor==UI:
            for k,v in (('samples',10),('seek_pass',10),('physical_samples',34)):exact(browser,k,v)
            exact(checks,'historical_physics',5);exact(checks,'geometry',True)
            require(0<finite(checks,'maxPointerStep')<48 and hexstr(checks.get('state_sha256')) and 1<=finite(browser,'physics_min')<=255)
            require((checks.get('sequence'),checks.get('reverse')) in (('drag-adjust-assemble',False),('adjust-drag-assemble',True)) and type(checks.get('reverse')) is bool)
            require(all(type(checks.get(k)) is int and checks[k]>0 for k in ('dragContacts','sliderContacts','buttonContacts')))
            require(r.get('historical_byte_match_certified') is False)
            for key,field in (('plan_sha256','sha256_plan_adaptado'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')):
                require(hexstr(r.get(field)) and checks.get(key)==browser.get(key)==r[field])
            require(hexstr(r.get('sha256_scene_compilada')) and browser.get('compiled_sha256')==r['sha256_scene_compilada'])
        elif motor==GLITCH:
            for k,v in (('samples',10),('seek_pass',10),('roi_samples',35),('flash_samples',18)):exact(browser,k,v)
            exact(checks,'bursts',16)
            require(type(checks.get('contact_frames')) is int and checks['contact_frames']>=4)
            require(0<=finite(checks,'max_alpha')<=.31 and 0<=finite(checks,'max_stamp_gap')<1e-8 and finite(checks,'phase_travel_min')>150 and finite(checks,'window_travel_min')>80 and finite(checks,'window_step_min')>.20)
            require(finite(browser,'physical_min')>=1 and finite(browser,'final_min')>=1 and 0<=finite(browser,'flash_fraction_max')<=.08 and 0<=finite(browser,'flash_mean_max')<=10)
        elif motor==ISO:
            for k,v in (('samples',540),('seek_pass',10),('original_seek_pass',9),('physical_samples',540),('physics_gate_reports',3)):exact(browser,k,v)
            exact(checks,'geometry',True);exact(checks,'physics_gate_reports',3)
            require(hexstr(checks.get('state_sha256')) and hexstr(browser.get('motion_sha256')))
            p=checks.get('physical');require(type(p) is dict)
            exact(p,'frames',540);exact(p,'actual_seek_draw_state',False)
            require(type(p.get('contactSamples')) is int and p['contactSamples']>700 and type(browser.get('contactSamples')) is int and browser['contactSamples']>700)
            require(all(0<=finite(p,k)<1e-8 for k in ('maxRollingSlipSpeed','maxContactGroundError','maxPlantedSlipSpeed','maxPairAABBPenetration')))
            require(finite(p,'bus_world_displacement')>2 and finite(p,'passenger_world_displacement')>.45 and finite(browser,'bus_world_displacement')>2 and finite(browser,'passenger_world_displacement')>.45 and p['fixed_projection']==[360,640,38])
            require((checks.get('firstRow'),checks.get('firstCross')) in (([0,1,2,8,9],[]),([8,9],[0,1,2,3])))
            for key,field in (('plan_sha256','sha256_plan_adaptado'),('renderer_sha256','sha256_renderer_adaptado'),('origin_sha256','sha256_peca_canonica')):
                require(hexstr(r.get(field)) and checks.get(key)==browser.get(key)==r[field])
            require(hexstr(r.get('sha256_scene_compilada')) and browser.get('compiled_sha256')==r['sha256_scene_compilada'])
        elif motor==GLOW:
            for k,v in (('samples',10),('seek_pass',10),('roi_samples',35)):exact(browser,k,v)
            for k,v in (('particles',2280),('landings',2280)):exact(checks,k,v)
            require(type(checks.get('minimum_live')) is int and checks['minimum_live']>250 and type(checks.get('moving_min')) is int and checks['moving_min']>=100)
            require(0<=finite(checks,'max_contact_gap')<1e-6 and finite(browser,'physical_min')>=1 and finite(browser,'final_min')>=1)
        elif motor==AURORA:
            for k,v in (('samples',540),('unique',540),('seek_pass',10),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10)):exact(browser,k,v)
            for k,v in (('frames',540),('contacts',1620),('path_checks',54000)):exact(checks,k,v)
            require(type(checks.get('drop_checks')) is int and checks['drop_checks']>0)
            require(0<=finite(checks,'max_volume_error')<1e-9 and 0<finite(checks,'max_surface_step')<3)
            require(finite(checks,'final_upper')>=0 and finite(checks,'final_lower')>=0 and abs(checks['final_upper']+checks['final_lower']-.98)<1e-9 and abs(finite(checks,'final_transit'))<1e-9)
            require(hexstr(checks.get('state_sha256')) and hexstr(checks.get('physical_sha256')) and browser.get('state_sha256')==checks['state_sha256'] and hexstr(browser.get('source_frame_list_sha256')))
            require(type(browser.get('roi_moved')) is int and 450<=browser['roi_moved']<=539 and type(browser.get('max_static_frames')) is int and 0<=browser['max_static_frames']<=29 and .002<finite(browser,'roi_min_ratio')<=1)
            for key,field in (('plan_sha256','sha256_plan_adaptado'),('origin_sha256','sha256_peca_canonica')):
                require(hexstr(r.get(field)) and checks.get(key)==browser.get(key)==r[field])
        else:
            for k,v in (('samples',10),('seek_pass',10),('roi_samples',35)):exact(browser,k,v)
            require(finite(checks,'minimum_hud_gap')>=28-1e-6 and finite(browser,'physical_min')>=1 and finite(browser,'glyph_min')>=1)
    if r['motor']==MAP_ROUTE:
        require(all(type(checks.get(k)) is int and checks[k]==v for k,v in (('reverseChecks',576),('cornerChecks',2304),('clearanceChecks',5184),('boundary_cases',5))))
        require(all(type(checks.get(k)) in (int,float) and math.isfinite(checks[k]) for k in ('minClear','maxRoad','minStep')) and checks['minClear']>=55 and checks['maxRoad']<=55 and checks['minStep']>0)
        browser=r.get('check_nativo_browser')
        require(type(browser) is dict and all(type(browser.get(k)) is int and browser[k]==v for k,v in (('samples',576),('unique',576),('seek_pass',10),('map_changed',575),('native_1to1_rgba_seek_exact',10),('scaled_roi_rgba_seek_exact',10))))
        require(type(browser.get('source_frame_list_sha256')) is str and re.fullmatch(r'[0-9a-f]{64}',browser['source_frame_list_sha256']))
        for key,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado')):
            require(type(r.get(field)) is str and re.fullmatch(r'[0-9a-f]{64}',r[field]) and checks.get(key)==browser.get(key)==r[field])
    if r['motor']==KINETIC:
        browser=r.get('check_nativo_browser')
        require(type(browser) is dict and all(type(browser.get(k)) is int and browser[k]==v for k,v in (('samples',540),('unique',540),('seek_pass',10))))
        require(all(type(browser.get(k)) in (int,float) and math.isfinite(browser[k]) and browser[k]>=v for k,v in (('physical_roi_min',8),('full_roi_min',1))))
        for key,field in (('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado')):
            require(type(r.get(field)) is str and re.fullmatch(r'[0-9a-f]{64}',r[field]) and checks.get(key)==browser.get(key)==r[field])

def browser_checked(r):
    """Only invoke after the original native fixture and actual system Chrome health step succeed."""
    native_evidence(r)
    require(r.get('estado')=='state_checked' and r['operacao'] in ('check','render'))
    return dict(r, estado='checked', check_nativo=True)

def require_render(r):
    native_evidence(r)
    require(r.get('estado')=='checked' and r['operacao']=='render' and r.get('check_nativo') is True)

def preflight(file, inbox=None):
    # Import lazily to avoid circular import when the original gateway admits an intake.
    import nz_geo_gateway as gw
    require(file.is_file() and not file.is_symlink() and file.stat().st_size<=8192, 'Regular public JSON ≤8192 bytes required')
    x=admit(gw.decode(file.read_bytes()))
    require(file.name==x['pedido']['id']+'.json','Filename must equal request id')
    previous=[];invalid=0
    if inbox is not None:
        require(inbox.is_dir() and not inbox.is_symlink() and list(inbox.parts[-3:])==['geo','gateway','inbox'],
                'Select only the public geo/gateway/inbox directory')
        entries=[]
        for p in sorted(inbox.glob('*.json')):
            require(p.stem!=x['pedido']['id'],'ID already present in inbox')
            raw=p.read_bytes() if p.is_file() and not p.is_symlink() and p.stat().st_size<=272*1024 else None
            entries.append((p.stem,raw))
        previous,invalid=gw.parse_history(entries)
    h=gw.history_gate(x,previous)
    return {'estado':'preflight_local', 'motor':x['pedido']['motor'], 'operacao':x['operacao'],
            'sha256_peca_canonica':h, 'history_entries':len(previous), 'invalid_history_entries':invalid,
            'publicacao':False, 'qa_artistico':'PENDENTE'}

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    sub=ap.add_subparsers(dest='cmd',required=True)
    a=sub.add_parser('preflight');a.add_argument('file',type=Path);a.add_argument('--inbox',type=Path)
    for cmd in ('dispatch','browser-checked','require-render'):
        p=sub.add_parser(cmd);p.add_argument('--receipt',type=Path,required=True)
    a=ap.parse_args()
    try:
        if a.cmd=='preflight':
            print(json.dumps(preflight(a.file,a.inbox),ensure_ascii=False))
        else:
            r=json.loads(a.receipt.read_bytes())
            if a.cmd=='dispatch':
                env=dispatch(r)
                with open(os.environ['GITHUB_ENV'],'a',encoding='utf8') as f:
                    for k,v in env.items():f.write(f'{k}={v}\n')
            elif a.cmd=='browser-checked':
                a.receipt.write_text(json.dumps(browser_checked(r),ensure_ascii=False,indent=2)+'\n')
            else:
                require_render(r)
    except (OSError, ValueError, TypeError, KeyError, AttributeError, RecursionError):
        # No input echoes. The caller fails closed.
        print('Unified gateway rejected request/receipt (no payload)')
        raise SystemExit(1)

if __name__=='__main__': main()
