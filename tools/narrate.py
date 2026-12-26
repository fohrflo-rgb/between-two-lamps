"""Speaks media/making.json and media/trailer.json with a free Kokoro voice, on this computer. Usage: KOKORO=<folder with model> python tools/narrate.py [voice]"""
import json, os, pathlib, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
here = pathlib.Path(__file__).resolve().parent.parent; out = here / "media/voice"; out.mkdir(parents=True, exist_ok=True); k = pathlib.Path(os.environ["KOKORO"]); tts = Kokoro(str(k / "kokoro-v1.0.onnx"), str(k / "voices-v1.0.bin")); timing = {}
before = json.loads((out / "timing.json").read_text()) if (out / "timing.json").exists() else {}
for part in [p for f in ("making", "trailer") for p in json.loads((here / f"media/{f}.json").read_text())]:
    timing[part["id"]] = []
    for n, line in enumerate(part["lines"]):
        old = next((o for o in before.get(part["id"], []) if o["text"] == line.replace("A I", "AI") and o["file"] == f"{part['id']}-{n}.wav"), None)
        if old: timing[part["id"]].append(old); continue
        x, rate = tts.create(line, voice=sys.argv[1] if len(sys.argv) > 1 else "am_michael", speed=1.0, lang="en-us"); loud = np.flatnonzero(np.abs(x) > .01); x = x[max(0, loud[0] - 800): loud[-1] + 2400]; name = f"{part['id']}-{n}.wav"; sf.write(out / name, x / np.abs(x).max() * .85, rate); timing[part["id"]].append(dict(file=name, text=line.replace("A I", "AI"), seconds=round(len(x) / rate, 3)))
(out / "timing.json").write_text(json.dumps(timing, indent=1)); print(round(sum(l["seconds"] for p in timing.values() for l in p), 1), "Sekunden Sprache")
