"""Gateway adapter contract; no rendering or external side effects."""
import copy, json, unittest
from pathlib import Path
import preparar_geo_ep as E
P=json.loads((Path(__file__).resolve().parents[2]/"geo/gateway/inbox/geo-lua-intake-01.json").read_text())["peca"]
def envelope():
    return {"schema":2,"operacao":"validar","destino":"github-public-review","origem_sha256":E.SOURCE_SHA,
            "pedido":{"schema":1,"id":"geo-lua-intake-01","modo":"episodio-autonomia","motor":"reel-recorte-papel","peca":"ep3-papel-lua"},"peca":copy.deepcopy(P)}
class Episode(unittest.TestCase):
    def test_full_interval(self):
        m=E.plan(envelope(),{"start_frame":0,"frames":2162,"shot_id":None})
        self.assertEqual(m["state"],"PREPARED_NOT_RENDERED")
        self.assertEqual(m["source_sha256"],E.SOURCE_SHA)
        self.assertEqual(m["piece_sha256"],E.PIECE_SHA)
        self.assertEqual(len(m["segments"]),12); self.assertEqual(sum(p["frames"] for p in m["segments"]),2162)
        self.assertEqual([(s["shot_id"],s["start_frame"],s["end_frame_exclusive"]) for s in m["segments"]],[(1,0,194),(2,194,315),(3,315,424),(4,424,655),(5,655,934),(6,934,1128),(7,1128,1334),(8,1334,1492),(9,1492,1613),(10,1613,1844),(11,1844,1978),(12,1978,2162)])
        self.assertFalse(m["publication"]);self.assertFalse(m["audio"])
    def test_partial_absolute_and_receipt(self):
        w=envelope(); m=E.plan(w,{"start_frame":420,"frames":12,"shot_id":None});self.assertEqual([(s["shot_id"],s["start_frame"],s["frames"],s["shot_frame_offset"]) for s in m["segments"]],[(3,420,4,105),(4,424,8,0)])
        b=E.brief(w,m);self.assertEqual(b["beats"][0]["global_frame_start"],420);self.assertEqual(b["beats"][1]["global_frame_start"],424)
        a=E.plan(w,{"start_frame":424,"frames":231,"shot_id":4});self.assertEqual(a["segments"][0]["start_frame"],424); self.assertEqual(a["segments"][0]["frames"],231); self.assertNotEqual(a["interval_sha256"],m["interval_sha256"])
        self.assertEqual(E.plan(w,{"start_frame":424,"frames":231,"shot_id":4}),a)
    def test_invalid_interval(self):
        for i in [{"start_frame":423,"frames":2,"shot_id":4},{"start_frame":-1,"frames":2,"shot_id":None},{"start_frame":0,"frames":0,"shot_id":1},{"start_frame":2161,"frames":2,"shot_id":12},{"start_frame":True,"frames":1,"shot_id":1},{"start_frame":0,"frames":10},{"start_frame":0,"frames":10,"shot_id":None},{"start_frame":0,"frames":10,"shot_id":None,"end_frame":10}]:
            with self.assertRaises(ValueError): E.plan(envelope(),i)
    def test_tamper(self):
        for mod in (lambda w:w["peca"]["planos"][3].update(acao="inventada"),lambda w:w.update(origem_sha256="0"*64),lambda w:w["peca"].update(narracao_arquivo="privado.mp3"),lambda w:w.update(origem_sha256_declarado=E.SOURCE_SHA),lambda w:w["pedido"].update(peca="../segredo")):
            w=envelope();mod(w)
            with self.assertRaises(ValueError):E.plan(w,{"start_frame":424,"frames":231,"shot_id":4})
if __name__=="__main__": unittest.main()
