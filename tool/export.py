#!/usr/bin/env python3
"""source/{still,video} → expr/{still,anim}/{1080,540,270}/ + manifest.json"""
from __future__ import annotations

import glob
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paths import library_private, library_public  # noqa: E402

PRIVATE = library_private()
PUBLIC = library_public()
WEBP = f"{PRIVATE}/expr"  # 全尺寸真相源
RAW_STILL = f"{PRIVATE}/source/still"
RAW_VIDEO = f"{PRIVATE}/source/video"
SIZES = (1080, 540, 270)
PUBLIC_SIZES = (540, 270)
STILL_DIRS = {s: f"{WEBP}/still/{s}" for s in SIZES}
ANIM_DIRS = {s: f"{WEBP}/anim/{s}" for s in SIZES}
ANIM_FPS = 12
PLAN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "v3_plan.json")


def despill_white(im):
    """去除边缘半透明像素的白色贴纸描边：仅对偏白的边缘像素按 alpha 反混色，
    内部纯白主体、绿幕绿溢与非白边缘不受影响。"""
    arr = np.asarray(im.convert("RGBA")).astype(np.float32)
    rgb = arr[..., :3]
    a = arr[..., 3:4] / 255.0
    whiteish = (rgb.min(2, keepdims=True) > 170) & (
        rgb.max(2, keepdims=True) - rgb.min(2, keepdims=True) < 30
    )
    edge = (a > 0.12) & (a < 0.98)
    mask = edge & whiteish
    safe = np.clip(a, 0.15, 1.0)
    orig = (rgb - (1 - a) * 255.0) / safe
    arr[..., :3] = np.where(mask, orig, rgb).clip(0, 255)
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def chroma_key(im):
    a = np.asarray(im.convert("RGB")).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    dom = g - np.maximum(r, b)
    lo, hi = 25, 95
    bg = max(np.median(c) for c in (dom[:12, :12], dom[:12, -12:], dom[-12:, :12], dom[-12:, -12:]))
    if 30 < bg < hi:
        lo, hi = bg * 0.2, bg * 0.75
    alpha = np.clip(1 - (dom - lo) / (hi - lo), 0, 1)
    g = np.minimum(g, np.maximum(r, b) + 4)
    rgb = np.dstack([r, g, b]).clip(0, 255).astype(np.uint8)
    am = Image.fromarray((alpha * 255).astype(np.uint8))
    am = am.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    am = am.point(lambda v: 0 if v < 8 else (255 if v > 247 else v))
    out = Image.fromarray(rgb).convert("RGBA")
    out.putalpha(am)
    return out


def fresh(dst, src):
    return os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src)


def _source_still(key):
    p = f"{RAW_STILL}/{key}.png"
    return p if os.path.exists(p) else None


def export_still(key):
    src = _source_still(key)
    if not src:
        return
    dsts = {s: f"{d}/{key}.webp" for s, d in STILL_DIRS.items()}
    if all(fresh(d, src) for d in dsts.values()):
        return
    im = Image.open(src)
    if im.mode != "RGBA":
        im = chroma_key(im)  # 绿幕源图走抠像；自带 alpha 的 PNG 直接保留通道
    im = despill_white(im)
    for s, d in dsts.items():
        os.makedirs(os.path.dirname(d), exist_ok=True)
        im.resize((s, s), Image.LANCZOS).save(d, quality=90, method=6)


def export_anim(key):
    src = f"{RAW_VIDEO}/{key}.mp4"
    dsts = {s: f"{d}/{key}.webp" for s, d in ANIM_DIRS.items()}
    if all(fresh(d, src) for d in dsts.values()):
        return
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-vf", f"fps={ANIM_FPS}", f"{tmp}/%03d.png"],
            check=True,
        )
        frames = [despill_white(chroma_key(Image.open(f))) for f in sorted(glob.glob(f"{tmp}/*.png"))]
    for s, d in dsts.items():
        os.makedirs(os.path.dirname(d), exist_ok=True)
        x = [f.resize((s, s), Image.LANCZOS) for f in frames]
        x[0].save(
            d,
            save_all=True,
            append_images=x[1:],
            duration=round(1000 / ANIM_FPS),
            loop=0,
            quality=70,
            alpha_quality=50,
            method=4,
            minimize_size=True,
        )


def export_key(k):
    if os.path.exists(f"{RAW_STILL}/{k}.png"):
        export_still(k)
    if os.path.exists(f"{RAW_VIDEO}/{k}.mp4"):
        export_anim(k)
    return k


def write_manifest():
    names = {}
    if os.path.isfile(PLAN):
        names = {i["k"]: i["zh"] for i in json.load(open(PLAN, encoding="utf-8"))["items"]}
    files = {}
    for kind, dirs in (("still", STILL_DIRS), ("anim", ANIM_DIRS)):
        for size, folder in dirs.items():
            for path in sorted(glob.glob(f"{folder}/*.webp")):
                rel = f"{kind}/{size}/{os.path.basename(path)}"
                data = open(path, "rb").read()
                key = os.path.basename(path)[:-5]
                files[rel] = {
                    "key": key,
                    "zh": names.get(key, ""),
                    "bytes": len(data),
                    "md5": hashlib.md5(data).hexdigest(),
                    "sha256": hashlib.sha256(data).hexdigest(),
                }
    manifest = {
        "version": time.strftime("%Y%m%d%H%M"),
        "fps": ANIM_FPS,
        "sizes": list(SIZES),
        "files": files,
    }
    with open(f"{WEBP}/manifest.json", "w", encoding="utf-8") as fp:
        json.dump(manifest, fp, ensure_ascii=False, indent=1)


def mirror_public_expr():
    """270/540 硬链到 expr（与 OSS 公开区同构，无内容副本）。"""
    n = 0
    for kind, dirs in (("still", STILL_DIRS), ("anim", ANIM_DIRS)):
        for size in PUBLIC_SIZES:
            src_dir = dirs[size]
            if not os.path.isdir(src_dir):
                continue
            for name in os.listdir(src_dir):
                if not name.endswith(".webp"):
                    continue
                src = f"{src_dir}/{name}"
                dst = f"{PUBLIC}/expr/{kind}/{size}/{name}"
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                if os.path.exists(dst) or os.path.islink(dst):
                    if os.path.samefile(src, dst):
                        continue
                    os.unlink(dst)
                os.link(src, dst)
                n += 1
    # slim public manifest
    full = json.loads(open(f"{WEBP}/manifest.json", encoding="utf-8").read())
    files = {
        k: v
        for k, v in (full.get("files") or {}).items()
        if "/270/" in k or "/540/" in k
    }
    slim = {**full, "files": files, "publicSizes": list(PUBLIC_SIZES)}
    os.makedirs(f"{PUBLIC}/expr", exist_ok=True)
    with open(f"{PUBLIC}/expr/manifest.json", "w", encoding="utf-8") as fp:
        json.dump(slim, ensure_ascii=False, indent=1, fp=fp)
        fp.write("\n")
    print(f"expr ← hardlink {n} + slim manifest")


def main():
    keys = sys.argv[1:] or sorted(os.path.basename(p)[:-4] for p in glob.glob(f"{RAW_STILL}/*.png"))
    jobs = int(os.environ.get("JOBS", "4"))
    if jobs <= 1:
        for k in keys:
            print("ok", export_key(k), flush=True)
    else:
        from concurrent.futures import ProcessPoolExecutor

        with ProcessPoolExecutor(jobs) as ex:
            for k in ex.map(export_key, keys):
                print("ok", k, flush=True)
    write_manifest()
    mirror_public_expr()
    print(f"done {len(keys)} keys → private/expr + expr（270/540）")


if __name__ == "__main__":
    main()
