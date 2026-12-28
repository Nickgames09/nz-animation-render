"""CLI da NZ Engine: validate | render | contact-sheet | cover | qa | frame"""
import argparse, json, sys, time
from pathlib import Path
from . import spec as spec_mod
from .render import Renderer, render_video
from . import audio as audio_mod
from . import qa as qa_mod

def _load_envelope(spec, spec_path):
    env_file = spec.get("audio", {}).get("envelope")
    if env_file:
        p = Path(spec_path).parent / env_file
        if p.exists():
            return json.loads(p.read_text())
    return None

def main(argv=None):
    ap = argparse.ArgumentParser(prog="nzengine", description="NZ Engine v1 — animação declarativa própria")
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("validate", "contact-sheet", "cover", "qa"):
        p = sub.add_parser(name); p.add_argument("spec")
        if name in ("contact-sheet", "cover", "qa"): p.add_argument("out_or_video")
        if name == "contact-sheet": p.add_argument("--step", type=float, default=0.5)
        if name == "cover": p.add_argument("--t", type=float, default=1.2)
    p = sub.add_parser("render"); p.add_argument("spec"); p.add_argument("out")
    p.add_argument("--workers", type=int, default=4)
    p.add_argument("--silent", action="store_true", help="sem áudio (só vídeo)")
    p = sub.add_parser("frame"); p.add_argument("spec"); p.add_argument("t", type=float); p.add_argument("out")
    args = ap.parse_args(argv)

    spec = spec_mod.load_spec(args.spec)
    if args.cmd == "validate":
        print(f"OK: {len(spec['scenes'])} cenas, {spec_mod.duration(spec):.2f}s, "
              f"{spec['meta']['width']}x{spec['meta']['height']}@{spec['meta']['fps']}")
        return 0
    if args.cmd == "frame":
        Renderer(spec, _load_envelope(spec, args.spec)).frame(args.t).save(args.out)
        print(args.out); return 0
    if args.cmd == "contact-sheet":
        Renderer(spec, _load_envelope(spec, args.spec)).contact_sheet(args.out_or_video, step=args.step)
        print(args.out_or_video); return 0
    if args.cmd == "cover":
        cov = spec.get("cover", {})
        Renderer(spec, _load_envelope(spec, args.spec)).cover(
            args.out_or_video, t=args.t, title=cov.get("title", spec["meta"]["title"]),
            subtitle=cov.get("subtitle", ""))
        print(args.out_or_video); return 0
    if args.cmd == "qa":
        checks = qa_mod.qa_video(spec, args.out_or_video)
        print(qa_mod.format_report(checks))
        return 0 if qa_mod.all_ok(checks) else 1
    if args.cmd == "render":
        t0 = time.time()
        spec_dir = Path(args.spec).parent
        narr_files = [spec_dir / f for f in spec.get("audio", {}).get("narration", [])]
        envelope = None; wav = None
        if narr_files and not args.silent:
            wav = Path(args.out).with_suffix(".mix.wav")
            envelope, durs = audio_mod.build_mix(spec, narr_files, wav)
            env_path = spec_dir / spec["audio"].get("envelope", "envelope.json")
            env_path.write_text(json.dumps(envelope))
            print(f"mix pronto; narração aparada por cena: {durs}")
        silent_out = Path(args.out).with_suffix(".silent.mp4") if wav else Path(args.out)
        info = render_video(spec, silent_out, envelope=envelope, workers=args.workers)
        print(f"vídeo: {info['frames']} frames em {time.time()-t0:.1f}s")
        if wav:
            m = audio_mod.mux_loudnorm(silent_out, wav, args.out)
            print(f"loudness final: {m['input_i']} LUFS TP {m['input_tp']} dB -> {args.out}")
        return 0
    return 2

if __name__ == "__main__":
    sys.exit(main())
