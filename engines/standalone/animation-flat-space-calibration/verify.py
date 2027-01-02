from pathlib import Path
import hashlib,sys
sha=lambda b:hashlib.sha256(b).hexdigest()
base=Path(sys.argv[1]);raw=(base/'skills/kurzgesagt/template.html').read_bytes();assert sha(raw)=='ceffa5eeddfe6c917448b657067c113a2dc3b87964a039072c7093623021e175'
src=raw.decode();helper=src[src.index('const NS'):src.index('// ---------------------------------------------- stars')]+src[src.index('const pg'):src.index('const earth = planet')]
assert sha(src[src.index('function planet'):src.index('const earth = planet')].encode())=='9b4f6a761ccf21a941478ecd91887fe8ca6e4319b6c75f05f796a5225f7d4e65'
assert helper.encode()==Path('native-helper.js').read_bytes()
for f,p,h in [('LICENSE-MIT.txt','LICENSE','657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7'),('package.json','kit/package.json','8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6'),('package-lock.json','kit/package-lock.json','1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f')]:
 assert sha(Path(f).read_bytes())==sha((base/p).read_bytes())==h
