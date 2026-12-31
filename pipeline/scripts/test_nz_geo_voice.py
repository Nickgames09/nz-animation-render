import array, hashlib, json, math, tempfile, unittest, wave
from pathlib import Path
from nz_geo_voice import prepare, verify_render
from nz_falas import guia

ROOT=Path(__file__).resolve().parents[2]
class PrivateVoice(unittest.TestCase):
    def test_separate_lines_and_hash(self):
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d); clips=folder/'falas'; clips.mkdir()
            plan=json.loads((ROOT/'engines/toon-pov/nz/torre.json').read_text())
            src=folder/'direcao.json';src.write_text(json.dumps(plan))
            for cue in guia(plan):
                with wave.open(str(clips/(cue['id']+'.wav')),'wb') as wav:
                    wav.setparams((1,2,48000,0,'NONE','not compressed'))
                    wav.writeframes(array.array('h',[round(2000*math.sin(i*2*math.pi*220/48000)) for i in range(12000)]).tobytes())
            dest=folder/'privado';receipt=prepare(src,clips,dest)
            synced=dest/'direcao-sync.json'
            self.assertEqual(receipt['sha256_direcao_sync'],hashlib.sha256(synced.read_bytes()).hexdigest())
            self.assertFalse(receipt['publicacao'])
            self.assertEqual(receipt['frames'],360)
            self.assertEqual(receipt['falas'],3)
            self.assertTrue((dest/'voz-seca.wav').is_file())
            verify_render(receipt,{'sha256_peca':receipt['sha256_direcao_sync'],'frames':360,'fps':30,'publicacao':False})
            with self.assertRaises(ValueError): verify_render(receipt,{'sha256_peca':'0'*64,'frames':360,'fps':30,'publicacao':False})
            (clips/'ataque.wav').touch()
            with self.assertRaises(ValueError):prepare(src,clips,folder/'reject')
if __name__=='__main__':unittest.main()
