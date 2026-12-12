"""Check and render the lesson films.

    python site/video/render.py check [Film ...]    layout problems and pacing, without drawing
    python site/video/render.py [Film ...]          render, then put back the original narration
    python site/video/render.py sheet Film out.png  a contact sheet of the finished film

Needs Manim Community 0.22. The narration is taken from the film being replaced,
so the voice and captions stay exactly as they are.
"""
import importlib
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parent / "public"
sys.path[:0] = [str(HERE), str(HERE / "films")]
MODULES = sorted(p.stem for p in (HERE / "films").glob("*.py"))


def films():
    import kit
    return {name: module for module in MODULES for name, item in vars(importlib.import_module(module)).items()
            if isinstance(item, type) and issubclass(item, kit.Film) and item is not kit.Film and item.__module__ == module}


def check(names):
    import kit
    bad = 0
    for name in names:
        film = getattr(importlib.import_module(films()[name]), name)()
        for i, marks in enumerate(kit.timing(name)):
            try:
                counts, problems = film.rehearse(getattr(film, f"s{i}")())
            except Exception as error:
                import traceback
                where = traceback.extract_tb(error.__traceback__)
                spot = next((f"{Path(f.filename).name}:{f.lineno}" for f in reversed(where) if "films" in f.filename), "")
                problems, counts = [f"CRASH {type(error).__name__}: {error} {spot}"], {}
            used = sorted(counts)
            for k, s in enumerate(used):
                a = marks[s] if k else marks[0]
                b = marks[used[k + 1]] if k + 1 < len(used) else marks[-1]
                pace = (b - a) / counts[s]
                if not 0.45 <= pace <= 3.6:
                    problems.append(f"pace: sentence {s} has {counts[s]} steps in {b - a:.1f}s ({pace:.1f}s each)")
            bad += len(problems)
            for p in problems[:8]:
                print(f"{name} s{i}: {p}")
    print(len(names), "films,", bad, "problems")
    return bad


def mux(silent, name):
    """Join the new picture with the narration of the current film, copying the audio untouched."""
    import av
    out = PUBLIC / f"{name}.mp4"
    part = out.with_suffix(".new.mp4")
    with av.open(str(silent)) as video, av.open(str(out)) as old, av.open(str(part), "w", options={"movflags": "faststart"}) as new:
        shown, said = video.streams.video[0], old.streams.audio[0]
        picture = new.add_stream("libx264", rate=shown.average_rate, options={"crf": "27", "preset": "slow", "tune": "animation"})
        picture.width, picture.height, picture.pix_fmt = shown.width, shown.height, "yuv420p"
        voice = new.add_stream_from_template(said)
        packets = [p for p in old.demux(said) if p.dts is not None]
        for frame in video.decode(shown):
            while packets and packets[0].dts * packets[0].time_base <= frame.time:
                packet = packets.pop(0)
                packet.stream = voice
                new.mux(packet)
            new.mux(picture.encode(frame.reformat(format="yuv420p")))
        new.mux(picture.encode())
        for packet in packets:
            packet.stream = voice
            new.mux(packet)
        lengths = [float(video.duration / av.time_base), float(old.duration / av.time_base)]
    assert abs(lengths[0] - lengths[1]) < 1.0, (name, lengths)
    part.replace(out)
    return lengths


def render(name):
    media = Path(tempfile.gettempdir()) / "comprog-films" / name
    env = {**os.environ, "PYTHONPATH": os.pathsep.join([str(HERE), str(HERE / "films")])}
    done = subprocess.run([sys.executable, "-m", "manim", "render", "-r", "1280,720", "--fps", "24", "--media_dir", str(media), "--progress_bar", "none",
                           "-v", "ERROR", "-o", name, str(HERE / "films" / (films()[name] + ".py")), name], env=env, capture_output=True, text=True)
    clips = [p for p in media.rglob(name + ".mp4") if "partial" not in str(p)]
    if done.returncode or not clips:
        return f"{name} FAILED\n{(done.stderr or done.stdout)[-1500:]}"
    return f"{name} {mux(max(clips, key=lambda p: p.stat().st_mtime), name)}"


def sheet(name, out, every=2.5, columns=6):
    import av
    from PIL import Image
    frames, due = [], 0
    with av.open(str(PUBLIC / f"{name}.mp4")) as clip:
        for frame in clip.decode(video=0):
            if frame.time >= due:
                frames.append(frame.to_image().resize((480, 270)))
                due += every
    page = Image.new("RGB", (480 * columns, 270 * -(-len(frames) // columns)))
    for i, f in enumerate(frames):
        page.paste(f, (480 * (i % columns), 270 * (i // columns)))
    page.save(out)


if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] == ["check"]:
        sys.exit(bool(check(args[1:] or sorted(films()))))
    elif args[:1] == ["sheet"]:
        sheet(*args[1:3])
    else:
        with ThreadPoolExecutor(max(1, (os.cpu_count() or 4) * 3 // 4)) as pool:
            for line in pool.map(render, args or sorted(films())):
                print(line, flush=True)
