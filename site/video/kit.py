"""Engine and drawing kit for the lesson films.

A film has one method per section (s0..s3). Each is a generator:

    yield 1                       the steps that follow belong to sentence 1
    yield "caption", anim, ...    one step: what is happening, and how it looks

Steps are spread over the time that sentence takes to say, read from the film's
captions, so the picture keeps moving with the voice. Films replay real
algorithms, so every value on screen is computed, not drawn by hand.
"""
import json
import re
from pathlib import Path

import numpy as np
from manim import (
    DOWN, LEFT, RIGHT, UP, AnimationGroup, Arrow, Circle, Create, CurvedArrow, FadeIn,
    FadeOut, Line, Polygon, RoundedRectangle, Scene, Text, Transform, VGroup, VMobject,
    config, smooth,
)

from manim.animation.animation import prepare_animation

ROOT = Path(__file__).resolve().parent
LESSONS = json.loads((ROOT / "lessons.json").read_text(encoding="utf-8-sig"))

BG, CARD, LINE = "#171717", "#242424", "#4A4A4A"
INK, SOFT = "#F2F2EF", "#A1A1AA"
GREEN, RED, AMBER, BLUE, VIOLET = "#46C94C", "#F26B61", "#F5B942", "#60A5FA", "#C084FC"
config.background_color = BG

# state -> stroke, fill, text
STATES = {
    "idle": (LINE, CARD, INK), "dim": ("#2E2E2E", "#1B1B1B", "#5C5C62"),
    "on": (GREEN, "#17361A", "#B9F5BC"), "bad": (RED, "#3A1B19", "#FFC1BB"),
    "warn": (AMBER, "#3A2E12", "#FFE2A3"), "blue": (BLUE, "#16294A", "#BBD8FF"),
    "violet": (VIOLET, "#2D1C44", "#E4CCFF"),
}
MONO, SANS = "Consolas", "Segoe UI"


def text(value, size=26, color=INK, width=None, font=MONO, weight="NORMAL"):
    value = str(value)
    if not value.strip():
        return VMobject().set_opacity(0)
    m = Text(value, font=font, font_size=size, color=color, weight=weight, disable_ligatures=True)
    if width and m.width > width:
        m.scale_to_fit_width(width)
    m.is_label = value
    return m.set_z_index(4)


def note(value, x=0, y=0, size=26, color=INK, width=None, left=False):
    m = text(value, size, color, width)
    return m.move_to([x, y, 0], aligned_edge=LEFT if left else np.zeros(3))


def show(*mobs, shift=None):
    return [FadeIn(m, shift=shift) if shift is not None else FadeIn(m) for m in mobs]


def hide(*mobs):
    return [FadeOut(m) for m in mobs]


def box(x, y, w, h, state="idle", radius=0.07):
    stroke, fill, _ = STATES[state]
    return RoundedRectangle(width=w, height=h, corner_radius=radius, stroke_color=stroke, stroke_width=2.4,
                            fill_color=fill, fill_opacity=1).move_to([x, y, 0]).set_z_index(1)


def arrow(a, b, color=SOFT, width=4):
    return Arrow([*a, 0], [*b, 0], buff=0, color=color, stroke_width=width,
                 max_tip_length_to_length_ratio=0.25, tip_length=0.2).set_z_index(2)


def line(a, b, color=SOFT, width=3):
    return Line([*a, 0], [*b, 0], color=color, stroke_width=width).set_z_index(0)


def spread(places, sx=1.0, sy=1.0, dx=0.0, dy=0.0):
    """Stretch and move a layout."""
    return {k: (x * sx + dx, y * sy + dy) for k, (x, y) in places.items()}


class Item:
    """A box with a label. Both parts are separate so each can be animated alone."""

    def __init__(self, value, x, y, w=0.8, h=0.7, state="idle", size=26, round=False):
        self.x, self.y, self.w, self.h, self.size, self.value, self.state = x, y, w, h, size, value, state
        self.box = (Circle(radius=w / 2).move_to([x, y, 0]).set_z_index(1) if round else box(x, y, w, h, state))
        stroke, fill, ink = STATES[state]
        if round:
            self.box.set_stroke(stroke, 2.6).set_fill(fill, 1)
        self.label = text(value, size, ink, w - 0.12).move_to([x, y, 0])
        self.box.is_box = True

    @property
    def parts(self):
        return [self.box, self.label]

    def show(self, shift=None):
        return show(*self.parts, shift=shift)

    def hide(self):
        return hide(*self.parts)

    def mark(self, state):
        if state == self.state:
            return []
        self.state = state
        stroke, fill, ink = STATES[state]
        return [self.box.animate.set_stroke(stroke).set_fill(fill, 1), self.label.animate.set_color(ink)]

    def set(self, value, state=None):
        if str(value) == str(self.value):
            return self.mark(state) if state else []
        old, self.value = self.label, value
        state = state or self.state
        stroke, fill, ink = STATES[state]
        self.label = text(value, self.size, ink, self.w - 0.12).move_to([self.x, self.y, 0])
        out = [FadeOut(old, shift=UP * 0.15), FadeIn(self.label, shift=UP * 0.15)]
        if state != self.state:
            self.state = state
            out.append(self.box.animate.set_stroke(stroke).set_fill(fill, 1))
        return out

    def move(self, x, y):
        dx, dy = x - self.x, y - self.y
        self.x, self.y = x, y
        return [p.animate.shift([dx, dy, 0]) for p in self.parts] if dx or dy else []


class Cells:
    """An array: boxes in a row with indices, named pointers and highlighted ranges."""

    def __init__(self, values, x=0, y=0.6, w=0.8, h=0.7, gap=0.08, name=None, index=True, size=26, start=0, states=None):
        self.w, self.h, self.gap, self.y = w, h, gap, y
        n = len(values)
        self.left = x - (n * w + (n - 1) * gap) / 2 + w / 2
        self.items = [Item(v, self.at(i), y, w, h, (states or {}).get(i, "idle"), size) for i, v in enumerate(values)]
        self.extra = []
        if index:
            labels = index if isinstance(index, (list, tuple)) else [i + start for i in range(n)]
            self.extra += [note(t, self.at(i), y - h / 2 - 0.2, 18, SOFT, w + gap) for i, t in enumerate(labels)]
        if name:
            tag = text(name, 24, SOFT)
            self.extra.append(tag.move_to([self.at(0) - w / 2 - 0.25 - tag.width / 2, y, 0]))
        self.pins, self.frames = {}, {}

    def at(self, i):
        return self.left + i * (self.w + self.gap)

    def __len__(self):
        return len(self.items)

    def show(self):
        parts = [p for item in self.items for p in item.parts] + self.extra
        return show(*parts)

    def mark(self, where, state):
        where = [where] if isinstance(where, int) else where
        return [a for i in where if 0 <= i < len(self.items) for a in self.items[i].mark(state)]

    def only(self, where, state, rest="idle"):
        where = {where} if isinstance(where, int) else set(where)
        return [a for i, item in enumerate(self.items) for a in item.mark(state if i in where else rest)]

    def set(self, i, value, state=None):
        return self.items[i].set(value, state)

    def pin(self, name, i, color=GREEN, up=True):
        """Put or move a named pointer above (or below) index i."""
        side = 1 if up else -1
        y = self.y + side * (self.h / 2 + (0.1 if up else 0.42))
        x = self.at(i)
        if name in self.pins:
            mobs, old = self.pins[name]
            self.pins[name] = (mobs, x)
            return [m.animate.shift([x - old, 0, 0]) for m in mobs] if abs(x - old) > 1e-6 else []
        tip = Polygon([x, y, 0], [x - 0.12, y + side * 0.2, 0], [x + 0.12, y + side * 0.2, 0],
                      stroke_width=0, fill_color=color, fill_opacity=1).set_z_index(3)
        label = note(name, x, y + side * 0.4, 22, color)
        self.pins[name] = ([tip, label], x)
        return show(tip, label)

    def unpin(self, *names):
        return [a for n in names if n in self.pins for a in hide(*self.pins.pop(n)[0])]

    def frame(self, l, r, color=GREEN, name="window"):
        """Outline the range [l, r]; call again to move it. An empty range hides it."""
        if r < l:
            return hide(self.frames.pop(name)) if name in self.frames else []
        width = (r - l) * (self.w + self.gap) + self.w + 0.16
        new = RoundedRectangle(width=width, height=self.h + 0.18, corner_radius=0.09, stroke_color=color, stroke_width=4,
                               fill_color=color, fill_opacity=0.1).move_to([(self.at(l) + self.at(r)) / 2, self.y, 0]).set_z_index(3)
        if name in self.frames:
            return [Transform(self.frames[name], new)]
        self.frames[name] = new
        return [Create(new)]

    def swap(self, i, j):
        a, b = self.items[i], self.items[j]
        self.items[i], self.items[j] = b, a
        ax, bx = a.x, b.x
        return a.move(bx, a.y) + b.move(ax, b.y)

    def hide(self):
        mobs = [p for item in self.items for p in item.parts] + self.extra
        mobs += [m for pin, _ in self.pins.values() for m in pin] + list(self.frames.values())
        return hide(*mobs)


class Grid:
    """A table addressed by (row, column), with optional headers."""

    def __init__(self, rows, x=0, y=0, w=0.8, h=0.62, gap=0.06, rows_at=None, cols_at=None, size=24, states=None):
        self.n, self.m = len(rows), max(map(len, rows))
        self.x0 = x - (self.m * w + (self.m - 1) * gap) / 2 + w / 2
        self.y0 = y + (self.n * h + (self.n - 1) * gap) / 2 - h / 2
        self.w, self.h, self.gap = w, h, gap
        self.items = {(r, c): Item(v, *self.at(r, c), w, h, (states or {}).get((r, c), "idle"), size)
                      for r, row in enumerate(rows) for c, v in enumerate(row) if v is not None}
        self.extra = [note(t, self.x0 - w / 2 - 0.35, self.at(r, 0)[1], 20, SOFT, 0.6) for r, t in enumerate(rows_at or [])]
        self.extra += [note(t, self.at(0, c)[0], self.y0 + h / 2 + 0.25, 20, SOFT, w) for c, t in enumerate(cols_at or [])]

    def at(self, r, c):
        return self.x0 + c * (self.w + self.gap), self.y0 - r * (self.h + self.gap)

    def show(self):
        return show(*[p for item in self.items.values() for p in item.parts], *self.extra)

    def mark(self, where, state):
        where = [where] if isinstance(where, tuple) else where
        return [a for key in where if key in self.items for a in self.items[key].mark(state)]

    def only(self, where, state, rest="idle"):
        where = {where} if isinstance(where, tuple) else set(where)
        return [a for key, item in self.items.items() for a in item.mark(state if key in where else rest)]

    def set(self, r, c, value, state=None):
        return self.items[r, c].set(value, state)

    def hide(self):
        return hide(*[p for item in self.items.values() for p in item.parts], *self.extra)


class Graph:
    """Nodes at fixed places, edges with optional weights, and a tag beside each node."""

    def __init__(self, places, edges, directed=False, r=0.42, size=30, labels=None, tag_at=None):
        self.places, self.directed, self.r = places, directed, r
        self.nodes = {k: Item((labels or {}).get(k, k), *p, 2 * r, 2 * r, size=size, round=True) for k, p in places.items()}
        self.edges, self.weights, self.tags = {}, {}, {}
        self.tag_at = tag_at or {}
        for e in edges:
            self.build_edge(*e)

    def build_edge(self, u, v, weight=None):
        a, b = np.array([*self.places[u], 0.0]), np.array([*self.places[v], 0.0])
        d = (b - a) / np.linalg.norm(b - a)
        s, t = a + d * (self.r + 0.02), b - d * (self.r + 0.05)
        if self.directed and (v, u) in self.edges:
            m = CurvedArrow(s, t, angle=-0.6, color=LINE, stroke_width=4, tip_length=0.18).set_z_index(0)
        elif self.directed:
            m = arrow(s[:2], t[:2], LINE).set_z_index(0)
        else:
            m = line(s[:2], t[:2], LINE, 4)
        self.edges[u, v] = m
        if weight is not None:
            side = np.array([-d[1], d[0], 0]) * 0.27
            if side[1] < 0 or (abs(side[1]) < 1e-6 and side[0] < 0):
                side = -side
            self.weights[u, v] = text(weight, 26, AMBER).move_to((a + b) / 2 + side)
        return m

    def key(self, u, v):
        return (u, v) if (u, v) in self.edges else (v, u)

    def show(self, edges=True):
        out = [p for n in self.nodes.values() for p in n.parts]
        if edges:
            out += [*self.edges.values(), *self.weights.values()]
        return show(*out)

    def show_edge(self, u, v):
        k = self.key(u, v)
        return [Create(self.edges[k])] + show(*([self.weights[k]] if k in self.weights else []))

    def mark(self, nodes, state):
        nodes = nodes if isinstance(nodes, (list, set)) else [nodes]
        return [a for n in nodes for a in self.nodes[n].mark(state)]

    def edge(self, u, v, color=GREEN, width=8):
        return [self.edges[self.key(u, v)].animate.set_stroke(color, width).set_fill(color)] if self.directed else \
               [self.edges[self.key(u, v)].animate.set_stroke(color, width)]

    def cut(self, u, v):
        k = self.key(u, v)
        return hide(self.edges.pop(k), *([self.weights.pop(k)] if k in self.weights else []))

    def tag(self, node, value, color=BLUE):
        dx, dy = self.tag_at.get(node, (0, self.r + 0.26))
        new = note(value, self.places[node][0] + dx, self.places[node][1] + dy, 26, color)
        old = self.tags.get(node)
        self.tags[node] = new
        return (hide(old) if old is not None else []) + show(new)


class Row:
    """A stack, queue or list that grows and shrinks."""

    def __init__(self, title, x=-5.6, y=-1.6, w=0.8, h=0.62, gap=0.08, size=24, title_w=None, empty=True):
        self.x, self.y, self.w, self.h, self.gap, self.size = x, y, w, h, gap, size
        self.title = note(title, x, y, 27, SOFT, left=True)
        self.start = x + (title_w or self.title.width + 0.35) + w / 2
        self.items = []

    def show(self):
        return show(self.title)

    def at(self, i):
        return self.start + i * (self.w + self.gap)

    def push(self, value, state="idle", front=False):
        i = 0 if front else len(self.items)
        item = Item(value, self.at(i), self.y, self.w, self.h, state, self.size)
        self.items.insert(i, item)
        return item.show(shift=DOWN * 0.3) + self.settle()

    def settle(self):
        return [a for i, item in enumerate(self.items) if abs(item.x - self.at(i)) > 1e-6 for a in item.move(self.at(i), self.y)]

    def pop(self, i=-1):
        item = self.items.pop(i)
        return [FadeOut(p, shift=UP * 0.3) for p in item.parts] + self.settle()

    def insert(self, i, value, state="idle"):
        item = Item(value, self.at(i), self.y, self.w, self.h, state, self.size)
        self.items.insert(i, item)
        return item.show(shift=DOWN * 0.3) + self.settle()

    def mark(self, i, state):
        return self.items[i].mark(state)

    def clear(self):
        out = [a for item in self.items for a in item.hide()]
        self.items = []
        return out


class Vars:
    """Named values that change."""

    def __init__(self, names, x=4.2, y=1.6, gap=0.6, size=30):
        self.x, self.y, self.gap, self.size = x, y, gap, size
        self.names = list(names)
        self.values = {}

    def set(self, **changes):
        out = []
        for name, value in changes.items():
            y = self.y - self.names.index(name) * self.gap
            line_ = note(f"{name} = {value}", self.x, y, self.size, AMBER, left=True)
            old = self.values.get(name)
            if old is not None:
                if old.is_label == line_.is_label:
                    continue
                out += hide(old)
            self.values[name] = line_
            out += show(line_)
        return out


class Code:
    """A short piece of pseudocode with the running line highlighted."""

    def __init__(self, lines, x=2.4, y=1.9, size=24, gap=0.5, width=4.6):
        self.x, self.y, self.gap = x, y, gap
        self.width = width
        self.lines = []
        for i, value in enumerate(lines):
            depth = (len(value) - len(value.lstrip())) * 0.13
            self.lines.append(note(value.strip(), x + 0.15 + depth, y - i * gap, size, INK, width - 0.25 - depth, left=True))
        h = len(lines) * gap + 0.16
        self.panel = RoundedRectangle(width=width, height=h, corner_radius=0.08, stroke_color=LINE, stroke_width=1.5,
                                      fill_color="#101010", fill_opacity=1).move_to([x + width / 2, y - h / 2 + gap / 2 + 0.08, 0]).set_z_index(0)
        self.bar = None

    def show(self):
        return show(self.panel, *self.lines)

    def at(self, i):
        target = [self.x + self.width / 2, self.y - i * self.gap, 0]
        if self.bar is None:
            self.bar = RoundedRectangle(width=self.width - 0.1, height=self.gap, corner_radius=0.05, stroke_width=0,
                                        fill_color=GREEN, fill_opacity=0.28).move_to(target).set_z_index(2)
            return show(self.bar)
        return [self.bar.animate.move_to(target)]


class Spans:
    """Intervals drawn on a ruler."""

    def __init__(self, spans, lo, hi, x0=-5.4, x1=5.4, top=1.9, gap=0.5, ruler=None, labels=None, step=1):
        self.map = lambda t: x0 + (t - lo) * (x1 - x0) / (hi - lo)
        self.spans = spans
        self.items = []
        for i, (s, e) in enumerate(spans):
            a, b = self.map(s), self.map(e)
            self.items.append(Item((labels or [f"{s}-{e}" for s, e in spans])[i], (a + b) / 2, top - i * gap, b - a, gap - 0.1, size=20))
        self.ruler_y = ruler if ruler is not None else top - len(spans) * gap - 0.15
        self.axis = [line((x0, self.ruler_y), (x1, self.ruler_y), LINE)]
        self.axis += [note(t, self.map(t), self.ruler_y - 0.25, 18, SOFT) for t in range(lo, hi + 1, step)]

    def show(self):
        return show(*self.axis) + [a for i in self.items for a in i.show()]

    def mark(self, i, state):
        return self.items[i].mark(state)


class Bars:
    """A histogram."""

    def __init__(self, values, x=0, base=-1.7, w=0.8, unit=0.5, gap=0.06, label=True):
        self.values, self.base, self.w, self.unit, self.gap = values, base, w, unit, gap
        n = len(values)
        self.left = x - (n * w + (n - 1) * gap) / 2 + w / 2
        self.boxes = [RoundedRectangle(width=w, height=v * unit, corner_radius=0.04, stroke_color=LINE, stroke_width=2,
                                       fill_color=CARD, fill_opacity=1).move_to([self.at(i), base + v * unit / 2, 0]).set_z_index(1)
                      for i, v in enumerate(values)]
        self.labels = [note(v, self.at(i), base - 0.25, 22, SOFT) for i, v in enumerate(values)] if label else []

    def at(self, i):
        return self.left + i * (self.w + self.gap)

    def show(self):
        return show(*self.boxes, *self.labels, shift=UP * 0.2)

    def mark(self, where, state):
        where = [where] if isinstance(where, int) else where
        stroke, fill, _ = STATES[state]
        return [self.boxes[i].animate.set_stroke(stroke).set_fill(fill, 1) for i in where]

    def area(self, l, r, h, color=GREEN):
        width = (r - l) * (self.w + self.gap) + self.w
        return RoundedRectangle(width=width, height=h * self.unit, corner_radius=0.02, stroke_color=color, stroke_width=4, fill_color=color,
                                fill_opacity=0.25).move_to([(self.at(l) + self.at(r)) / 2, self.base + h * self.unit / 2, 0]).set_z_index(3)


class Plot:
    """A curve y = f(t) on t in [lo, hi]."""

    def __init__(self, f, lo, hi, x0=-5.2, x1=5.2, y0=-1.8, y1=1.8, color=BLUE):
        ts = np.linspace(lo, hi, 160)
        vs = [f(t) for t in ts]
        low, high = min(vs), max(vs)
        self.f, self.y0, self.y1 = f, y0, y1
        self.px = lambda t: x0 + (t - lo) * (x1 - x0) / (hi - lo)
        self.py = lambda v: y0 + (v - low) * (y1 - y0) / (high - low)
        self.curve = VMobject(stroke_color=color, stroke_width=5).set_points_smoothly(
            [np.array([self.px(t), self.py(v), 0]) for t, v in zip(ts, vs)]).set_z_index(1)
        self.axis = line((x0, y0 - 0.15), (x1, y0 - 0.15), LINE)
        self.pins = {}

    def show(self):
        return [Create(self.curve), *show(self.axis)]

    def pin(self, name, t, color=GREEN, value=False):
        x, y = self.px(t), self.py(self.f(t))
        stem = line((x, self.y0 - 0.15), (x, y), color, 3).set_z_index(2)
        dot = Circle(radius=0.11, stroke_width=0, fill_color=color, fill_opacity=1).move_to([x, y, 0]).set_z_index(3)
        label = note(name, x, self.y0 - 0.45, 22, color)
        new = [stem, dot, label]
        old = self.pins.get(name)
        if old:
            return [Transform(o, n) for o, n in zip(old, new)]
        self.pins[name] = new
        return show(*new)

    def unpin(self, *names):
        return [a for n in names if n in self.pins for a in hide(*self.pins.pop(n))]

    def shade(self, a, b, color=RED):
        x0, x1 = self.px(a), self.px(b)
        return RoundedRectangle(width=max(0.01, x1 - x0), height=self.y1 - self.y0 + 0.3, corner_radius=0.01, stroke_width=0, fill_color=color,
                                fill_opacity=0.16).move_to([(x0 + x1) / 2, (self.y0 + self.y1) / 2, 0]).set_z_index(0)


def flat(parts):
    for p in parts:
        if isinstance(p, (list, tuple)):
            yield from flat(p)
        elif p is not None:
            yield p


def seconds(stamp):
    h, m, s = stamp.split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)


def timing(name):
    """Section -> start times of its sentences, plus the start of the next section, from the captions."""
    vtt = (ROOT.parent / "public" / f"{name}.vtt").read_text(encoding="utf-8")
    cues = [(seconds(a), seconds(b)) for a, b in re.findall(r"(\S+) --> (\S+)", vtt)]
    sections, at = [], 0
    for _, _, narration in LESSONS[name]:
        n = len([s for s in re.split(r"(?<=[.!?])\s+", narration.strip()) if s.strip()])
        sections.append([start for start, _ in cues[at:at + n]] + [cues[at + n - 1][1]])
        at += n
    assert at == len(cues), name
    return [s + [sections[i + 1][0] if i + 1 < len(sections) else s[-1] + 0.3] for i, s in enumerate(sections)]


class Film(Scene):
    def steps(self, generator):
        """(sentence, caption, animations) for each step."""
        sentence = 0
        for item in generator:
            if isinstance(item, int):
                sentence = item
                continue
            item = item if isinstance(item, tuple) else (item,)
            caption = item[0] if item and isinstance(item[0], str) else None
            yield sentence, caption, list(flat(item[1:] if caption is not None else item))

    def rehearse(self, generator):
        """Run a section without drawing, to learn how many steps each sentence has and check the layout."""
        counts, problems, visible = {}, [], []
        for sentence, caption, anims in self.steps(generator):
            counts[sentence] = counts.get(sentence, 0) + 1
            for a in map(prepare_animation, anims):
                a.begin()
                a.finish()
                if a.is_remover():
                    visible = [m for m in visible if m is not a.mobject]
                elif not any(m is a.mobject for m in visible):
                    visible.append(a.mobject)
            if caption and len(caption) > 78:
                problems.append(f"caption too long ({len(caption)}): {caption}")
            labels = [m for m in visible if getattr(m, "is_label", None)]
            boxes = [(m.is_label, m.get_left()[0], m.get_right()[0], m.get_bottom()[1], m.get_top()[1]) for m in labels]
            for n, l, r, b, t in boxes:
                if l < -7.0 or r > 7.0 or b < -2.8 or t > 2.86:
                    if not any(p.startswith(f"outside: {n!r}") for p in problems):
                        problems.append(f"outside: {n!r} [{l:.1f},{r:.1f}]x[{b:.1f},{t:.1f}] at {caption!r}")
            for i, (n, l, r, b, t) in enumerate(boxes):
                for m in visible:
                    if getattr(m, "is_box", False):
                        l2, r2, b2, t2 = m.get_left()[0], m.get_right()[0], m.get_bottom()[1], m.get_top()[1]
                        outside = l < l2 - 0.03 or r > r2 + 0.03 or b < b2 - 0.06 or t > t2 + 0.06
                        if outside and min(r, r2) - max(l, l2) > 0.05 and min(t, t2) - max(b, b2) > 0.08:
                            if not any(p.startswith(f"label on a box: {n!r}") for p in problems):
                                problems.append(f"label on a box: {n!r} at {caption!r}")
                for n2, l2, r2, b2, t2 in boxes[:i]:
                    if min(r, r2) - max(l, l2) > 0.04 and min(t, t2) - max(b, b2) > 0.04:
                        if not any(p.startswith(f"overlap: {n!r} and {n2!r}") for p in problems):
                            problems.append(f"overlap: {n!r} and {n2!r} at {caption!r}")
        return counts, list(dict.fromkeys(problems))

    def construct(self):
        name = type(self).__name__
        for i, marks in enumerate(timing(name)):
            title, _, _ = LESSONS[name][i]
            counts, _ = self.rehearse(getattr(self, f"s{i}")())
            head = [note(f"{i + 1}/4", -6.6, 3.4, 24, GREEN, left=True), text(title, 36, font=SANS, weight="BOLD")]
            head[1].move_to([-5.75, 3.4, 0], aligned_edge=LEFT)
            rule = line((-6.6, 2.95), (6.6, 2.95), LINE, 1.5)
            end = marks[-1]
            caption = None
            first = True
            used = sorted(counts)
            # A sentence without steps of its own lends its time to the one before it.
            spans = {s: (marks[s] if k else marks[0], marks[used[k + 1]] if k + 1 < len(used) else end - 0.3)
                     for k, s in enumerate(used)}
            done = dict.fromkeys(used, 0)
            for sentence, words, anims in self.steps(getattr(self, f"s{i}")()):
                done[sentence] += 1
                a, b = spans[sentence]
                until = a + (b - a) * done[sentence] / counts[sentence]
                room = until - self.time
                if first:
                    anims = show(*head, rule) + anims
                    first = False
                if words is not None:
                    new = note(words, 0, -3.35, 31, INK, 13.2)
                    if caption is not None:
                        self.remove(caption)
                    if caption is None:
                        anims = show(new) + anims
                    else:
                        self.add(new)
                    caption = new
                length = max(1 / 30, min(1.0, room * 0.65)) if room > 0.1 else 1 / 30
                if anims:
                    self.play(AnimationGroup(*map(prepare_animation, anims)), run_time=length, rate_func=smooth)
                if until - self.time > 1 / 30:
                    self.wait(until - self.time)
            self.play(*[FadeOut(m) for m in self.mobjects], run_time=max(1 / 30, end - self.time))
