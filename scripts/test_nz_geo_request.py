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
