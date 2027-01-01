import copy,json
from read_seek import parse_seek
roi={"median":1.25,"near_fraction_lt_0_25":0,"tail":1.4}
valid={"frames":360,"fps":60,"duration":6,"source_unique":360,"band_rows_unique":360,"unique_seeks":8,"exact_rounds":2,"deterministic":True,"prewarm":16,"bar_geometry_checks":25920,"wave_point_checks":46080,"max_bar_geo_error":0.0,"max_wave_geo_error":0.0,"ring":roi,"wave":roi,"silent":True,"camera":"fixed native data view"}
def reject(text):
 try:parse_seek(text)
 except (ValueError,TypeError,json.JSONDecodeError):return
 raise AssertionError("Malformed seek accepted")
assert parse_seek(json.dumps(valid))==valid
# render-video --eval serializes the returned object once; an old explicit stringify produced this string.
reject(json.dumps(json.dumps(valid)))
reject(json.dumps(json.dumps(json.dumps(valid))))
for x in ("null","true","[]","{}",'{"frames":360,"frames":360}',"{broken"):reject(x)
for key,value in (("frames","360"),("frames",True),("fps",float("nan")),("silent","true"),("max_wave_geo_error",float("inf")),("camera",{}),("ring",json.dumps(roi)),("wave",{"median":1,"near_fraction_lt_0_25":2,"tail":1})):
 bad=copy.deepcopy(valid);bad[key]=value;reject(json.dumps(bad))
bad=copy.deepcopy(valid);bad["extra"]={"nested":1};reject(json.dumps(bad))
bad=copy.deepcopy(valid);bad.pop("ring");reject(json.dumps(bad))
print("PASS one JSON object; nested strings/duplicate keys/missing/extra/malformed/nonfinite fields fail closed")
