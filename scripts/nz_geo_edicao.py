"""Material de edição da direção pública. A voz continua no ambiente privado."""
from pathlib import Path
from hashlib import sha256
import json


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2) + '\n',
                    encoding='utf-8')


def clock(frame, fps):
    # Round the absolute boundary once. No summing rounded shot durations.
    ms = (frame * 1000 + fps // 2) // fps
    total, fraction = divmod(ms, 1000)
    minutes, second = divmod(total, 60)
    return f'{minutes // 60:02d}:{minutes % 60:02d}:{second:02d},{fraction:03d}'


def edit_grid(piece, receipt):
    fps = receipt['fps']
    source_fps = receipt.get('source_fps', fps)
    segment = receipt.get('render_interval') or {}
    begin = segment.get('start_frame', 0)
    total = receipt['frames']
    cuts, subtitles, srt = [], [], []
    pos = 0
    for shot in piece.get('planos', receipt.get('planos', [])):
        if shot.get('start_frame', pos) != pos:
            raise ValueError('Corte nativo fora da grade')
        last = pos + shot['frames']
        if segment.get('shot_id') is not None and shot['id'] != segment['shot_id']:
            pos = last
            continue
        start = (pos - begin) * fps // source_fps
        end = (last - begin) * fps // source_fps
        if not 0 <= start < end <= total:
            raise ValueError('Intervalo de montagem inconsistente')
        line = shot.get('texto', '').strip()
        mark = shot.get('destaque')
        if type(mark) is not int:
            mark = next((i for i, word in enumerate(line.split())
                         if str(mark).casefold() in word.casefold()), None)
        cut = {'plano':shot['id'], 'de':start, 'ate_exclusivo':end,
               'origem_de':pos, 'origem_ate_exclusivo':last,
               'interprete':shot.get('fala'), 'texto_guia':line,
               'boca_relativa_s':shot.get('boca', [])}
        cuts.append(cut)
        if line:
            subtitles.append({'inicio':round(start / fps, 7), 'fim':round(end / fps, 7),
                              'texto':line, 'destaque':mark})
            srt.append(f"{len(srt)+1}\n{clock(start,fps)} --> {clock(end,fps)}\n{line}\n")
        pos = last
    if cuts and (cuts[0]['de'] or cuts[-1]['ate_exclusivo'] != total
                 or any(a['ate_exclusivo'] != b['de'] for a,b in zip(cuts,cuts[1:]))):
        raise ValueError('Lacuna ou sobreposição na montagem')
    return {'fps':fps, 'fps_origem':source_fps, 'quadros':total,
            'janela_original':piece.get('janela'), 'planos':cuts}, subtitles, '\n'.join(srt)


def write_edit_kit(out, envelope, receipt):
    dest = Path(out) / 'edicao'
    dest.mkdir(exist_ok=False)
    piece = envelope['peca']
    write_json(dest/'peca.json', piece)
    grid, captions, srt = edit_grid(piece, receipt)
    write_json(dest/'montagem.json',grid)
    if captions:
        write_json(dest/'legendas.json', captions)
        (dest/'guia.srt').write_text(srt,encoding='utf-8')
    write_json(dest/'parecer.json', {'pedido':receipt['id'], 'motor':receipt['motor'],
        'fonte':receipt['sha256_peca_canonica'], 'versao':receipt['git_commit'],
        'qa_artistico':'PENDENTE', 'licencas':'PENDENTE', 'voz':'PRIVADA_PENDENTE',
        'nota':None, 'o_que_funciona':'', 'defeito_prioritario':'', 'quadro':None,
        'aceite_nicolas':'PENDENTE', 'publicacao':False, 'agendamento':False})
    receipt['edicao'] = {f.name:sha256(f.read_bytes()).hexdigest() for f in sorted(dest.iterdir())}
