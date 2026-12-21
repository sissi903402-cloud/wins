from __future__ import annotations

import argparse
import json
from pathlib import Path


def join_segments(texts: list[str]) -> str:
    return "\n".join(text.strip() for text in texts if text.strip())


def validate_paths(video: Path, output: Path) -> tuple[Path, Path]:
    video = video.resolve()
    output = output.resolve()
    if not video.is_file():
        raise FileNotFoundError(f"找不到输入视频：{video}")
    if video == output:
        raise ValueError("输出文件不能覆盖输入视频")
    output.parent.mkdir(parents=True, exist_ok=True)
    return video, output


def transcribe(video: Path, model_name: str, language: str) -> tuple[str, dict]:
    from faster_whisper import WhisperModel

    model = WhisperModel(model_name, device="auto", compute_type="int8")
    segments, info = model.transcribe(
        str(video), language=language, vad_filter=True, beam_size=5
    )
    transcript = join_segments([segment.text for segment in segments])
    metadata = {
        "language": info.language,
        "language_probability": info.language_probability,
        "duration": info.duration,
    }
    return transcript, metadata


def main() -> int:
    parser = argparse.ArgumentParser(description="轻量提取本地视频中的口播文案")
    parser.add_argument("video", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--model", default="small")
    parser.add_argument("--language", default="zh")
    args = parser.parse_args()

    video, output = validate_paths(args.video, args.output)
    transcript, metadata = transcribe(video, args.model, args.language)
    if not transcript:
        raise RuntimeError("没有识别到可用口播文本")
    output.write_text(transcript + "\n", encoding="utf-8")
    print(json.dumps({"status": "ok", "output": str(output), **metadata}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
