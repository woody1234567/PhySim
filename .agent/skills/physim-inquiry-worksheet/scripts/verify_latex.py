#!/usr/bin/env python3
"""
Reusable LaTeX static auditor and XeLaTeX verification helper for PhySim
inquiry worksheets (.agent/skills/physim-inquiry-worksheet).

Usage:
  python3 verify_latex.py audit <materials_dir>
  python3 verify_latex.py compile <materials_dir> [--out-dir <dir>] [--copy-pdf] [--dpi 130]
"""

from __future__ import annotations

import argparse
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile


def strip_comments(text: str) -> list[tuple[int, str]]:
    clean_lines: list[tuple[int, str]] = []
    for ln, line in enumerate(text.splitlines(), 1):
        out: list[str] = []
        i = 0
        while i < len(line):
            if line[i] == "%" and (i == 0 or line[i - 1] != "\\"):
                break
            out.append(line[i])
            i += 1
        clean_lines.append((ln, "".join(out)))
    return clean_lines


def audit_tex(path: pathlib.Path) -> list[str]:
    text = path.read_text(encoding="utf-8")
    issues: list[str] = []
    no_verb = re.sub(r"\\begin\{verbatim\}.*?\\end\{verbatim\}", "", text, flags=re.S)
    clean_lines = strip_comments(no_verb)
    clean = "\n".join(line for _, line in clean_lines)

    # 1. Brace balance
    depth = 0
    for ln, line in clean_lines:
        i = 0
        while i < len(line):
            if line[i] == "\\" and i + 1 < len(line) and line[i + 1] in "{}":
                i += 2
                continue
            if line[i] == "{":
                depth += 1
            elif line[i] == "}":
                depth -= 1
                if depth < 0:
                    issues.append(f"L{ln}: unmatched '}}'")
                    depth = 0
            i += 1
    if depth != 0:
        issues.append(f"EOF: unbalanced braces (depth={depth})")

    # 2. Environment stack
    stack: list[tuple[str, int]] = []
    for ln, line in clean_lines:
        for m in re.finditer(r"\\(begin|end)\{([^}]+)\}", line):
            kind, env = m.group(1), m.group(2)
            if kind == "begin":
                stack.append((env, ln))
            elif not stack:
                issues.append(f"L{ln}: unexpected \\end{{{env}}}")
            elif stack[-1][0] != env:
                issues.append(
                    f"L{ln}: \\end{{{env}}} mismatches \\begin{{{stack[-1][0]}}} (L{stack[-1][1]})"
                )
            else:
                stack.pop()
    if stack:
        issues.append(f"EOF: unclosed environments {stack}")

    # 3. Math delimiters
    n_dollar = len(re.findall(r"(?<!\\)\$", clean))
    n_open = len(re.findall(r"(?<!\\)\\\[", clean))
    n_close = len(re.findall(r"(?<!\\)\\\]", clean))
    if n_dollar % 2 != 0:
        issues.append(f"Odd number of unescaped '$' signs: {n_dollar}")
    if n_open != n_close:
        issues.append(f"Mismatched display math \\[ ({n_open}) vs \\] ({n_close})")

    # 4. Prefer tabularx over plain tabular
    if re.search(r"\\begin\{tabular\}", clean):
        issues.append("Found \\begin{tabular}; prefer tabularx{\\linewidth}{...} to prevent overflow")

    # 5. tabularx column counts
    for m in re.finditer(
        r"\\begin\{tabularx\}\{[^}]*\}\{((?:[^{}]|\{[^}]*\})*)\}(.*?)\\end\{tabularx\}",
        clean,
        flags=re.S,
    ):
        spec, body = m.group(1), m.group(2)
        spec_clean = re.sub(
            r"@\{[^}]*\}|p\{[^}]*\}|\|",
            lambda mo: "P" if mo.group(0).startswith("p{") else "",
            spec,
        )
        ncols = len(re.findall(r"[lcrpXmCLP]", spec_clean))
        for rline in body.split("\\\\"):
            rline = re.sub(
                r"\\(?:toprule|midrule|bottomrule|hline|cline\{[^}]*\})", "", rline
            ).strip()
            if not rline:
                continue
            n_amp = len(re.findall(r"(?<!\\)&", rline))
            if n_amp != ncols - 1:
                issues.append(
                    f"tabularx mismatch (expected {ncols} cols, got {n_amp + 1}): {rline[:70]}"
                )

    # 6. tcolorbox title={#1} check & pgfplots legend pos=south check
    for ln, line in clean_lines:
        if "title=#1" in line and "title={#1}" not in line:
            issues.append(f"L{ln}: use title={{#1}} instead of title=#1 (prevents pgfkeys '=' bug)")
        if re.search(r"legend pos\s*=\s*(south|north)(?!\s+(east|west))", line):
            issues.append(f"L{ln}: invalid pgfplots legend pos; use legend style={{at={{(0.5,0.05)}},anchor=south}}")
        if "`" in line:
            issues.append(f"L{ln}: stray markdown backtick '`'")
        for m in re.finditer(r"\\texttt\{([^}]*)\}", line):
            if re.search(r"(?<!\\)_", m.group(1)):
                issues.append(f"L{ln}: unescaped '_' inside \\texttt{{{m.group(1)}}}")
        for m in re.finditer(r"\\blank\[([\d.]+)cm\]", line):
            if float(m.group(1)) > 4.7:
                issues.append(f"L{ln}: wide fixed \\blank[{m.group(1)}cm]; use \\fillblank or \\writeLines")

    # 7. Side-by-side drawgrid width check
    grids = list(re.finditer(r"\\drawgrid\{([\d.]+)\}", clean))
    for i in range(len(grids) - 1):
        between = clean[grids[i].end() : grids[i + 1].start()]
        if "\\hfill" in between:
            total = float(grids[i].group(1)) + float(grids[i + 1].group(1)) + 0.5
            if total > 17.5:
                issues.append(f"Side-by-side \\drawgrid total ~{total:.1f}cm > 17.5cm")

    # 8. Unescaped '%' mid-line in raw file (likely accidental comment eating text)
    for ln, line in enumerate(no_verb.splitlines(), 1):
        if line.lstrip().startswith("%"):
            continue
        for m in re.finditer(r"(?<!\\)%", line):
            rest = line[m.end() :].strip()
            if rest and not rest.startswith("%"):
                issues.append(f"L{ln}: unescaped '%' before text '{rest[:20]}' (use '\\%' for percent sign)")

    return issues


def find_tool(name: str) -> str | None:
    found = shutil.which(name)
    if found:
        return found
    for candidate in (
        pathlib.Path.home() / ".local" / "bin" / name,
        pathlib.Path.home() / ".TinyTeX" / "bin" / "x86_64-linux" / name,
    ):
        if candidate.is_file() and os.access(candidate, os.X_OK):
            return str(candidate)
    return None


def cmd_audit(materials_dir: pathlib.Path) -> int:
    tex_files = sorted(materials_dir.glob("*.tex"))
    if not tex_files:
        print(f"No .tex files found in {materials_dir}", file=sys.stderr)
        return 1

    has_issues = False
    for path in tex_files:
        issues = audit_tex(path)
        print(f"=== AUDIT: {path} ===")
        if issues:
            has_issues = True
            for iss in issues:
                print(f"  ISSUE: {iss}")
        else:
            print("  PASS: zero static syntax or overflow-risk issues")
    return 1 if has_issues else 0


def cmd_compile(
    materials_dir: pathlib.Path,
    out_dir: pathlib.Path | None,
    copy_pdf: bool,
    dpi: int,
) -> int:
    xelatex = find_tool("xelatex")
    if not xelatex:
        print("ERROR: xelatex not found on PATH or ~/.TinyTeX.", file=sys.stderr)
        return 2
    pdftoppm = find_tool("pdftoppm")

    tex_files = sorted(materials_dir.glob("*.tex"))
    if not tex_files:
        print(f"No .tex files found in {materials_dir}", file=sys.stderr)
        return 1

    if out_dir is None:
        out_dir = pathlib.Path(tempfile.mkdtemp(prefix="physim_latex_"))
    out_dir.mkdir(parents=True, exist_ok=True)
    print(f"Build & preview directory: {out_dir}")

    env = os.environ.copy()
    env["PATH"] = f"{pathlib.Path.home() / '.local' / 'bin'}:{pathlib.Path.home() / '.TinyTeX' / 'bin' / 'x86_64-linux'}:{env.get('PATH', '')}"

    exit_code = 0
    for tex in tex_files:
        stem = tex.stem
        print(f"\n=== COMPILE: {tex.name} ===")
        for pass_idx in (1, 2):
            res = subprocess.run(
                [xelatex, "-interaction=nonstopmode", f"-output-directory={out_dir}", tex.name],
                cwd=str(materials_dir),
                env=env,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                check=False,
            )
            (out_dir / f"{stem}.pass{pass_idx}.out").write_text(res.stdout, encoding="utf-8")

        log_path = out_dir / f"{stem}.log"
        if not log_path.exists():
            print(f"  ERROR: missing log file {log_path}")
            exit_code = 1
            continue

        log_text = log_path.read_text(encoding="utf-8", errors="replace")
        patterns = re.compile(
            r"^!|Overfull|Underfull|LaTeX Warning|Package .* Warning|Missing character|Output written"
        )
        findings = [
            f"L{i}: {line}"
            for i, line in enumerate(log_text.splitlines(), 1)
            if patterns.search(line)
        ]
        for line in findings[:40]:
            print(f"  {line}")
        if any(re.match(r"L\d+: (!|Overfull|Missing character)", f) for f in findings):
            exit_code = 1

        pdf_path = out_dir / f"{stem}.pdf"
        if pdf_path.exists():
            if copy_pdf:
                dest = materials_dir / f"{stem}.pdf"
                shutil.copy2(pdf_path, dest)
                print(f"  Copied PDF -> {dest}")
            if pdftoppm:
                for old_png in out_dir.glob(f"{stem}_page-*.png"):
                    old_png.unlink()
                subprocess.run(
                    [pdftoppm, "-png", "-r", str(dpi), str(pdf_path), str(out_dir / f"{stem}_page")],
                    check=False,
                )
                pngs = sorted(out_dir.glob(f"{stem}_page-*.png"))
                sizes = [f"{p.name} ({p.stat().st_size // 1024}KB)" for p in pngs]
                print(f"  Rendered {len(pngs)} page(s): " + ", ".join(sizes))
        else:
            print(f"  ERROR: PDF was not produced for {tex.name}")
            exit_code = 1

    return exit_code


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit and compile PhySim LaTeX inquiry worksheets.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_audit = sub.add_parser("audit", help="Run static syntax and overflow-risk checks on *.tex")
    p_audit.add_argument("dir", type=pathlib.Path, help="Directory containing *.tex files")

    p_comp = sub.add_parser("compile", help="Compile *.tex twice with xelatex and render PNG pages")
    p_comp.add_argument("dir", type=pathlib.Path, help="Directory containing *.tex files")
    p_comp.add_argument("--out-dir", type=pathlib.Path, default=None, help="Output/preview directory")
    p_comp.add_argument("--copy-pdf", action="store_true", help="Copy verified PDFs back to <dir>")
    p_comp.add_argument("--dpi", type=int, default=130, help="PNG render DPI (default: 130)")

    args = parser.parse_args()
    if not args.dir.is_dir():
        print(f"Directory not found: {args.dir}", file=sys.stderr)
        return 1

    if args.cmd == "audit":
        return cmd_audit(args.dir)
    return cmd_compile(args.dir, args.out_dir, args.copy_pdf, args.dpi)


if __name__ == "__main__":
    raise SystemExit(main())
