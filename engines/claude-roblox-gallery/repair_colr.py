"""Narrow repair of verified V2 artifact's MP4 container color box only.
Actual source was explicitly converted to limited-range BT.709 by the free
runner. Caller MUST confirm coded H.264 VUI and exact decoded pixels on runner.
No change to compressed samples, sizes, offsets, audio or video data.
"""
import hashlib, struct, sys
from pathlib import Path
PIN="7de93b43b7ed977da3f4d310c76a1affe496a3f226e502a79c1e33f502022a62"
def entries(data,start,end):
 while start<end:
  if start+8>end:raise ValueError("Truncated atom")
  size,kind=struct.unpack_from(">I4s",data,start);header=8
  if size==1:
   if start+16>end:raise ValueError("Truncated extended size")
   size=struct.unpack_from(">Q",data,start+8)[0];header=16
  elif size==0:size=end-start
  if size<header or start+size>end:raise ValueError("Invalid atom size")
  yield kind,start,start+size,start+header
  start+=size

def unique(data,parent,kind,skip=0):
 items=[x for x in entries(data,parent[3]+skip,parent[2]) if x[0]==kind]
 if len(items)!=1:raise ValueError("Expected unique "+kind.decode())
 return items[0]
def repair(data):
 if hashlib.sha256(data).hexdigest()!=PIN:raise ValueError("Not original V2 video")
 box=(b'root',0,len(data),0)
 for kind,skip in [(b'moov',0),(b'trak',0),(b'mdia',0),(b'minf',0),(b'stbl',0),(b'stsd',0),(b'avc1',8),(b'colr',78)]:box=unique(data,box,kind,skip)
 _,start,end,payload=box
 if data[payload:payload+4]!=b'prof':raise ValueError("Expected ICC prof atom")
 nclx=struct.pack(">I4s4sHHHB",19,b"colr",b"nclx",1,1,1,0)
 remaining=end-start-len(nclx)
 if remaining<8:raise ValueError("Insufficient reserved bytes")
 free=struct.pack(">I4s",remaining,b"free")+bytes(remaining-8)
 result=data[:start]+nclx+free+data[end:]
 assert len(result)==len(data)
 return result
if __name__=="__main__":
 old=Path(sys.argv[1]);new=Path(sys.argv[2])
 if new.exists():raise ValueError("Never overwrite source")
 new.write_bytes(repair(old.read_bytes()))
