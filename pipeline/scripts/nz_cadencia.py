def pares_suspeitos(deltas, fps=60):
    """Janelas de 1 s com quase toda a variação em uma só paridade."""
    hits = []
    if fps not in (30,60):
        raise ValueError("Esperado 30 ou 60 fps")
    last = len(deltas) - fps + 1
    starts = list(range(0,last+1,fps//2))
    if last >= 0 and last not in starts:
        starts.append(last)
    for start in starts:
        part = deltas[start:start+fps-1]
        # Aceitar um corte ou pequeno ruído de compressão. Ignorar trechos imóveis.
        for parity in (0, 1):
            quiet, moving = part[parity::2], part[1-parity::2]
            if sum(d < .12 for d in quiet) >= len(quiet)-fps//30 and sum(d >= .36 for d in moving) >= len(moving)-fps//30:
                if hits and hits[-1][1]+1 >= start:
                    hits[-1][1] = start+fps-1
                else:
                    hits.append([start,start+fps-1])
                break
    return hits


def pausas_breves(deltas, fps):
    """Pouca variação visual de 200 a menos de 750 ms, incluindo a cauda."""
    if fps not in (30,60):
        raise ValueError("Esperado 30 ou 60 fps")
    out = []
    start = 0
    for i in range(len(deltas)+1):
        if i == len(deltas) or deltas[i] >= .12:
            if fps*.2 <= i-start < fps*.75:
                out.append([start,i])
            start = i+1
    return out
