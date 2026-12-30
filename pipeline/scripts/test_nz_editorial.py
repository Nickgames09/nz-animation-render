import copy
import unittest
from nz_editorial import preflight, transcript, metrics, mystery

class EditorialTest(unittest.TestCase):
    def setUp(self):
        self.plan = {"data":"2026-12-31","tema":"Arco original","aliases":["novo arco"],"formato":"curiosidade",
                     "slot":"17:00","estilo":"reel-skills-cut-paper","motor":"original","revisao_motor":"commit",
                     "motor_original":True,"resolucao":[1080,1920],"duracao":50,"custo_adicional":0,
                     "afiliados":False,"canais":["youtube","instagram"],"promessa":"P","entrega":"E",
                     "fontes":[{"item":"X","autor":"NZ","origem":"própria","licenca":"própria","comprovante":"ficha","conferido":True}]}
        self.history={"cobertura_completa":True,"conferido_em":"2026-12-30","itens":[]}
        self.styles={"reel-skills-cut-paper"}

    def gate(self):
        return preflight(self.plan,self.history,self.styles)

    def test_good_never_publish(self):
        g=self.gate()
        self.assertEqual(g["estado"],"PRONTO_PARA_REVISAO")
        self.assertIs(g["publicar"],False)

    def test_duplicate_alias(self):
        self.history["itens"]=[{"tema":"NOVO ÁRCO","data":"2026-12-20"}]
        self.assertEqual(self.gate()["estado"],"BLOQUEADO")

    def test_history_incomplete(self):
        self.history["cobertura_completa"]=False
        self.assertTrue(self.gate()["pendencias"])

    def test_consecutive_style(self):
        self.history["itens"]=[{"tema":"Outro","data":"2026-12-30","estilo":"reel-skills-cut-paper","formato":"curiosidade"}]
        self.assertIn("Estilo de curiosidade em dias consecutivos",self.gate()["pendencias"])

    def test_cost_and_channel(self):
        self.plan.update(custo_adicional=1,canais=["pessoal"],afiliados=True)
        self.assertEqual(len(self.gate()["pendencias"]),3)

    def test_trend(self):
        self.plan.update(tendencia=True,slot="09:00",fonte_tendencia="fonte",audio_seguro=True)
        self.assertIn("Tendência só no laboratório 17h",self.gate()["pendencias"])

    def test_dark(self):
        self.plan.update(formato="dark",duracao=600,resolucao=[1920,1080],faceless=True,animacao=False,
                         thumbnail="Objeto impossível",titulo="Como surgiu a peça?",roteiro_original=True,conclusao_original=True,
                         marcos={"gancho":15,"entrega_parcial":45,"virada":300,"payoff":480})
        self.assertEqual(self.gate()["estado"],"PRONTO_PARA_REVISAO")
        self.plan["marcos"]["payoff"]=100
        self.assertIn("Marco fora da janela: payoff",self.gate()["pendencias"])

    def test_source_rejected(self):
        self.plan["fontes"][0]["conferido"]=False
        self.assertEqual(self.gate()["estado"],"BLOQUEADO")

    def test_transcript(self):
        s=[{"start":i*10,"end":i*10+9,"text":str(i)} for i in range(8)]
        r=transcript({"segments":s})
        self.assertEqual(len(r["pausas"]),7)
        self.assertEqual(len(r["cortes_candidatos"]),2)
        self.assertEqual(r["cortes_candidatos"][0]["duracao"],39)

    def test_transcript_bad_order(self):
        with self.assertRaises(ValueError):
            transcript({"segments":[{"start":0,"end":4,"text":"a"},{"start":3,"end":5,"text":"b"}]})

    def test_metrics(self):
        r=[{"canal":"youtube","formato":"SE_VOCE","janela":"48h","video_id":str(i),"views":x} for i,x in enumerate([10,20,20,100])]
        g=metrics(r)["grupos"][0]
        self.assertEqual(g["mediana_views"],20)
        self.assertEqual(g["revisar_mecanica"],["3"])
        with self.assertRaises(ValueError): metrics(r+[copy.copy(r[0])])

    def test_map_existing(self):
        r=mystery()
        self.assertEqual(len(r["tratamentos"]),10)
        self.assertEqual(r["novos_ids"],0)

if __name__=="__main__":
    unittest.main()
