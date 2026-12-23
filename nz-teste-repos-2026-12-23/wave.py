import rigby

bones = [b.name for b in rigby.bones()]
print("BONES:", bones)
anim = rigby.add_animation("wave", duration=2.0)
for name in bones:
    low = name.lower()
    try:
        if "arm" in low or "hand" in low or "forearm" in low:
            for t, v in [(0, 0), (0.5, 35), (1.0, -20), (1.5, 35), (2.0, 0)]:
                anim.key(name, "rotate", t, v, curve="ease_in_out")
        elif "head" in low:
            for t, v in [(0, 0), (0.5, -8), (1.0, 8), (1.5, -8), (2.0, 0)]:
                anim.key(name, "rotate", t, v, curve="ease_in_out")
        elif "chest" in low or "torso" in low or "hip" in low:
            for t, v in [(0, (0, 0)), (0.5, (0, -12)), (1.0, (0, 0)), (1.5, (0, -12)), (2.0, (0, 0))]:
                anim.key(name, "translate", t, v, curve="ease_in_out")
    except Exception as e:
        print("key falhou", name, e)
print("wave ok")
