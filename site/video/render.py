"""Check and render the lesson films.

    python site/video/render.py check [Film ...]                  layout problems and pacing, without drawing
    python site/video/render.py [--audio PATH] [Film ...]         render, then mux narration
    python site/video/render.py sheet Film out.png                a contact sheet of the finished film

Needs Manim Community 0.22. By default the narration is taken from the film being
replaced (so the voice and captions stay exactly as they are); pass --audio PATH
to supply narration when rendering a new film.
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


def mux(silent, name, audio_path=None):
    """Join the new picture with narration from audio_path or the existing film, copying the audio untouched."""
    out = PUBLIC / f"{name}.mp4"
    audio_src = Path(audio_path) if audio_path is not None else out
    if not audio_src.exists():
        if audio_path is not None:
            raise FileNotFoundError(f"Audio input not found for {name}: {audio_src}")
        raise FileNotFoundError(
            f"No existing film at {out} to copy narration from for {name}; "
            f"pass --audio <path> (or audio_path=...) to supply narration for a new film."
        )
    import av
    out.parent.mkdir(parents=True, exist_ok=True)
    part = out.with_suffix(".new.mp4")
    try:
        with av.open(str(silent)) as video, av.open(str(audio_src)) as old, av.open(str(part), "w", options={"movflags": "faststart"}) as new:
            if not old.streams.audio:
                raise ValueError(f"Audio input {audio_src} contains no audio stream for {name}")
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
            video_len = float(video.duration / av.time_base) if video.duration is not None else None
            audio_len = (
                float(old.duration / av.time_base) if old.duration is not None
                else (float(said.duration * said.time_base) if said.duration is not None and said.time_base is not None else None)
            )
            lengths = [video_len, audio_len]
        if lengths[0] is not None and lengths[1] is not None:
            assert abs(lengths[0] - lengths[1]) < 1.0, (name, lengths)
        part.replace(out)
    except Exception:
        part.unlink(missing_ok=True)
        raise
    return lengths


def render(name, audio_path=None):
    media = Path(tempfile.gettempdir()) / "comprog-films" / name
    env = {**os.environ, "PYTHONPATH": os.pathsep.join([str(HERE), str(HERE / "films")])}
    done = subprocess.run([sys.executable, "-m", "manim", "render", "-r", "1280,720", "--fps", "24", "--media_dir", str(media), "--progress_bar", "none",
                           "-v", "ERROR", "-o", name, str(HERE / "films" / (films()[name] + ".py")), name], env=env, capture_output=True, text=True)
    clips = [p for p in media.rglob(name + ".mp4") if "partial" not in str(p)]
    if done.returncode or not clips:
        return f"{name} FAILED\n{(done.stderr or done.stdout)[-1500:]}"
    try:
        return f"{name} {mux(max(clips, key=lambda p: p.stat().st_mtime), name, audio_path=audio_path)}"
    except (FileNotFoundError, ValueError) as error:
        return f"{name} FAILED: {error}"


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
        audio_path = None
        names = []
        i = 0
        while i < len(args):
            arg = args[i]
            if arg == "--audio":
                if i + 1 >= len(args):
                    print("ERROR: --audio requires a file path", file=sys.stderr)
                    sys.exit(2)
                audio_path = args[i + 1]
                i += 2
            elif arg.startswith("--audio="):
                audio_path = arg.split("=", 1)[1]
                i += 1
            else:
                names.append(arg)
                i += 1
        target_names = names or sorted(films())
        if audio_path is not None and len(target_names) > 1:
            print("ERROR: --audio can only be used when rendering a single film", file=sys.stderr)
            sys.exit(2)
        failed = False
        with ThreadPoolExecutor(max(1, (os.cpu_count() or 4) * 3 // 4)) as pool:
            for line in pool.map(lambda n: render(n, audio_path=audio_path), target_names):
                print(line, flush=True)
                if " FAILED" in line:
                    failed = True
        if failed:
            sys.exit(1)
