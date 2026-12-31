import math, unittest
from physics_gate import review

def trace(n=30,fps=30,move=lambda t:[t,0],pose=lambda t:[math.sin(t*6)],camera=lambda t:[0,0],anchor=lambda t:[0,0],scale=lambda t:[1,1],cuts=()):
    result=[]
    for i in range(n):
      t=i/fps
      result.append({'t':t,'shot':str(sum(i>=c for c in cuts)),'camera':camera(t),'actors':{'a':{'root':move(t),'pose':pose(t),'scale':scale(t),'anchors':{'foot':anchor(t)},'on_ground':['foot']}}})
    return result

def rules(**kwargs):
    return {'fps':30,'actors':{'a':kwargs}}
def codes(report):return set(x['code'] for x in report['issues'])

class PhysicsGateTest(unittest.TestCase):
 def test_continuous_and_planted_pass(self):
    self.assertFalse(codes(review(trace(),rules(max_speed=2,max_accel=10,contact_tolerance=.02,ground_y=0))))
 def test_teleport_acceleration_and_speed(self):
    self.assertIn('SPEED_LIMIT',codes(review(trace(move=lambda t:[0 if t<.5 else 1,0]),rules(max_speed=2,max_accel=8))))
    self.assertIn('ACCEL_LIMIT',codes(review(trace(move=lambda t:[0 if t<.5 else .2,0]),rules(max_speed=100,max_accel=8))))
 def test_cut_not_misread_as_world_teleport(self):
    r=review(trace(move=lambda t:[t if t<.5 else 15+t,0],cuts=[15]),rules(max_speed=2,max_accel=8))
    self.assertFalse(codes(r))
 def test_braking_opt_in(self):
    self.assertIn('BRAKE_LIMIT',codes(review(trace(move=lambda t:[2*t if t<.5 else 1,0]),rules(max_speed=3,max_accel=1000,max_braking=8))))
 def test_contact_penetration_hover_and_sliding(self):
    self.assertIn('GROUND_CONTACT',codes(review(trace(anchor=lambda t:[0,.12]),rules(contact_tolerance=.04,ground_y=0))))
    self.assertIn('GROUND_CONTACT',codes(review(trace(anchor=lambda t:[0,-.12]),rules(contact_tolerance=.04,ground_y=0))))
    self.assertIn('PLANTED_SLIDE',codes(review(trace(anchor=lambda t:[.8*t,0]),rules(plant_speed=.08,contact_tolerance=.04,ground_y=0))))
 def test_ballistic_only_in_declared_physical_airborne_interval(self):
    def throw(t):return [t,1+3*t-4.9*t*t]
    good=trace(move=throw);bad=trace(move=lambda t:[t,1+3*t])
    p=rules(ballistic={'start':0,'end':1,'gravity':9.8,'tolerance':.25,'horizontal_accel':.2})
    self.assertNotIn('BALLISTIC_ACCEL',codes(review(good,p)));self.assertIn('BALLISTIC_ACCEL',codes(review(bad,p)))
    self.assertFalse(codes(review(bad,rules())))
 def test_squash_uses_declared_area_vs_volume(self):
    p=rules(squash={'dimensions':2,'baseline':1,'tolerance':.10})
    self.assertFalse(codes(review(trace(scale=lambda t:[1.25,.8]),p)))
    self.assertIn('SQUASH_CONSERVATION',codes(review(trace(scale=lambda t:[1.25,1]),p)))
 def test_camera_does_not_mask_frozen_pose(self):
    bad=trace(n=45,pose=lambda t:[0,0],camera=lambda t:[t*2,0]);good=trace(n=45,camera=lambda t:[t*2,0],pose=lambda t:[math.sin(t*6),math.cos(t*6)])
    p=rules(pose_required={'start':0,'end':1.5,'min_change':.001,'hold_max':.5})
    self.assertIn('CAMERA_MASKS_STALE_POSE',codes(review(bad,p)))
    self.assertFalse(codes(review(good,p)))
 def test_held_pose_allowed_without_contract(self):
    self.assertFalse(codes(review(trace(pose=lambda t:[0],camera=lambda t:[t,0]),rules())))
 def test_aabb_pair_world_overlap_and_screen_occlusion_are_different(self):
    f=trace(n=3)
    for row in f:
      row['actors']['a']['world_box']=[0,0,1,1];row['actors']['a']['screen_box']=[0,0,1,1]
      row['actors']['b']={'root':[0,0],'world_box':[.5,0,1.5,1],'screen_box':[.5,0,1.5,1]}
    p={'fps':30,'actors':{'a':{},'b':{}},'pairs':[{'a':'a','b':'b','world':'separate','screen':'forbid','max_occluded':.1}]}
    self.assertTrue({'WORLD_OVERLAP','SCREEN_OCCLUSION'}.issubset(codes(review(f,p))))
    for row in f:row['actors']['b']['world_box']=[1,0,2,1]
    self.assertNotIn('WORLD_OVERLAP',codes(review(f,p)))
    self.assertIn('SCREEN_OCCLUSION',codes(review(f,p)))
    p['pairs'][0].update(world='intentional_contact',screen='allow');self.assertFalse(codes(review(f,p)))
 def test_pose_snap_is_not_hidden_by_continuous_root(self):
    f=trace(pose=lambda t:[0 if t<.5 else 8])
    self.assertIn('POSE_RATE',codes(review(f,rules(max_pose_rate=35))))
 def test_required_contact_cannot_be_empty(self):
    f=trace(n=3);f[1]['actors']['a']['on_ground']=[]
    self.assertIn('CONTACT_REQUIRED',codes(review(f,rules(ground_y=0,contact_required={'start':0,'end':.1}))))
 def test_missing_data_is_not_a_pass(self):
    f=trace(n=4)
    del f[2]['actors']['a']['pose']
    self.assertIn('MISSING_POSE',codes(review(f,rules(pose_required={'start':0,'end':1,'min_change':.001,'hold_max':.5}))))
 def test_frame_count_and_index_are_enforced_when_profile_requires_it(self):
    f=trace(n=4)
    for i,row in enumerate(f):row['frame']=i
    f[2]['frame']=3
    p=rules();p.update(expected_frame_count=5,require_frame_index=True)
    self.assertTrue({'FRAME_COUNT','FRAME_INDEX'}.issubset(codes(review(f,p))))
 def test_nonfinite_geometry_and_non_native_sample(self):
    f=trace(n=4);f[2]['actors']['a']['root']=[float('nan'),0];f[3]['t']=.8
    self.assertTrue({'BAD_ROOT','CADENCE'}.issubset(codes(review(f,rules()))))
 def test_missing_ground_anchor(self):
    f=trace(n=3);f[1]['actors']['a']['anchors']={}
    self.assertIn('MISSING_ANCHOR',codes(review(f,rules(ground_y=0,contact_tolerance=.02))))
 def test_anchoring_requires_metadata(self):
    f=trace(n=3);del f[2]['actors']['a']['on_ground']
    self.assertIn('MISSING_CONTACT_STATE',codes(review(f,rules(ground_y=0,contact_tolerance=.02))))
class HardeningTest(unittest.TestCase):
 def test_numeric_booleans_and_invalid_profiles(self):
    f=trace(n=4);f[1]['actors']['a']['root']=[True,0]
    self.assertIn('BAD_ROOT',codes(review(f,rules())))
    for p in ({'fps':True,'actors':{'a':{}}},{'fps':30,'actors':{}},rules(max_speeed=5),rules(plant_speed=.2),rules(ballistic={'start':1,'end':0,'gravity':9.8,'tolerance':.1,'horizontal_accel':.2})):
      with self.assertRaises(ValueError):review(trace(),p)
 def test_window_without_samples_and_insufficient_derivative(self):
    self.assertIn('EMPTY_WINDOW',codes(review(trace(n=4),rules(ballistic={'start':2,'end':3,'gravity':9.8,'tolerance':.2,'horizontal_accel':.3}))))
    self.assertIn('INSUFFICIENT_SAMPLES',codes(review(trace(n=1),rules(max_speed=4,max_accel=5))))
    self.assertIn('INSUFFICIENT_SAMPLES',codes(review(trace(n=2),rules(ballistic={'start':0,'end':1,'gravity':9.8,'tolerance':.2,'horizontal_accel':.3}))))
 def test_absolute_native_clock_and_bad_pose_dimensions(self):
    f=trace(n=4)
    for i,row in enumerate(f):row['frame']=i;row['t']+=1
    p=rules();p['require_frame_index']=True
    self.assertIn('FRAME_TIME',codes(review(f,p)))
    f=trace(n=4);f[2]['actors']['a']['pose']=[0,1,2];f[2]['camera']=[0,1,2]
    self.assertIn('POSE_DIMENSIONS',codes(review(f,rules(pose_required={'start':0,'end':1,'min_change':.01,'hold_max':.1}))))
    self.assertIn('CAMERA_DIMENSIONS',codes(review(f,rules(pose_required={'start':0,'end':1,'min_change':.01,'hold_max':.1}))))
 def test_missing_contact_id_and_empty_screen_box(self):
    f=trace(n=3);f[1]['actors']['a']['on_ground']=[True]
    self.assertIn('MISSING_CONTACT_STATE',codes(review(f,rules(ground_y=0))))
    for row in f:
      row['actors']['a']['screen_box']=[0,0,0,1]
      row['actors']['b']={'root':[0,0],'screen_box':[0,0,1,1]}
    p={'fps':30,'actors':{'a':{},'b':{}},'pairs':[{'a':'a','b':'b','screen':'forbid'}]}
    self.assertIn('MISSING_SCREEN_BOX',codes(review(f,p)))
 def test_explicit_not_evaluated_categories(self):
    r=review(trace(n=4),rules(max_speed=3))
    self.assertEqual(r['status'],'objective_checks_passed')
    self.assertEqual(r['artistic_QA'],'pending')
    self.assertFalse(r['publication'])
    self.assertIn('ground_contact',r['not_evaluated']['a'])
    self.assertIn('ballistic',r['not_evaluated']['a'])
    self.assertNotIn('root_speed',r['not_evaluated']['a'])
if __name__=='__main__':unittest.main()
