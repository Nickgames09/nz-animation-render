import runpy,sys,tempfile,json,unittest
from pathlib import Path
run=runpy.run_path(str(Path(__file__).with_name('nz-slot.py')))['executar']
class Slot(unittest.TestCase):
    def test_retorno(self):
        with tempfile.TemporaryDirectory() as tmp:
            for i,(cmd,rc) in enumerate([([sys.executable,'-c','print(1)'],0),([sys.executable,'-c','exit(9)'],9),(['./ausente'],127),([sys.executable,'-c','import time;time.sleep(9)'],124)]):
                d=Path(tmp)/str(i)
                self.assertEqual(run(d,cmd,1),rc)
                state=json.loads((d/'estado.json').read_text())
                self.assertEqual(state['codigo'],rc)
                self.assertFalse(state['publicacao'])
                with self.assertRaises(FileExistsError):run(d,cmd,1)
