import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from nzstyles.catalog import build_catalog, find, taxonomy
from nzstyles.presets import load_presets, to_scene_hint, validate_preset
from nzstyles.qa import run_qa
from nzstyles.render_demo import PACKS


def test_catalogo_648_unicos():
    catalog = build_catalog()
    assert len(catalog) == 648
    assert len({e["id"] for e in catalog}) == 648
    assert taxonomy()["full_space_size"] > 100_000


def test_filtro_por_eixo():
    catalog = build_catalog()
    voxel = find(catalog, family="voxel-blocado")
    assert len(voxel) == 54  # 9 materiais x 6 luzes
    assert all(e["family"] == "voxel-blocado" for e in voxel)
    assert find(catalog, material="verniz", lighting="noite-luar")


def test_presets_validos_e_sem_marca():
    presets = load_presets()  # valida schema/faixas/marcas na carga
    assert set(presets) == set(PACKS)
    for preset in presets.values():
        assert validate_preset(preset)
        assert to_scene_hint(preset)["style_pack"] == preset["id"]


def test_qa_completo():
    checks = run_qa()
    assert all(c["ok"] for c in checks.values()), checks
