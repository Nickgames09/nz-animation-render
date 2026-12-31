"""No audio, no full source on GitHub. Full source validation is a private local extraction."""
import copy, json, tempfile, unittest
from pathlib import Path
from preparar_geo_piloto import *
HERE=Path(__file__).resolve().parent
M=json.loads((HERE/"geo-lua-p4.json").read_text())
class Pilot(unittest.TestCase):
    def test_manifest(self):
        m=load_manifest(HERE/"geo-lua-p4.json")
        self.assertEqual(m["interval"]["start_frame"],424)
        self.assertEqual(m["interval"]["end_frame_exclusive"],655)
        b=brief(m)["beats"][0]
        self.assertEqual((b["frames"],b["global_frame_start"],b["seconds"]),(231,424,7.7))
        self.assertEqual(sum(w["key"] for w in b["words"]),1)
        self.assertEqual(b["line"],"ângulos diferentes")
        self.assertEqual(m["originalidade"]["comparados"],7)
    def test_reject_unsupported_and_modified_source(self):
        for pid in (1,3,5,12):
            with self.assertRaisesRegex(ValueError,"sem direção"):
                extract(b"{}",pid,[],None)
        with self.assertRaisesRegex(ValueError,"Hash"):
            extract(b"{}",4,[],None)
    def test_reject_tampering(self):
        for field in ("visual","interval","publication","audio","extra"):
            m=copy.deepcopy(M)
            if field=="visual":
                m[field]["acao"]="inventada"
                m["interval_sha256"]=digest(canonical({"source_sha256":SOURCE_SHA,"interval":m["interval"],"visual":m["visual"]}))
            elif field=="interval":
                m[field]["start_frame"]=0
            else:m[field]=True
            with tempfile.TemporaryDirectory() as d:
                p=Path(d)/"test.json";p.write_text(json.dumps(m))
                with self.assertRaises(ValueError): load_manifest(p)
if __name__=="__main__": unittest.main()
