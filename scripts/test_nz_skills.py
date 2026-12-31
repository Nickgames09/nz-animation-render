import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("nz_skills", Path(__file__).with_name("nz-skills.py"))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


class SkillsTest(unittest.TestCase):
    def test_default_keeps_nz_and_only_reads_selected_paths(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in mod.ROUTES["rpg"]:
                (root / name).mkdir()
                (root / name / "SKILL.md").write_text("test")
            result = mod.route(root, "rpg", "nz")
            self.assertEqual(len(result["selected"]), 4)
            self.assertFalse(result["missing"])
            self.assertEqual(result["renderer"], "nz")

    def test_code_only_routes_never_select_image_or_video_generation(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for task in ("rpg", "character", "scene"):
                result = mod.route(root, task, "nz")
                names = set(result["missing"])
                self.assertFalse(names & {"generate2dsprite", "video2dsprite", "generate2dmap", "generate2dmedia"}, task)
                self.assertIn("codeart2d", names, task)
                self.assertIn("sem I2V", result["policy"])

    def test_missing_and_explicit_renderer(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = mod.route(Path(tmp), "render", "hyperframes")
            self.assertEqual(result["missing"], ["hyperframes", "hyperframes-cli"])
            self.assertFalse(result["selected"])

    def test_style_selection_and_traversal(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.assertEqual(mod.route(root, "style", "nz", "cut-paper")["missing"], ["reel-skills-cut-paper"])
            with self.assertRaises(ValueError):
                mod.route(root, "style", "nz", "../../bad")

    def test_animation_skill_selection(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(mod.route(Path(tmp), "style", "nz", animation_skill="low-poly")["missing"], ["low-poly"])

    def test_post_sem_efeitos_nao_comerciais(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root/"effects").mkdir()
            (root/"effects"/"SKILL.md").write_text("teste")
            with self.assertRaisesRegex(ValueError,"Noncommercial"):
                mod.route(root,"post","nz")

    def test_doctor_does_not_claim_runtime(self):
        with tempfile.TemporaryDirectory() as tmp:
            result = mod.doctor(Path(tmp))
            self.assertFalse(result["complete"])
            self.assertFalse(result["runtime_verified"])
            self.assertEqual(result["total"], 0)


if __name__ == "__main__":
    unittest.main()
