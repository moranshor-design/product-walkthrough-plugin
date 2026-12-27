"""Records lines with a Kokoro voice: python record.py <voice> <lines.json> <output folder> <kokoro folder>"""
import json, sys, soundfile as sf
from kokoro_onnx import Kokoro
voice, lines, out, home = sys.argv[1:5]
k = Kokoro(f"{home}/kokoro-v1.0.onnx", f"{home}/voices-v1.0.bin")
for name, text in json.load(open(lines, encoding="utf8")):
    audio, rate = k.create(text, voice=voice, speed=0.95, lang="en-gb" if voice[0] == "b" else "en-us")
    sf.write(f"{out}/{name}.wav", audio, rate)
