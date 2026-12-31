"""Silent 10 s proof using the existing NZ-Obby renderer; no mix, voice, or publication."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib,json,subprocess,tempfile,shutil,sys
import render
ROOT=Path(__file__).resolve().parent
FF=["ffmpeg","-nostdin","-v","error","-y"]
OUT=Path(sys.argv[1]).resolve()
OUT.mkdir(parents=True,exist_ok=True)
for cmd in ("g++","ffmpeg","ffprobe"):
    if not shutil.which(cmd):raise SystemExit(f"Missing existing runner tool: {cmd}")
def run(*x,**kw):subprocess.run([str(v) for v in x],check=True,**kw)
def validate(path,width,frames):
    p=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",path]))
    v=p["streams"]
    assert len(v)==1 and v[0]["codec_type"]=="video"
    assert (v[0]["width"],v[0]["height"],v[0]["r_frame_rate"],int(v[0]["nb_frames"]))==(width,width*16//9,"30/1",frames),v
    assert v[0]["color_space"]=="bt709",v[0].get("color_space")
    assert abs(float(p["format"]["duration"])-frames/30)<.05
    return p
with tempfile.TemporaryDirectory(prefix="nz-obby-proof-") as wd:
    tmp=Path(wd)
    # Tests are built against the same path the rendered rig uses.
    run("g++","-O2","-std=c++17","-I",ROOT/"src",ROOT/"src/proof_test.cpp","-o",tmp/"path-test")
    run(tmp/"path-test")
    render.config(ROOT/"proof_episode.json",tmp)
    exe=render.compile_scene(tmp,proof=True)
    # The unchanged film and legacy macro path still compile and draw a frame.
    legacy=tmp/"legacy"
    run("g++","-O2","-std=c++17","-DUI","-I",tmp,ROOT/"src/film.cpp","-l:libcairo.so.2","-o",legacy)
    run(legacy,"180","0.15",stdout=subprocess.DEVNULL)
    a=subprocess.check_output([str(exe),"288","2.40","8.9"])
    b=subprocess.check_output([str(exe),"288","2.40","8.9"])
    assert len(a)==288*512*4*2 and a==b
    print("Legacy smoke and 2-frame deterministic smoke passed",flush=True)
    def batch(j):
        frames=range(j*75,(j+1)*75);out=tmp/f"shot-{j}.mp4"
        stamps=[f"{n/30:.8f}" for n in frames]
        with subprocess.Popen([str(exe),"1080",*stamps],stdout=subprocess.PIPE) as proc:
            try:run(*FF,"-f","rawvideo","-pix_fmt","bgra","-video_size","1080x1920","-framerate",30,"-i","-","-an","-vf","scale=1080:1920:out_color_matrix=bt709,format=yuv420p","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-c:v","libx264","-crf",19,"-preset","veryfast","-threads",2,out,stdin=proc.stdout)
            finally:
                proc.stdout.close()
                if proc.wait():raise RuntimeError("native render failed")
        validate(out,1080,75)
        print(f"Batch {j+1}/4 complete",flush=True)
    with ThreadPoolExecutor(max_workers=2) as pool:list(pool.map(batch,range(4)))
    (tmp/"concat.txt").write_text("".join(f"file 'shot-{i}.mp4'\n" for i in range(4)))
    master=OUT/"obby-cristais-master.mp4"
    run(*FF,"-f","concat","-safe",1,"-i",tmp/"concat.txt","-an","-c","copy","-movflags","+faststart",master)
    full=validate(master,1080,300)
    review=OUT/"obby-cristais.mp4"
    run(*FF,"-i",master,"-an","-vf","scale=720:1280:flags=lanczos","-c:v","libx264","-crf",24,"-preset","fast","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-movflags","+faststart",review)
    proxy=validate(review,720,300)
    run(*FF,"-i",review,"-vf","fps=1,scale=216:384,tile=5x2","-frames:v",1,OUT/"contact.jpg")
    quality=subprocess.run(["ffmpeg","-nostdin","-hide_banner","-i",str(review),"-vf","freezedetect=n=-50dB:d=0.8,blackdetect=d=0.25:pix_th=0.10","-an","-f","null","-"],capture_output=True,text=True,check=True)
    (OUT/"quality.log").write_text(quality.stderr)
    assert "freeze_start" not in quality.stderr and "black_start" not in quality.stderr
    (OUT/"ffprobe-master.json").write_text(json.dumps(full,indent=2))
    (OUT/"ffprobe-proxy.json").write_text(json.dumps(proxy,indent=2))
    files=[ROOT/"proof_episode.json",ROOT/"proof_render.py",*sorted((ROOT/"src").glob("*.h")),*sorted((ROOT/"src").glob("*.cpp"))]
    receipt={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
    receipt["review_sha256"]=hashlib.sha256(review.read_bytes()).hexdigest()
    receipt["master_sha256"]=hashlib.sha256(master.read_bytes()).hexdigest()
    receipt["publication"]=False;receipt["sound"]="none";receipt["art_approved"]=False
    (OUT/"receipt.json").write_text(json.dumps(receipt,indent=2))
    # Full master is checked before it is discarded; private preview is only artifact video.
    master.unlink()
print("10 seconds / 300 frames / Full HD + mobile BT.709 / silent / QA visual pending")
