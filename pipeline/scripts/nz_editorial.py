"""Subgate editorial NZ. Sem rede, render, publicação ou escrita no histórico."""
import argparse
import datetime as dt
import json
import math
import re
import statistics
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CHANNELS = {"instagram", "tiktok", "youtube", "facebook"}
SLOTS = {"09:00", "12:30", "17:00", "20:00"}
CRITERIA = ("originalidade", "movimento", "legibilidade", "voz", "fontes", "payoff", "proxy")


def norm(s):
    return " ".join(re.findall(r"\w+", unicodedata.normalize("NFKD", s.casefold()).encode("ascii", "ignore").decode()))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def number(v):
    return type(v) in (int, float) and math.isfinite(v)


def text(v):
    return isinstance(v, str) and bool(v.strip())


def load(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))


def date(s):
    return dt.date.fromisoformat(s)


def catalog():
    result = subprocess.run([sys.executable, str(ROOT/"scripts/nz-inventario.py")], check=True, capture_output=True, text=True)
    rows = [line.split("\t") for line in result.stdout.splitlines()[1:]]
    return {r[0] for r in rows if r[2] == "estilo"}


def mystery():
    styles = catalog()
    profiles = load(ROOT/"docs/NZ-MISTERIO.json")
    require(len(profiles) == 10, "Mapa deve conter dez tratamentos")
    for k,v in profiles.items():
        require(v["candidatos"] and all(i in styles for i in v["candidatos"]), f"Candidato ausente: {k}")
    return {"tratamentos": profiles, "estado": "CANDIDATOS_NAO_HOMOLOGADOS", "novos_ids": 0}


def preflight(plan, history, styles=None):
    errors = []
    def check(ok, msg):
        if not ok:
            errors.append(msg)
    styles = catalog() if styles is None else styles
    day = date(plan["data"])
    fmt = plan.get("formato")
    check(fmt in ("curiosidade", "serie", "dark"), "Formato desconhecido")
    theme = plan.get("tema", "")
    aliases = plan.get("aliases", [])
    require(text(theme) and isinstance(aliases, list) and all(text(x) for x in aliases), "Tema/aliases inválidos")
    keys = {norm(x) for x in [theme,*aliases]}
    require(all(keys), "Tema sem chave normalizada")
    check(history.get("cobertura_completa") is True, "Histórico incompleto: Geo deve conferir agendados e publicados")
    check(text(history.get("conferido_em")), "Data da conferência do histórico ausente")
    items = history.get("itens")
    require(isinstance(items,list), "Histórico inválido")
    for old in items:
        old_aliases = old.get("aliases", [])
        require(text(old.get("tema")) and isinstance(old_aliases,list) and all(text(x) for x in old_aliases), "Tema histórico inválido")
        check(not keys.intersection(norm(x) for x in [old["tema"], *old_aliases]), "Tema/alias já registrado: "+old["tema"])
        if fmt == old.get("formato") == "curiosidade" and old.get("estilo") == plan.get("estilo"):
            check(day != date(old["data"])+dt.timedelta(days=1) and day != date(old["data"])-dt.timedelta(days=1), "Estilo de curiosidade em dias consecutivos")
    check(plan.get("custo_adicional") == 0 and type(plan.get("custo_adicional")) in (int,float), "Custo adicional deve ser zero")
    check(plan.get("afiliados") is False, "Afiliados bloqueados")
    channels = plan.get("canais", [])
    check(isinstance(channels,list) and bool(channels) and all(x in CHANNELS for x in channels), "Canal fora da NZ")
    sec = plan.get("duracao")
    require(number(sec) and sec>0, "Duração inválida")
    if fmt != "dark":
        check(plan.get("slot") in SLOTS, "Slot inválido")
        check(plan.get("estilo") in styles, "Estilo precisa de ID do inventário")
        check(text(plan.get("motor")) and text(plan.get("revisao_motor")), "Motor original e revisão exigidos")
        check(plan.get("motor_original") is True, "Motor original obrigatório, sem substituto")
        check(plan.get("resolucao") == [1080,1920], "Master vertical 1080x1920")
        if fmt=="serie":
            check(plan.get("slot")=="20:00" and sec>=60, "Série às 20h e duração mínima 60s")
        if fmt=="curiosidade":
            check(plan.get("slot") in SLOTS-{"20:00"}, "Curiosidade fora de horário")
        if plan.get("tendencia"):
            check(fmt=="curiosidade" and plan.get("slot")=="17:00", "Tendência só no laboratório 17h")
            check(not any(x.get("data")==plan["data"] and x.get("tendencia") for x in items), "Já existe teste de tendência nesse dia")
            check(text(plan.get("fonte_tendencia")) and plan.get("audio_seguro") is True, "Tendência exige fonte e áudio seguro")
    else:
        check("youtube" in channels, "Longo destinado ao YouTube NZ")
        check(480<=sec<=720 and plan.get("resolucao")==[1920,1080], "Dark 8–12 min / 1920x1080")
        check(plan.get("faceless") is True and plan.get("animacao") is False, "Dark sem aparecer e sem animação")
        check(text(plan.get("thumbnail")) and len(plan["thumbnail"].split())<=3, "Thumbnail: até 3 palavras")
        check(text(plan.get("titulo")) and norm(plan["titulo"])!=norm(plan.get("thumbnail","")), "Título complementar obrigatório")
        check(plan.get("roteiro_original") is True and plan.get("conclusao_original") is True, "Transformação e conclusão próprias")
        marks=plan.get("marcos",{})
        for key,lo,hi in [("gancho",0,20),("entrega_parcial",0,60),("virada",sec*.35,sec*.65),("payoff",sec*.7,sec*.9)]:
            v=marks.get(key)
            check(number(v) and lo<=v<=hi, f"Marco fora da janela: {key}")
    sources=plan.get("fontes",[])
    check(isinstance(sources,list) and bool(sources) and all(isinstance(s,dict) and all(text(s.get(k)) for k in ("item","autor","origem","licenca","comprovante")) and s.get("conferido") is True for s in sources), "Fontes/licenças declaradas e conferidas")
    check(text(plan.get("promessa")) and text(plan.get("entrega")), "Promessa e entrega do vídeo necessárias")
    return {"estado":"BLOQUEADO" if errors else "PRONTO_PARA_REVISAO", "pendencias":errors, "publicar":False,
            "limite":"Declarações e duplicação lexical apenas; Geo verifica semântica, direitos, contas, arte e ok de Nicolas. Não autoriza publicação."}


def transcript(data):
    """Adapta segmentos Whisper existentes. Sugere pausas e limites; jamais corta automaticamente."""
    segments=data.get("segments")
    require(isinstance(segments,list) and len(segments)>0,"segments Whisper ausente")
    rows=[]; pauses=[]; prev=0
    for s in segments:
        start,end=s.get("start"),s.get("end")
        require(number(start) and number(end) and start>=prev and end>start and text(s.get("text")), "Segmento sobreposto, vazio ou inválido")
        if start-prev>=.65:
            pauses.append({"inicio":round(prev,3),"fim":round(start,3),"revisao":"pausa candidata; ouvir contexto"})
        rows.append({"inicio":start,"fim":end,"texto":s["text"].strip()})
        prev=end
    candidates=[]
    # Limites em frase, sem truncar o primeiro/último segmento. Priorizar revisão, não inventar relevância.
    i=0
    while i<len(rows):
        start=rows[i]["inicio"]
        j=i
        while j<len(rows) and rows[j]["fim"]-start<35: j+=1
        if j<len(rows) and rows[j]["fim"]-start<=55:
            candidates.append({"inicio":start,"duracao":round(rows[j]["fim"]-start,3),
                               "texto":" ".join(r["texto"] for r in rows[i:j+1]),"status":"REVISAR_GANCHO_E_FOCO"})
            i=j+1
        else: i+=1
    return {"pausas":pauses,"cortes_candidatos":candidates,"publicar":False,
            "limite":"Geo escolhe 3–5 cortes autônomos e confirma enquadramento, pausa intencional e contexto; não há edição automática."}


def metrics(data):
    groups={}
    for r in data:
        platform,fmt,window=r["canal"],r["formato"],r["janela"]
        require(platform in CHANNELS and text(fmt) and window in ("48h","7d") and text(r.get("video_id")), "Métrica sem grupo válido")
        views=r["views"]
        require(type(views) is int and views>=0,"Views inválidas")
        for k in ("ctr","retencao30","retencao_media"):
            require(r.get(k) is None or (number(r[k]) and 0<=r[k]<=100),f"{k} deve ser percentual 0–100")
        for k in ("horas_assistidas","inscritos"):
            require(r.get(k) is None or (number(r[k]) and (k=="inscritos" or r[k]>=0)), f"{k} inválido")
        groups.setdefault((platform,fmt,window),[]).append(r)
    report=[]
    for (platform,fmt,w),rs in sorted(groups.items()):
        require(len({r["video_id"] for r in rs})==len(rs),"Vídeo duplicado no grupo")
        def median(k):
            values=[r[k] for r in rs if r.get(k) is not None]
            return statistics.median(values) if values else None
        med=median("views")
        report.append({"canal":platform,"formato":fmt,"janela":w,"n":len(rs),"mediana_views":med,
                       "ctr_mediano":median("ctr"),"retencao30_mediana":median("retencao30"),
                       "retencao_media_mediana":median("retencao_media"),
                       "horas_assistidas_mediana":median("horas_assistidas"),"inscritos_mediana":median("inscritos"),
                       "revisar_mecanica":[r["video_id"] for r in rs if len(rs)>=4 and med>0 and r["views"]>=2*med]})
    return {"grupos":report,"limite":"Associação, não causalidade; repita só mecânica com tema novo. Sem volume suficiente, não concluir."}


def freeze(video):
    """Sinaliza congelamentos e telas pretas no bruto; não prova atuação nem poses únicas."""
    p=subprocess.run(["ffmpeg","-hide_banner","-nostdin","-i",str(Path(video).resolve()),"-an",
                      "-vf","freezedetect=n=-60dB:d=0.5,blackdetect=d=0.08:pix_th=0.10","-f","null","-"],
                     capture_output=True,text=True,check=True,timeout=600)
    events=[line.split("] ",1)[-1].strip() for line in p.stderr.splitlines()
            if re.search(r"freeze_(start|duration|end):|black_start:",line)]
    return {"estado":"REVISAR" if events else "SEM_ALERTA_DETECTADO","eventos":events,
            "publicar":False,"limite":"Revisar quadro/pose, pausas intencionais e transições claras; detector não substitui QA artístico."}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="cmd",required=True)
    pre=sub.add_parser("preflight"); pre.add_argument("plano"); pre.add_argument("historico")
    sub.add_parser("misterio")
    for cmd in ("transcricao","metricas","freeze"):
        q=sub.add_parser(cmd); q.add_argument("entrada")
    a=p.parse_args()
    try:
        result={"preflight":lambda:preflight(load(a.plano),load(a.historico)),
                "misterio":mystery,"transcricao":lambda:transcript(load(a.entrada)),
                "metricas":lambda:metrics(load(a.entrada)),"freeze":lambda:freeze(a.entrada)}[a.cmd]()
        print(json.dumps(result,ensure_ascii=False,indent=2))
        return 2 if result.get("estado") in ("BLOQUEADO","REVISAR") else 0
    except (ValueError,TypeError,KeyError,OSError,subprocess.SubprocessError) as e:
        print(f"NZ BLOQUEADO: {e}",file=sys.stderr)
        return 2


if __name__=="__main__":
    sys.exit(main())
