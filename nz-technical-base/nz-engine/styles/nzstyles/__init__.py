"""NZ Styles — packs genéricos originais de estilos 3D para a NZ Engine.

Isolado em styles/ para não colidir com o trabalho paralelo em nzengine/.
Ver ../README.md, ../ANALISE-MECANICA.md e ../LICENCA-E-USO.md.
"""
from .catalog import build_catalog, taxonomy, find
from .presets import load_presets, to_scene_hint
from .render_demo import PACKS, contact_sheet

__all__ = ["build_catalog", "taxonomy", "find", "load_presets",
           "to_scene_hint", "PACKS", "contact_sheet"]
