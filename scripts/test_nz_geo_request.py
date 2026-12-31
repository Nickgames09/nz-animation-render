import json
import tempfile
import unittest
from pathlib import Path

from nz_geo_request import validate_request

ROOT=Path(__file__).resolve().parents[1]

class GeoRequestTests(unittest.TestCase):
    def setUp(self):
        self.req={"schema":1,"id":"geo-teste-01","motor":"toon-pov","peca":"torre","modo":"prova"}
    def test_accepts_existing_piece(self):
        r=validate_request(ROOT,self.req)
        self.assertEqual(r["frames"],360)
        self.assertEqual(r["peca"],"torre")
        self.assertEqual(len(r["sha256_peca"]),64)
    def test_rejects_injected_slugs_and_multiple_jobs(self):
        for bad in ("../torre","ambas","torre\nPECA=escolha","/etc/passwd","torre;curl"):
            with self.subTest(bad=bad),self.assertRaises(ValueError):
                validate_request(ROOT,self.req|{"peca":bad})
    def test_rejects_paid_or_unrecognized_modes(self):
        for extra in ({"motor":"unknown"},{"modo":"publicar"},{"id":"geo\nTOKEN=1"},{"extra":"secret"},{"schema":True}):
            with self.subTest(extra=extra),self.assertRaises(ValueError):
                validate_request(ROOT,self.req|extra)
    def test_episode_bounds_and_mode_match(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder); dest=root/"engines/toon-pov/nz"; dest.mkdir(parents=True)
            plan=json.loads((ROOT/"engines/toon-pov/nz/torre.json").read_text())
            target=dest/"episodio.json"
            req=self.req|{"modo":"episodio","peca":"episodio"}
            for frames,mode,kind,valid in [(1799,"episodio","episodio",False),(1800,"episodio","episodio",True),
                    (3600,"episodio","episodio",True),(3601,"episodio","episodio",False),
                    (1800,"prova","episodio",False),(1800,"episodio","prova",False),
                    (900,"prova","prova",True),(901,"prova","prova",False)]:
                with self.subTest(frames=frames,mode=mode,kind=kind):
                    plan["tipo"]=kind
                    plan["planos"]=[{"frames":frames}]
                    target.write_text(json.dumps(plan))
                    if valid:
                        receipt=validate_request(root,req|{"modo":mode})
                        self.assertEqual(receipt["frames"],frames)
                        self.assertFalse(receipt["publicacao"])
                        self.assertEqual(receipt["estado_audio"],"aguarda_voz_privada")
                    else:
                        with self.assertRaises(ValueError):
                            validate_request(root,req|{"modo":mode})
    def test_roundfolk_isolated_review(self):
        req={"schema":1,"id":"geo-roundfolk-01","motor":"toonshorts-roundfolk","peca":"palco","modo":"prova"}
        with self.assertRaises(ValueError):validate_request(ROOT,req)
        r=validate_request(ROOT,req,expected_motor="toonshorts-roundfolk")
        self.assertEqual(r["frames"],180)
        self.assertFalse(r["publicacao"])
        self.assertEqual(r["homologacao"],"pendente")
        with self.assertRaises(ValueError):validate_request(ROOT,req|{"modo":"episodio"},expected_motor="toonshorts-roundfolk")
        with self.assertRaises(ValueError):validate_request(ROOT,self.req,expected_motor="toonshorts-roundfolk")

    def test_missing_piece(self):
        with self.assertRaises(ValueError):
            validate_request(ROOT,self.req|{"peca":"nao-existe"})
    def test_frame_cap_and_symlinks(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder);dest=root/"engines/toon-pov/nz";dest.mkdir(parents=True)
            original=json.loads((ROOT/"engines/toon-pov/nz/torre.json").read_text())
            original["planos"][0]["frames"]=901
            target=dest/"torre.json";target.write_text(json.dumps(original))
            with self.assertRaises(ValueError):validate_request(root,self.req)
            target.unlink();target.symlink_to(ROOT/"engines/toon-pov/nz/torre.json")
            with self.assertRaises(ValueError):validate_request(root,self.req)

if __name__=="__main__":unittest.main()
