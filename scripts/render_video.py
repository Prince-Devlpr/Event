"""Render 1080p animated explainer video with synchronized voiceover for Q-Agent Studio (Track 8)."""

from __future__ import annotations

import math
import os
import subprocess
import wave
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

WIDTH, HEIGHT = 1920, 1080
FPS = 24
PADDING_AFTER_SPEECH = 0.75

AUDIO_DIR = Path(
    r"C:\Users\PRINCE\.gemini\antigravity\brain\0421167b-b33e-4450-8a87-7e587943ae24\scratch\audio"
)
SCRATCH_DIR = Path(
    r"C:\Users\PRINCE\.gemini\antigravity\brain\0421167b-b33e-4450-8a87-7e587943ae24\scratch"
)
OUTPUT_MP4 = Path(r"c:\event\docs\q-agent-studio-explainer.mp4")

FONT_DIR = Path(r"C:\Windows\Fonts")

# Theme colors
BG_TOP = (12, 20, 38)
BG_BOT = (7, 11, 20)
PANEL = (14, 21, 38)
PANEL_ALT = (19, 28, 49)
BORDER = (38, 53, 88)
TEXT = (232, 239, 249)
MUTED = (148, 165, 199)
CYAN = (56, 189, 248)
PURPLE = (168, 85, 247)
GREEN = (34, 197, 94)
AMBER = (245, 158, 11)
RED = (239, 68, 68)
DARK_CODE = (6, 10, 18)


def load_font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_DIR / name), size)


F_H1 = load_font("segoeuib.ttf", 52)
F_H2 = load_font("segoeuib.ttf", 34)
F_H3 = load_font("segoeuib.ttf", 26)
F_BODY = load_font("segoeui.ttf", 23)
F_SMALL = load_font("segoeui.ttf", 19)
F_BADGE = load_font("segoeuib.ttf", 18)
F_MONO = load_font("consola.ttf", 20)
F_MONO_B = load_font("consolab.ttf", 21)
F_BIG_NUM = load_font("segoeuib.ttf", 64)


def ease(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def clamp01(x: float) -> float:
    return max(0.0, min(1.0, x))


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def make_base_bg() -> Image.Image:
    y_grad = np.linspace(0.0, 1.0, HEIGHT)[:, None, None]
    top = np.array(BG_TOP, dtype=np.float32)[None, None, :]
    bot = np.array(BG_BOT, dtype=np.float32)[None, None, :]
    arr = (top * (1.0 - y_grad) + bot * y_grad).astype(np.uint8)
    arr = np.repeat(arr, WIDTH, axis=1)
    img = Image.fromarray(arr, mode="RGB")
    draw = ImageDraw.Draw(img)
    for gx in range(40, WIDTH, 60):
        for gy in range(110, HEIGHT - 70, 60):
            draw.ellipse((gx - 1, gy - 1, gx + 1, gy + 1), fill=(25, 38, 66))
    return img


BASE_BG = make_base_bg()


def draw_chrome(
    img: Image.Image,
    scene_num: int,
    scene_title: str,
    global_progress: float,
    elapsed_sec: float,
    total_sec: float,
) -> ImageDraw.ImageDraw:
    draw = ImageDraw.Draw(img)
    # Header bar
    draw.rectangle((0, 0, WIDTH, 84), fill=(9, 14, 26))
    draw.line((0, 84, WIDTH, 84), fill=BORDER, width=2)

    draw.rounded_rectangle((48, 22, 515, 62), radius=20, fill=(18, 36, 62), outline=CYAN, width=1)
    draw.text((68, 30), "TRACK 8 • AGENTIC AI IN QUANTUM COMPUTING", font=F_BADGE, fill=CYAN)

    draw.text((545, 26), f"Q-Agent Studio  |  {scene_title}", font=F_H3, fill=TEXT)

    pill_text = f"Scene {scene_num} / 6"
    draw.rounded_rectangle((WIDTH - 205, 22, WIDTH - 48, 62), radius=20, fill=PANEL_ALT, outline=BORDER, width=1)
    draw.text((WIDTH - 172, 30), pill_text, font=F_BADGE, fill=MUTED)

    # Bottom progress bar
    draw.rectangle((0, HEIGHT - 44, WIDTH, HEIGHT), fill=(9, 14, 26))
    draw.line((0, HEIGHT - 44, WIDTH, HEIGHT - 44), fill=BORDER, width=1)
    bar_x0, bar_x1 = 48, WIDTH - 230
    draw.rounded_rectangle((bar_x0, HEIGHT - 27, bar_x1, HEIGHT - 17), radius=5, fill=PANEL_ALT)
    fill_x = int(lerp(bar_x0, bar_x1, clamp01(global_progress)))
    if fill_x > bar_x0 + 4:
        draw.rounded_rectangle((bar_x0, HEIGHT - 27, fill_x, HEIGHT - 17), radius=5, fill=CYAN)

    mins_e, secs_e = divmod(int(elapsed_sec), 60)
    mins_t, secs_t = divmod(int(total_sec), 60)
    draw.text((WIDTH - 205, HEIGHT - 34), f"{mins_e}:{secs_e:02d} / {mins_t}:{secs_t:02d}", font=F_MONO, fill=MUTED)
    return draw


def draw_panel(draw: ImageDraw.ImageDraw, box: tuple[int, int, int, int], outline=BORDER, fill=PANEL, width=2):
    draw.rounded_rectangle(box, radius=18, fill=fill, outline=outline, width=width)


def draw_dashed_line(draw: ImageDraw.ImageDraw, p1, p2, color, width=4, dash=14, gap=10):
    x1, y1 = p1
    x2, y2 = p2
    dist = math.hypot(x2 - x1, y2 - y1)
    if dist < 1:
        return
    dx, dy = (x2 - x1) / dist, (y2 - y1) / dist
    pos = 0.0
    while pos < dist:
        end = min(dist, pos + dash)
        draw.line((x1 + dx * pos, y1 + dy * pos, x1 + dx * end, y1 + dy * end), fill=color, width=width)
        pos += dash + gap


def draw_dashed_arc(draw: ImageDraw.ImageDraw, p1, p2, ctrl_y_offset: float, color, progress=1.0, width=4):
    steps = 40
    pts = []
    mx = (p1[0] + p2[0]) / 2.0
    my = (p1[1] + p2[1]) / 2.0 + ctrl_y_offset
    max_i = int(steps * clamp01(progress))
    for i in range(max_i + 1):
        t = i / steps
        x = (1 - t) ** 2 * p1[0] + 2 * (1 - t) * t * mx + t**2 * p2[0]
        y = (1 - t) ** 2 * p1[1] + 2 * (1 - t) * t * my + t**2 * p2[1]
        pts.append((x, y))
    for i in range(0, len(pts) - 1, 2):
        draw.line((pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]), fill=color, width=width)


def draw_qubit_node(draw: ImageDraw.ImageDraw, cx: int, cy: int, label: str, sub: str | None, stroke=CYAN, fill=(19, 36, 66)):
    r = 42
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=fill, outline=stroke, width=4)
    if sub:
        draw.text((cx - 18, cy - 26), label, font=F_H3, fill=TEXT)
        draw.text((cx - 19, cy + 4), sub, font=F_MONO_B, fill=stroke)
    else:
        draw.text((cx - 18, cy - 15), label, font=F_H3, fill=TEXT)


# ---------------------------------------------------------------------------
# Scene Renderers (local_t in [0, 1])
# ---------------------------------------------------------------------------

def render_scene1(img: Image.Image, draw: ImageDraw.ImageDraw, local_t: float):
    draw.text((70, 118), "The NISQ Hardware Connectivity Bottleneck", font=F_H1, fill=TEXT)
    draw.text(
        (70, 184),
        "Why textbook logical circuits fail on real superconducting chips without topology-aware routing",
        font=F_BODY,
        fill=MUTED,
    )

    # Left panel: Logical GHZ Circuit
    draw_panel(draw, (70, 245, 920, 740))
    draw.text((105, 275), "1. Textbook 3-Qubit GHZ Circuit (Logical)", font=F_H2, fill=CYAN)
    draw.text((105, 322), "|GHZ> = (|000> + |111>) / sqrt(2)", font=F_MONO_B, fill=MUTED)

    wires_y = [415, 515, 615]
    for idx, wy in enumerate(wires_y):
        draw.text((112, wy - 14), f"q{idx}", font=F_MONO_B, fill=CYAN)
        draw.line((170, wy, 860, wy), fill=(48, 68, 108), width=4)

    # Gate 1: H(q0)
    gx1 = 280
    draw.rounded_rectangle((gx1 - 36, wires_y[0] - 34, gx1 + 36, wires_y[0] + 34), radius=10, fill=(20, 42, 78), outline=CYAN, width=3)
    draw.text((gx1 - 11, wires_y[0] - 18), "H", font=F_H2, fill=TEXT)

    # Gate 2: CNOT(q0, q1)
    if local_t > 0.15:
        gx2 = 460
        draw.line((gx2, wires_y[0], gx2, wires_y[1]), fill=CYAN, width=5)
        draw.ellipse((gx2 - 11, wires_y[0] - 11, gx2 + 11, wires_y[0] + 11), fill=CYAN)
        draw.ellipse((gx2 - 22, wires_y[1] - 22, gx2 + 22, wires_y[1] + 22), fill=PANEL, outline=CYAN, width=4)
        draw.line((gx2 - 13, wires_y[1], gx2 + 13, wires_y[1]), fill=CYAN, width=4)
        draw.line((gx2, wires_y[1] - 13, gx2, wires_y[1] + 13), fill=CYAN, width=4)

    # Gate 3: CNOT(q0, q2) - Violation!
    if local_t > 0.30:
        gx3 = 670
        draw_dashed_line(draw, (gx3, wires_y[0]), (gx3, wires_y[2]), RED, width=5)
        draw.ellipse((gx3 - 11, wires_y[0] - 11, gx3 + 11, wires_y[0] + 11), fill=RED)
        draw.ellipse((gx3 - 22, wires_y[2] - 22, gx3 + 22, wires_y[2] + 22), fill=PANEL, outline=RED, width=4)
        draw.line((gx3 - 13, wires_y[2], gx3 + 13, wires_y[2]), fill=RED, width=4)
        draw.line((gx3, wires_y[2] - 13, gx3, wires_y[2] + 13), fill=RED, width=4)
        draw.rounded_rectangle((gx3 - 102, wires_y[0] - 78, gx3 + 102, wires_y[0] - 42), radius=8, fill=(85, 20, 26), outline=RED, width=2)
        draw.text((gx3 - 86, wires_y[0] - 72), "VIOLATION (2 HOPS)", font=F_BADGE, fill=(254, 202, 202))

    # Right panel: Linear-5 Chip
    draw_panel(draw, (960, 245, 1850, 740))
    draw.text((995, 275), "2. Linear-5 Superconducting Chip", font=F_H2, fill=PURPLE)
    draw.text((995, 322), "Allowed Couplers: (Q0-Q1), (Q1-Q2), (Q2-Q3), (Q3-Q4)", font=F_MONO, fill=MUTED)

    xs = [1065, 1235, 1405, 1575, 1745]
    cy = 505
    for i in range(4):
        col = AMBER if (local_t > 0.60 and i == 0) else CYAN if (local_t > 0.15 and i == 0) else (55, 76, 118)
        draw.line((xs[i], cy, xs[i + 1], cy), fill=col, width=7)

    if local_t > 0.35:
        arc_p = ease((local_t - 0.35) / 0.25)
        draw_dashed_arc(draw, (xs[0], cy - 44), (xs[2], cy - 44), -120, RED, progress=arc_p, width=5)
        if arc_p > 0.7:
            draw.text((1165, 385), "No Direct Q0 ↔ Q2 Coupler!", font=F_BADGE, fill=(252, 165, 165))

    for i, x in enumerate(xs):
        sub = f"(q{i})" if i < 3 else None
        stroke = CYAN if i < 3 else BORDER
        draw_qubit_node(draw, x, cy, f"Q{i}", sub, stroke=stroke)

    # Bottom Callout Banner: SWAP Cost
    if local_t > 0.55:
        reveal = ease((local_t - 0.55) / 0.2)
        y_off = int((1.0 - reveal) * 24)
        draw_panel(draw, (70, 775 + y_off, 1850, 990 + y_off), outline=AMBER, fill=(28, 22, 16))
        draw.text((110, 805 + y_off), "Naive Routing Penalty:  1 Inserted SWAP = 3 Native CNOTs", font=F_H2, fill=AMBER)
        draw.text(
            (110, 862 + y_off),
            "Naive mapping forces SWAP(Q0, Q1) before executing CNOT(Q1, Q2):   2 Logical CNOTs  →  5 Effective CNOTs (+150% 2Q Gate Overhead)",
            font=F_BODY,
            fill=TEXT,
        )
        draw.text(
            (110, 912 + y_off),
            "Each extra 2-qubit gate compounds depolarizing & crosstalk errors, dropping estimated hardware fidelity.",
            font=F_SMALL,
            fill=MUTED,
        )


def render_scene2(img: Image.Image, draw: ImageDraw.ImageDraw, local_t: float):
    draw.text((70, 118), "The 5-Stage Autonomous Agentic Workflow", font=F_H1, fill=TEXT)
    draw.text(
        (70, 184),
        "Closing the loop between LLM synthesis, statevector verification, and hardware-aware refinement",
        font=F_BODY,
        fill=MUTED,
    )

    stages = [
        ("1. Plan", "Parse prompt, qubit count & coupling constraints", "Layout planning & hub selection", CYAN),
        ("2. Generate", "Emit logical gates via Gemini JSON schema", "7 / 3 logical gates • Depth 3", CYAN),
        ("3. Simulate", "Evaluate 2ⁿ statevector & noisy shot counts", "Baseline naive: 5 eff. CNOTs", PURPLE),
        ("4. Analyze", "Detect non-adjacent couplers & CNOT overhead", "1 Violation flagged on Linear-5", AMBER),
        ("5. Refine", "Remap layout, route SWAPs & cancel pairs", "Refined: 2 CNOTs • 100% Fidelity", GREEN),
    ]

    active_idx = min(4, int(local_t * 5.2))
    box_w = 322
    gap = 40
    start_x = 70

    # Animated traveling beam behind boxes
    beam_end = int(lerp(start_x + 150, start_x + 4 * (box_w + gap) + 150, clamp01(local_t * 1.1)))
    draw.line((start_x + 150, 410, beam_end, 410), fill=CYAN, width=6)
    draw.ellipse((beam_end - 12, 398, beam_end + 12, 422), fill=TEXT, outline=CYAN, width=4)

    for idx, (title, desc, badge, accent) in enumerate(stages):
        x0 = start_x + idx * (box_w + gap)
        y0, x1, y1 = 275, x0 + box_w, 550
        is_lit = idx <= active_idx
        is_cur = idx == active_idx
        outline = accent if is_cur else (CYAN if is_lit else BORDER)
        fill = (20, 32, 58) if is_cur else PANEL
        draw_panel(draw, (x0, y0, x1, y1), outline=outline, fill=fill, width=4 if is_cur else 2)

        draw.text((x0 + 24, y0 + 28), title, font=F_H2, fill=accent if is_lit else MUTED)
        # Wrap desc cleanly
        words = desc.split()
        lines, cur = [], ""
        for w in words:
            if len(cur + " " + w) <= 24:
                cur = (cur + " " + w).strip()
            else:
                lines.append(cur)
                cur = w
        if cur:
            lines.append(cur)
        for li, ln in enumerate(lines[:3]):
            draw.text((x0 + 24, y0 + 88 + li * 32), ln, font=F_SMALL, fill=TEXT if is_lit else MUTED)

        draw.rounded_rectangle((x0 + 20, y1 - 62, x1 - 20, y1 - 22), radius=10, fill=DARK_CODE, outline=outline, width=1)
        draw.text((x0 + 32, y1 - 52), badge, font=F_BADGE, fill=accent if is_lit else MUTED)

    # Active Inspector Box
    cur_stage = stages[active_idx]
    draw_panel(draw, (70, 615, 1850, 965), outline=cur_stage[3], fill=PANEL_ALT)
    draw.text((110, 650), f"Active Stage Inspector — {cur_stage[0]}", font=F_H2, fill=cur_stage[3])
    inspector_notes = [
        [
            "• Extracts target topology: Linear-5 (1D Superconducting Chain: Q0-Q1-Q2-Q3-Q4).",
            "• Identifies entanglement hub qubit q0 requiring connections to both q1 and q2.",
            "• Prepares hardware error profile (1Q = 0.10%, 2Q = 1.80%, Readout = 1.20%).",
        ],
        [
            "• Calls Gemini 2.5 Flash (or deterministic local synthesizer) with strict responseSchema.",
            "• Emits structured JSON gates: H(q0), CNOT(q0, q1), CNOT(q0, q2).",
            "• Zero regex parsing needed—every gate name and integer qubit index is schema-validated.",
        ],
        [
            "• Runs 2^n exact complex statevector simulation (|000> = 50%, |111> = 50%).",
            "• Simulates 1024 shots under hardware depolarizing noise channel.",
            "• Evaluates naive identity routing baseline: 1 SWAP inserted = 5 effective CNOTs.",
        ],
        [
            "• Scans all 2-qubit gates against Linear-5 physical adjacency matrix.",
            "• Flags CNOT(q0, q2) as a 2-hop coupling violation (no direct Q0-Q2 coupler).",
            "• Triggers the Refine optimization pass to eliminate unnecessary SWAP overhead.",
        ],
        [
            "• Synthesizes optimal layout [q0→Q1, q1→Q0, q2→Q2] — placing hub q0 on center Q1.",
            "• Cuts effective CNOTs from 5 down to 2 (-60%), removing all SWAPs.",
            "• Unpermutes physical statevector to prove 100.0% logical state fidelity.",
        ],
    ]
    for i, line in enumerate(inspector_notes[active_idx]):
        draw.text((110, 725 + i * 58), line, font=F_BODY, fill=TEXT)


def render_scene3(img: Image.Image, draw: ImageDraw.ImageDraw, local_t: float):
    draw.text((70, 118), "Gemini API & Prompt Engineering Ablation", font=F_H1, fill=TEXT)
    draw.text(
        (70, 184),
        "Why coupling-map context injection + responseSchema + low temperature transform reliability",
        font=F_BODY,
        fill=MUTED,
    )

    # Left: Gemini Request Payload Card
    draw_panel(draw, (70, 245, 1020, 985), outline=CYAN, fill=DARK_CODE)
    draw.text((105, 275), "Gemini generateContent Request Payload", font=F_H2, fill=CYAN)

    code_lines = [
        ('{', MUTED, 0),
        ('  "systemInstruction": {', CYAN, 1),
        ('    "parts": [{ "text":', MUTED, 1),
        ('      "Target: Linear-5 (5 qubits)\\n"', GREEN, 1),
        ('      "Couplers: (0-1), (1-2), (2-3), (3-4)\\n"', GREEN, 1),
        ('      "2Q Error: 1.80% — Minimize CNOTs/SWAPs\\n"', GREEN, 1),
        ('      "Plan entanglement hub before gates."', GREEN, 1),
        ('    }]', MUTED, 1),
        ('  },', CYAN, 1),
        ('  "generationConfig": {', PURPLE, 2),
        ('    "temperature": 0.15,', AMBER, 3),
        ('    "responseMimeType": "application/json",', PURPLE, 2),
        ('    "responseSchema": {', PURPLE, 2),
        ('      "required": ["plan", "numQubits", "gates"],', TEXT, 2),
        ('      "properties": {', MUTED, 2),
        ('        "gates": { "enum": ["H", ..., "CNOT", "SWAP"] }', GREEN, 2),
        ('      }', MUTED, 2),
        ('    }', PURPLE, 2),
        ('  }', PURPLE, 2),
        ('}', MUTED, 0),
    ]

    focus_band = 1 if local_t < 0.45 else (2 if local_t < 0.72 else 3)
    for idx, (line, col, group) in enumerate(code_lines):
        ly = 338 + idx * 30
        if group == focus_band:
            draw.rectangle((92, ly - 3, 995, ly + 24), fill=(22, 36, 64))
        draw.text((105, ly), line, font=F_MONO, fill=col)

    # Right: Prompt Ablation Lab
    draw_panel(draw, (1060, 245, 1850, 985), outline=PURPLE, fill=PANEL)
    draw.text((1100, 275), "Prompt Engineering Ablation Lab", font=F_H2, fill=PURPLE)
    draw.text((1100, 322), "Same Task: 3-Qubit GHZ on Linear-5", font=F_BODY, fill=MUTED)

    strategies = [
        ("1. Naive Zero-Shot", "No topology edges • No schema • Temp 0.7", 5, 90.2, AMBER, 1.0),
        ("2. Topology-Aware + Schema", "Injects couplers + strict JSON responseSchema", 2, 94.4, CYAN, 0.40),
        ("3. Agentic Reflexion Loop", "Hub planning + simulator feedback + CNOT pass", 2, 94.4, GREEN, 0.40),
    ]

    for idx, (name, sub, cnots, fid, col, target_ratio) in enumerate(strategies):
        y0 = 395 + idx * 185
        draw_panel(draw, (1095, y0, 1815, y0 + 158), outline=col if local_t > 0.2 * idx else BORDER, fill=PANEL_ALT)
        draw.text((1120, y0 + 18), name, font=F_H3, fill=col)
        draw.text((1120, y0 + 54), sub, font=F_SMALL, fill=MUTED)

        bar_p = ease((local_t - 0.15 * idx) / 0.35)
        bx0, bx1 = 1120, 1590
        draw.rounded_rectangle((bx0, y0 + 96, bx1, y0 + 124), radius=8, fill=DARK_CODE)
        fill_w = int(lerp(bx0 + 12, bx0 + (bx1 - bx0) * target_ratio, bar_p))
        draw.rounded_rectangle((bx0, y0 + 96, fill_w, y0 + 124), radius=8, fill=col)

        draw.text((1615, y0 + 92), f"{cnots} CNOTs | {fid:.1f}%", font=F_BADGE, fill=TEXT)


def render_scene4(img: Image.Image, draw: ImageDraw.ImageDraw, local_t: float):
    draw.text((70, 118), "Layout Synthesis Eliminates SWAP Overhead", font=F_H1, fill=TEXT)
    draw.text(
        (70, 184),
        "Remapping logical hub q0 → physical Q1 turns non-adjacent CNOTs into native nearest-neighbor gates",
        font=F_BODY,
        fill=MUTED,
    )

    # Top panel: Naive vs Refined Coupling Map
    draw_panel(draw, (70, 245, 1220, 685), outline=CYAN)
    morph = ease((local_t - 0.25) / 0.35)
    mode_label = "Before: Naive Identity Layout [q0→Q0, q1→Q1, q2→Q2]" if morph < 0.5 else "After: Agent Layout [q0→Q1, q1→Q0, q2→Q2]"
    draw.text((105, 278), mode_label, font=F_H2, fill=AMBER if morph < 0.5 else GREEN)

    xs = [195, 420, 645, 870, 1095]
    cy = 485
    for i in range(4):
        if morph < 0.5:
            col = AMBER if i == 0 else (CYAN if i == 1 else (55, 76, 118))
        else:
            col = CYAN if i in (0, 1) else (55, 76, 118)
        draw.line((xs[i], cy, xs[i + 1], cy), fill=col, width=9)

    if morph < 0.5:
        draw.rounded_rectangle((250, 395, 365, 430), radius=8, fill=(55, 38, 12), outline=AMBER, width=2)
        draw.text((266, 402), "SWAP Q0↔Q1", font=F_BADGE, fill=AMBER)
    else:
        draw.rounded_rectangle((235, 395, 380, 430), radius=8, fill=(14, 46, 36), outline=GREEN, width=2)
        draw.text((248, 402), "CNOT(Q1, Q0)", font=F_BADGE, fill=GREEN)
        draw.rounded_rectangle((460, 395, 605, 430), radius=8, fill=(14, 46, 36), outline=GREEN, width=2)
        draw.text((473, 402), "CNOT(Q1, Q2)", font=F_BADGE, fill=GREEN)

    # Animate logical tags
    labels_after = ["(q1)", "(q0)", "(q2)", None, None]
    labels_before = ["(q0)", "(q1)", "(q2)", None, None]
    tags = labels_before if morph < 0.5 else labels_after
    for i, x in enumerate(xs):
        stroke = GREEN if (morph >= 0.5 and i < 3) else (CYAN if i < 3 else BORDER)
        draw_qubit_node(draw, x, cy, f"Q{i}", tags[i], stroke=stroke)

    # Right KPI Card
    draw_panel(draw, (1260, 245, 1850, 685), outline=GREEN if morph >= 0.5 else AMBER, fill=PANEL_ALT)
    draw.text((1300, 285), "Effective 2-Qubit CNOT Count", font=F_H2, fill=TEXT)
    cnot_val = "5" if morph < 0.5 else "2"
    cnot_col = AMBER if morph < 0.5 else GREEN
    draw.text((1300, 365), cnot_val, font=F_BIG_NUM, fill=cnot_col)
    draw.text((1370, 388), "CNOTs" + ("  (-60%)" if morph >= 0.5 else "  (with 1 SWAP)"), font=F_H2, fill=cnot_col)

    draw.text((1300, 485), f"Inserted SWAPs:   {'1 (Naive)' if morph < 0.5 else '0 (Eliminated!)'}", font=F_BODY, fill=TEXT)
    draw.text((1300, 535), f"Noisy Fidelity:   {'90.2%' if morph < 0.5 else '94.4% (+4.2%)'}", font=F_BODY, fill=CYAN)
    draw.text((1300, 585), "Logical Fidelity: 100.0% Preserved", font=F_BODY, fill=GREEN)

    # Bottom Circuit Diff
    draw_panel(draw, (70, 720, 1850, 990), outline=BORDER)
    draw.text((105, 748), "Agent Refined Circuit (Zero SWAPs Required)", font=F_H3, fill=CYAN)
    c_wires = [815, 880, 945]
    for i, wy in enumerate(c_wires):
        draw.text((110, wy - 13), f"Q{i}", font=F_MONO_B, fill=CYAN)
        draw.line((170, wy, 1790, wy), fill=(48, 68, 108), width=3)

    # H(Q1), CNOT(Q1, Q0), CNOT(Q1, Q2)
    hx = 420
    draw.rounded_rectangle((hx - 28, c_wires[1] - 24, hx + 28, c_wires[1] + 24), radius=8, fill=(20, 42, 78), outline=CYAN, width=3)
    draw.text((hx - 9, c_wires[1] - 14), "H", font=F_H3, fill=TEXT)

    cx1 = 820
    draw.line((cx1, c_wires[1], cx1, c_wires[0]), fill=GREEN, width=4)
    draw.ellipse((cx1 - 9, c_wires[1] - 9, cx1 + 9, c_wires[1] + 9), fill=GREEN)
    draw.ellipse((cx1 - 17, c_wires[0] - 17, cx1 + 17, c_wires[0] + 17), fill=PANEL, outline=GREEN, width=3)
    draw.line((cx1 - 10, c_wires[0], cx1 + 10, c_wires[0]), fill=GREEN, width=3)
    draw.line((cx1, c_wires[0] - 10, cx1, c_wires[0] + 10), fill=GREEN, width=3)

    cx2 = 1240
    draw.line((cx2, c_wires[1], cx2, c_wires[2]), fill=GREEN, width=4)
    draw.ellipse((cx2 - 9, c_wires[1] - 9, cx2 + 9, c_wires[1] + 9), fill=GREEN)
    draw.ellipse((cx2 - 17, c_wires[2] - 17, cx2 + 17, c_wires[2] + 17), fill=PANEL, outline=GREEN, width=3)
    draw.line((cx2 - 10, c_wires[2], cx2 + 10, c_wires[2]), fill=GREEN, width=3)
    draw.line((cx2, c_wires[2] - 10, cx2, c_wires[2] + 10), fill=GREEN, width=3)


def render_scene5(img: Image.Image, draw: ImageDraw.ImageDraw, local_t: float):
    draw.text((70, 118), "Forced SWAP Routing, Gate Cancellation & Fidelity Proof", font=F_H1, fill=TEXT)
    draw.text(
        (70, 184),
        "3-Qubit Cyclic Triangle Entangler on Linear-5: proving exact state preservation after routing",
        font=F_BODY,
        fill=MUTED,
    )

    # Left: Optimization Passes & Cancellation
    draw_panel(draw, (70, 245, 930, 985), outline=PURPLE)
    draw.text((105, 280), "Agentic Refinement Pipeline Passes", font=F_H2, fill=PURPLE)

    passes = [
        ("Pass 1: Shortest-Path SWAP Routing", "Triangle q0-q1-q2-q0 requires 1 SWAP on Linear-5.\nInserts SWAP(Q0, Q1) so Q1↔Q2 executes natively.", AMBER),
        ("Pass 2: Native CNOT Expansion", "Decomposes SWAP(Q0, Q1) into 3 native CNOT gates:\nCNOT(0,1) · CNOT(1,0) · CNOT(0,1).", CYAN),
        ("Pass 3: Gate Cancellation & Fusion", "Cancels adjacent H·H, X·X, CNOT·CNOT, and merges\nRz(π/4) + Rz(π/4) → Rz(π/2) automatically.", PURPLE),
        ("Pass 4: Unpermuted Fidelity Verification", "Maps physical statevector back via finalLayout:\n|<psi_ideal | psi_routed>|^2 = 1.0000 (100.0% Exact).", GREEN),
    ]

    for idx, (ptitle, pbody, col) in enumerate(passes):
        p_t = ease((local_t - idx * 0.16) / 0.22)
        if p_t <= 0.01:
            continue
        y0 = 350 + idx * 155
        draw_panel(draw, (105, y0, 895, y0 + 134), outline=col, fill=PANEL_ALT)
        draw.text((130, y0 + 16), ptitle, font=F_H3, fill=col)
        for li, ln in enumerate(pbody.split("\n")):
            draw.text((130, y0 + 54 + li * 30), ln, font=F_SMALL, fill=TEXT)

    # Right: Exact Probability Chart (|000> = 50%, |110> = 50%)
    draw_panel(draw, (970, 245, 1850, 985), outline=GREEN)
    draw.text((1010, 280), "Measurement Distribution (Ideal vs. Noisy)", font=F_H2, fill=TEXT)
    draw.text((1010, 325), "Circuit: H(q0), CX(0,1), CX(1,2), CX(0,2)  ->  (|000> + |110>) / sqrt(2)", font=F_MONO, fill=CYAN)

    # Glowing Fidelity Badge
    draw.rounded_rectangle((1010, 378, 1810, 440), radius=12, fill=(14, 48, 34), outline=GREEN, width=2)
    draw.text((1045, 396), "VERIFIED STATE FIDELITY:  100.0%   (|<psi|phi>|^2 = 1.000)", font=F_BODY, fill=GREEN)

    basis = ["000", "001", "010", "011", "100", "101", "110", "111"]
    ideal = [50.0, 0.0, 0.0, 0.0, 0.0, 0.0, 50.0, 0.0]
    noisy = [44.8, 1.5, 1.5, 1.5, 1.5, 1.5, 44.8, 1.5]

    chart_bottom = 865
    chart_top = 490
    bar_scale = (chart_bottom - chart_top) / 60.0
    grow = ease(local_t / 0.55)

    draw.line((1020, chart_bottom, 1810, chart_bottom), fill=BORDER, width=2)
    for i, lbl in enumerate(basis):
        bx = 1045 + i * 95
        ih = max(4, int(ideal[i] * bar_scale * grow))
        nh = max(4, int(noisy[i] * bar_scale * grow))
        draw.rounded_rectangle((bx, chart_bottom - ih, bx + 28, chart_bottom), radius=4, fill=(100, 116, 139))
        draw.rounded_rectangle((bx + 34, chart_bottom - nh, bx + 62, chart_bottom), radius=4, fill=CYAN)
        draw.text((bx + 8, chart_bottom + 14), f"|{lbl}>", font=F_MONO, fill=TEXT)
        if ideal[i] > 0:
            draw.text((bx + 4, chart_bottom - ih - 28), f"{ideal[i]:.0f}%", font=F_BADGE, fill=GREEN)

    # Legend
    draw.rectangle((1045, 920, 1068, 940), fill=(100, 116, 139))
    draw.text((1078, 917), "Ideal Statevector", font=F_SMALL, fill=MUTED)
    draw.rectangle((1320, 920, 1343, 940), fill=CYAN)
    draw.text((1353, 917), "Agent-Refined Noisy Hardware", font=F_SMALL, fill=CYAN)


def render_scene6(img: Image.Image, draw: ImageDraw.ImageDraw, local_t: float):
    draw.text((70, 118), "Key Takeaways for Gemini API Developers", font=F_H1, fill=TEXT)
    draw.text(
        (70, 184),
        "A blueprint for building accurate, hardware-grounded agentic workflows",
        font=F_BODY,
        fill=MUTED,
    )

    cards = [
        (
            "1. Ground Prompts with Constraints",
            "Inject physical coupling edges and error profiles directly into Gemini systemInstruction so the model plans around real hardware topology.",
            CYAN,
        ),
        (
            "2. Enforce Strict responseSchema",
            "Use application/json and typed schemas with low temperature (0.15) to guarantee valid quantum gate names, qubit indices, and angles.",
            PURPLE,
        ),
        (
            "3. Verify & Refine Deterministically",
            "Pair LLM synthesis with an exact statevector simulator and topology transpiler to eliminate SWAPs and prove 100% logical fidelity.",
            GREEN,
        ),
    ]

    for idx, (title, body, col) in enumerate(cards):
        reveal = ease((local_t - idx * 0.15) / 0.25)
        x0 = 70 + idx * 600
        y0 = int(lerp(310, 265, reveal))
        draw_panel(draw, (x0, y0, x0 + 560, y0 + 365), outline=col if reveal > 0.5 else BORDER, fill=PANEL)
        draw.text((x0 + 30, y0 + 34), title, font=F_H2, fill=col)

        words = body.split()
        lines, cur = [], ""
        for w in words:
            if len(cur + " " + w) <= 34:
                cur = (cur + " " + w).strip()
            else:
                lines.append(cur)
                cur = w
        if cur:
            lines.append(cur)
        for li, ln in enumerate(lines):
            draw.text((x0 + 30, y0 + 108 + li * 38), ln, font=F_BODY, fill=TEXT)

    # Bottom CTA Banner
    draw_panel(draw, (70, 690, 1850, 975), outline=CYAN, fill=(14, 24, 46))
    draw.text((115, 728), "Try Q-Agent Studio — Open Source (Track 8)", font=F_H1, fill=TEXT)
    draw.text((115, 808), "GitHub:  https://github.com/Prince-Devlpr/Event", font=F_MONO_B, fill=CYAN)
    draw.text(
        (115, 862),
        "Includes: Guided Tutorial • Live Gemini 2.5 Flash Mode • Prompt Ablation Lab • OpenQASM 2.0 Export • 14/14 Vitest Tests",
        font=F_BODY,
        fill=MUTED,
    )


SCENE_RENDERERS = [
    ("1. NISQ Connectivity Bottleneck", render_scene1),
    ("2. 5-Stage Autonomous Agent Loop", render_scene2),
    ("3. Gemini API Prompt Engineering", render_scene3),
    ("4. Layout Synthesis & SWAP Removal", render_scene4),
    ("5. Forced SWAP & Fidelity Proof", render_scene5),
    ("6. Developer Takeaways & Demo", render_scene6),
]


def get_wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def build_combined_audio(scene_durations: list[float], wav_paths: list[Path], out_wav: Path) -> None:
    """Concatenate scene WAVs with exact silence padding so audio aligns frame-for-frame."""
    with wave.open(str(wav_paths[0]), "rb") as first:
        params = first.getparams()
        framerate = first.getframerate()
        sampwidth = first.getsampwidth()
        nchannels = first.getnchannels()

    with wave.open(str(out_wav), "wb") as out:
        out.setnchannels(nchannels)
        out.setsampwidth(sampwidth)
        out.setframerate(framerate)

        for wav_path, target_dur in zip(wav_paths, scene_durations):
            with wave.open(str(wav_path), "rb") as w:
                frames = w.readframes(w.getnframes())
                out.writeframes(frames)
                actual_dur = w.getnframes() / float(framerate)
                pad_frames = max(0, int(round((target_dur - actual_dur) * framerate)))
                if pad_frames > 0:
                    out.writeframes(b"\x00" * pad_frames * nchannels * sampwidth)


def main() -> None:
    OUTPUT_MP4.parent.mkdir(parents=True, exist_ok=True)
    SCRATCH_DIR.mkdir(parents=True, exist_ok=True)

    wav_paths = [AUDIO_DIR / f"scene{i}.wav" for i in range(1, 7)]
    scene_durations = [get_wav_duration(p) + PADDING_AFTER_SPEECH for p in wav_paths]
    total_dur = sum(scene_durations)
    print(f"Scene durations (s): {[round(d, 2) for d in scene_durations]} | Total: {total_dur:.2f}s")

    combined_wav = SCRATCH_DIR / "combined_narration.wav"
    build_combined_audio(scene_durations, wav_paths, combined_wav)

    silent_mp4 = SCRATCH_DIR / "video_only.mp4"
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()

    cmd_video = [
        ffmpeg_exe,
        "-y",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-s",
        f"{WIDTH}x{HEIGHT}",
        "-pix_fmt",
        "rgb24",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        str(silent_mp4),
    ]

    proc = subprocess.Popen(cmd_video, stdin=subprocess.PIPE)
    assert proc.stdin is not None

    elapsed = 0.0
    for idx, ((title, renderer), dur) in enumerate(zip(SCENE_RENDERERS, scene_durations), start=1):
        num_frames = max(1, int(round(dur * FPS)))
        print(f"Rendering Scene {idx}/6 ({num_frames} frames)...")
        for f in range(num_frames):
            local_t = f / float(max(1, num_frames - 1))
            cur_time = elapsed + f / float(FPS)
            frame_img = BASE_BG.copy()
            draw = draw_chrome(frame_img, idx, title, cur_time / total_dur, cur_time, total_dur)
            renderer(frame_img, draw, local_t)
            proc.stdin.write(frame_img.tobytes())
        elapsed += dur

    proc.stdin.close()
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"ffmpeg video encoding failed with exit code {ret}")

    # Mux video + audio cleanly
    cmd_mux = [
        ffmpeg_exe,
        "-y",
        "-i",
        str(silent_mp4),
        "-i",
        str(combined_wav),
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-shortest",
        "-movflags",
        "+faststart",
        str(OUTPUT_MP4),
    ]
    subprocess.run(cmd_mux, check=True)
    size_mb = OUTPUT_MP4.stat().st_size / (1024 * 1024)
    print(f"SUCCESS: Wrote {OUTPUT_MP4} ({size_mb:.2f} MB, {total_dur:.2f}s)")


if __name__ == "__main__":
    main()
