"""Strict single-serialization native seek receipt reader. No threshold changes."""
import json,math
from pathlib import Path
INT_FIELDS={"frames","fps","source_unique","band_rows_unique","unique_seeks","exact_rounds","prewarm","bar_geometry_checks","wave_point_checks"}
NUM_FIELDS={"duration","max_bar_geo_error","max_wave_geo_error"}
BOOL_FIELDS={"deterministic","silent"}
NESTED={"ring","wave"}
KEYS=INT_FIELDS|NUM_FIELDS|BOOL_FIELDS|NESTED|{"camera"}
def _pairs(pairs):
 obj={}
 for k,v in pairs:
  if k in obj:raise ValueError("Duplicate seek JSON key: "+k)
  obj[k]=v
 return obj
def _bad_constant(value):
 raise ValueError("Nonfinite seek value: "+value)
def _finite(value):
 return type(value) in (int,float) and math.isfinite(value)
def parse_seek(text):
 s=json.loads(text,object_pairs_hook=_pairs,parse_constant=_bad_constant)
 if type(s) is not dict or set(s)!=KEYS:raise ValueError("Seek reporter must emit exactly one JSON object with native schema, not nested JSON or other type")
 if any(type(s[k]) is not int or s[k]<0 for k in INT_FIELDS):raise ValueError("Invalid seek integer field")
 if any(not _finite(s[k]) or s[k]<0 for k in NUM_FIELDS):raise ValueError("Invalid seek numeric field")
 if any(type(s[k]) is not bool for k in BOOL_FIELDS):raise ValueError("Invalid seek boolean field")
 if s["camera"]!="fixed native data view":raise ValueError("Invalid native camera declaration")
 for k in NESTED:
  m=s[k]
  if type(m) is not dict or set(m)!={"median","near_fraction_lt_0_25","tail"}:raise ValueError("Malformed seek ROI "+k)
  if any(not _finite(v) or v<0 for v in m.values()) or m["near_fraction_lt_0_25"]>1:raise ValueError("Invalid seek ROI values "+k)
 return s
def read_seek(path):return parse_seek(Path(path).read_text(encoding="utf-8"))
if __name__=="__main__":
 import sys
 read_seek(sys.argv[1]);print("PASS native seek JSON object type/schema")
