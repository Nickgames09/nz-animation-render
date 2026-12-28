import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from nzengine.lumi import Explorer, Pose, Camera3Acts
from nzengine.lumi.qa import qa_frame

def test_contact_and_lantern_hand():
    ex = Explorer()
    for i in range(120):
        p = Pose(walk=1.0, phase=i * 0.1)
        j = ex.pose_joints(p, i / 60)
        assert qa_frame(j, 150, i / 60) == []

def test_camera_no_jumps():
    cam = Camera3Acts(); zooms = [cam.state(i / 60)[0] for i in range(912)]
    assert all(abs(b - a) <= 0.02 for a, b in zip(zooms, zooms[1:]))
