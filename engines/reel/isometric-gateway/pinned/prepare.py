from hashlib import sha1
from pathlib import Path
expected={
'LICENSE':'bb58862b3ee49d80d51ec8b054cbd23a9f619087',
'styles/flat-and-sticker/isometric-2-5d/SKILL.md':'52fab8f22065a29023943cd9d9b643f7d34d21f6',
'styles/flat-and-sticker/isometric-2-5d/story.js':'b370024fe5d940881122b351c49416894c547c02',
'kit/story-kit.js':'46bb1c28b030a2e64519baba570974a88b7042e7',
'kit/pixel-font.js':'10558fdeb0cfb47fcc0f10c37a98a02c169dea6a'}
for f,h in expected.items():
 b=(Path('upstream')/f).read_bytes();assert sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()==h,f
s=(Path('upstream')/'styles/flat-and-sticker/isometric-2-5d/story.js').read_text()
# Extract exact template definitions of native 30° projection, shade, block, ground shadow, tree, ball, flat, slab, growth and background.
lines=s.splitlines();keys=('  const { seg,','  const iso =','  const tone =','  const block =','  const shadow =','  const tree =','  const ball =','  const flat =','  const slab =','  const grow =')
parts=[line for line in lines if line.startswith(keys)]
assert len(parts)==len(keys)
Path('story.js').write_text('(() => {\n'+'\n'.join(parts)+'\n'+Path('scene.js').read_text()+'\n})();\n')
print('Pinned MIT native projection, slab, tree, block, shade and Canvas runtime verified.')
