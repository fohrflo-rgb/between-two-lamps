"""Speaks every line of the game with two free Kokoro voices, on this computer. Usage: KOKORO=<folder with model> python tools/voices.py"""
import json, os, pathlib, subprocess, numpy as np
from kokoro_onnx import Kokoro
here = pathlib.Path(__file__).resolve().parent.parent; out = here / "public/voices"; out.mkdir(parents=True, exist_ok=True); k = pathlib.Path(os.environ["KOKORO"])
levels = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", f"import {{LEVELS}} from '{here}/src/levels.js'; console.log(JSON.stringify(LEVELS.map(l=>({{before:l.before,after:l.after}}))))"]))
tts, long = Kokoro(str(k / "kokoro-v1.0.onnx"), str(k / "voices-v1.0.bin")), {}; VOICE = {"a": ("bf_emma", 0.88), "b": ("bm_george", 0.9)}
for n, l in enumerate(levels):
    for which in ("before", "after"):
        for i, (who, text) in enumerate(l[which]):
            voice, speed = VOICE[who]; x, rate = tts.create(text, voice=voice, speed=speed, lang="en-gb"); loud = np.flatnonzero(np.abs(x) > .01); x = x[max(0, loud[0] - 600): loud[-1] + 3000]; x = x / np.abs(x).max() * .8; name = f"{n}-{which}-{i}"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", "-b:a", "56k", str(out / f"{name}.mp3")], input=x.astype("<f4").tobytes(), check=True); long[name] = round(len(x) / rate, 2)
(here / "src/voices.json").write_text(json.dumps(long)); print(len(long), "Zeilen", round(sum(long.values())), "Sekunden")
