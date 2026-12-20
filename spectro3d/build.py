# Spectro3D 빌드 — three.js(D:\DB\5_app\engines\vendor\three-js 정션) + src/*.js → dist/spectro3d.js (IIFE, file:// 에서 열림)
#   python -X utf8 build.py
# node_modules\three 는 D:\DB\5_app\engines\vendor\three-js 정션이다. 이 폴더에서 npm install 을 돌리지 않는다(정션이 덮어씀).
# esbuild 는 이 폴더 안 tools\esbuild.exe(0.25.12, 다른 프로젝트 폴더에 기대지 않음).
import pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent
ESBUILD = ROOT / "tools" / "esbuild.exe"


def main():
    if not ESBUILD.exists():
        sys.exit(f"esbuild.exe 가 없다: {ESBUILD}")
    three = ROOT / "node_modules" / "three" / "package.json"
    if not three.exists():
        sys.exit("node_modules\\three 정션이 없다 — New-Item -ItemType Junction -Path node_modules\\three -Target D:\\DB\\5_app\\engines\\vendor\\three-js")
    (ROOT / "dist").mkdir(exist_ok=True)
    for f in sorted((ROOT / "src").glob("*.js")):
        r = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r.returncode:
            sys.exit(f"node --check 실패: {f.name}\n{r.stderr}")
        print("node --check OK", f.name)
    r = subprocess.run(
        [str(ESBUILD), "src/app.js", "--bundle", "--minify", "--format=iife", "--target=es2020",
         "--legal-comments=eof", "--charset=utf8", "--outfile=dist/spectro3d.js"],
        cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode:
        sys.exit("esbuild 실패:\n" + r.stderr)
    print(r.stderr.strip())
    out = ROOT / "dist" / "spectro3d.js"
    js = out.read_text(encoding="utf-8")
    assert "__spectro" in js, "검사 훅이 빌드에 없다"
    print(f"dist/spectro3d.js {out.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
