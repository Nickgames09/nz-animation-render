"""Lumi v7+ module for NZ Engine (original code, zero-cost, local).

Village / explorer / cyan footprints / top-hat shadow belong ONLY to the
Lumi mini-series. Curiosity shorts must use their own worlds (Nicolas,
2026-12-16). What this module exports for reuse is production quality:
articulated rig, 3-act parallax camera, clean captions, lipsync from the
voice envelope, contact/continuity QA.
"""
from .scene import Village, HOUSES
from .rig import Explorer, Pose
from .camera import Camera3Acts
from .captions import CaptionTrack
from .qa import qa_frame, qa_episode
from .render import EpisodeSpec, render_episode

__all__ = ["Village", "HOUSES", "Explorer", "Pose", "Camera3Acts",
           "CaptionTrack", "qa_frame", "qa_episode", "EpisodeSpec",
           "render_episode"]
__version__ = "7.1.0"
