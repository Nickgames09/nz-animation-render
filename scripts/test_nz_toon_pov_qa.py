"""Regressões do gate Toon-POV, sem instalar/executar o motor."""
import pathlib
import subprocess
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
GATE = ROOT / "scripts/nz-toon-pov-qa.sh"
PASS = (
    "text: PASS (134 samples)\n"
    "layout: PASS (33 samples, 11 shots)\n"
    "deterministic: true (largest block difference 0.000/255)\n"
)

class GateTest(unittest.TestCase):
    def run_gate(self, report, code=0, fail_log=False):
        with tempfile.TemporaryDirectory() as tmp:
            log = pathlib.Path(tmp) / "check.log"
            if fail_log:
                log.mkdir()
            cli = [sys.executable, "-c",
                   "import sys; print(sys.argv[1], end=''); sys.exit(int(sys.argv[2]))",
                   report, str(code)]
            res = subprocess.run(["bash", str(GATE), str(log), *cli],
                                 capture_output=True, text=True)
            if not fail_log:
                self.assertEqual(log.read_text(), report)
            return res

    def test_pass(self):
        self.assertEqual(self.run_gate(PASS).returncode, 0)

    def test_renderer_error_not_masked_by_tee(self):
        self.assertEqual(self.run_gate(PASS, 7).returncode, 7)

    def test_vagalume_text_rejected_even_on_zero_exit(self):
        self.assertNotEqual(self.run_gate(PASS.replace("text: PASS", "text: FAIL")).returncode, 0)

    def test_layout_fail(self):
        self.assertNotEqual(self.run_gate(PASS.replace("layout: PASS", "layout: FAIL")).returncode, 0)

    def test_nondeterminism(self):
        self.assertNotEqual(self.run_gate(PASS.replace("deterministic: true", "deterministic: false")).returncode, 0)

    def test_missing_report(self):
        self.assertNotEqual(self.run_gate("").returncode, 0)

    def test_incomplete_report(self):
        self.assertNotEqual(self.run_gate(PASS.splitlines()[0] + "\n").returncode, 0)

    def test_conflicting_report(self):
        self.assertNotEqual(self.run_gate(PASS + "text: FAIL (134 samples)\n").returncode, 0)

    def test_invalid_report_format(self):
        self.assertNotEqual(self.run_gate(PASS.replace("text: PASS (134 samples)", "text: PASS")).returncode, 0)

    def test_log_failure(self):
        self.assertNotEqual(self.run_gate(PASS, fail_log=True).returncode, 0)

if __name__ == "__main__":
    unittest.main()
