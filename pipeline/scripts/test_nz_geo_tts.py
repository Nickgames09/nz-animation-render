import unittest
from nz_geo_tts import validate
class TTSRequest(unittest.TestCase):
    def setUp(self):
        self.request={'schema':1,'id':'voz-ep1','episodio':'geo-nick-ep1',
          'vozes':{'nick':{'descricao':'Voz masculina jovem adulta original, pt-BR','exaggeration':.65,'cfg':.5}},
          'falas':[{'id':'acorda','personagem':'nick','texto':'Acordei num jogo?!','inicio_frame':0,'fim_frame':120}]}
    def test_valid(self): self.assertEqual(validate(self.request),self.request)
    def test_reject_paths_and_reference_audio(self):
        for changes in ({'id':'../tmp'},{'fala_extra':'secret'},{'vozes':{'nick':{'descricao':'original','exaggeration':.5,'cfg':.5,'audio_prompt_path':'/etc/passwd'}}}):
            with self.assertRaises(ValueError): validate(self.request|changes)
        with self.assertRaises(ValueError):validate(self.request|{'falas':[self.request['falas'][0]|{'id':'../x'}]})
    def test_reject_overlap_and_unknown_speaker(self):
        f=self.request['falas'][0]
        for bad in ([f,f|{'id':'duvida'}],[f|{'personagem':'mira'}],[f|{'fim_frame':3601}]):
            with self.assertRaises(ValueError):validate(self.request|{'falas':bad})
if __name__=='__main__': unittest.main()
