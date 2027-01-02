import unittest,hashlib
from source_qa import check_jpeg
ICC=b'fake-profile-for-parser-test';h=hashlib.sha256(ICC).hexdigest()
def seg(tag,p):return bytes([255,tag])+int(len(p)+2).to_bytes(2,'big')+p
def fake(w=720,height=1280,profile=ICC,duplicate=False):
 i=seg(0xe2,b'ICC_PROFILE\0'+bytes([1,1])+profile)
 sof=seg(0xc0,bytes([8])+height.to_bytes(2,'big')+w.to_bytes(2,'big')+bytes([1,1,0,0]))
 return b'\xff\xd8'+i+(i if duplicate else b'')+sof+b'\xff\xda\x00\x02data\xff\xd9'
class Test(unittest.TestCase):
 def test_good(self):check_jpeg(fake(),h)
 def test_dims(self):self.assertRaises(ValueError,check_jpeg,fake(721),h)
 def test_icc(self):self.assertRaises(ValueError,check_jpeg,fake(profile=b'other'),h)
 def test_dupe(self):self.assertRaises(ValueError,check_jpeg,fake(duplicate=True),h)
 def test_truncated(self):self.assertRaises(ValueError,check_jpeg,fake()[:-1],h)
