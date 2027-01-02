import unittest,copy
from bundle import status
from intake import Error
S={'estado':'validated_test_only','office_route_active':False,'publicacao':False,'engine_request_sha256':'a'}
V={'status':'PASS_TECNICO_REVIEW_ONLY','art_approved':False,'publication':False,'validated_engine_request_sha256':'a'}
Q={'frames':240,'fps':60,'duration':4,'unique':240,'color':'BT.709','audio':False,'publication':False,'art_approved':False}
J={'source_frames':240,'source_unique':240,'fps':60}
A={'status':'GEOMETRIC_MOTION_PASS_NOT_PIXELS','frames':240,'publication':False}
class T(unittest.TestCase):
 def test_fixture_status(self):status(S,V,Q,J,A)
 def neg(self,i,key,v):
  a=copy.deepcopy([S,V,Q,J,A]);a[i][key]=v;self.assertRaises(Error,status,*a)
 def test_wrong_hash(self):self.neg(1,'validated_engine_request_sha256','other')
 def test_fake_pass(self):self.neg(1,'status','PREPARADO')
 def test_publication(self):self.neg(2,'publication',True)
 def test_frames(self):self.neg(2,'frames',239)
 def test_source_unique(self):self.neg(3,'source_unique',239)
 def test_no_acting(self):self.neg(4,'status','pending')
 def test_activate(self):self.neg(0,'office_route_active',True)
