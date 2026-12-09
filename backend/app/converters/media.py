"""Video and audio conversion handlers powered by FFmpeg and Vosk."""

from __future__ import annotations

import json
import os
import wave
from pathlib import Path

from ..engines import EngineUnavailable, ffmpeg_run
from .base import ConversionContext, output_name


def _video_transcode(source: Path, dest: Path, extra_args: list[str]) -> None:
    ffmpeg_run(["-i", str(source), *extra_args, str(dest)])


def mp4_to_mov(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Converting MP4 to MOV")
    dest = ctx.work_dir / output_name(source, "mov")
    _video_transcode(source, dest, ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart"])
    return ctx.publish(dest, output_name(source, "mov"))


def mov_to_mp4(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Converting MOV to MP4")
    dest = ctx.work_dir / output_name(source, "mp4")
    _video_transcode(source, dest, ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart"])
    return ctx.publish(dest, output_name(source, "mp4"))


def mp4_to_gif(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    fps = max(5, min(30, ctx.int_option("fps", 12)))
    width = max(160, min(1280, ctx.int_option("width", 480)))
    ctx.report(25, "Rendering animated GIF")
    dest = ctx.work_dir / output_name(source, "gif")
    _video_transcode(
        source,
        dest,
        ["-vf", f"fps={fps},scale={width}:-1:flags=lanczos", "-loop", "0"],
    )
    return ctx.publish(dest, output_name(source, "gif"))


def gif_to_mp4(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Encoding GIF as MP4")
    dest = ctx.work_dir / output_name(source, "mp4")
    _video_transcode(
        source,
        dest,
        [
            "-movflags",
            "+faststart",
            "-pix_fmt",
            "yuv420p",
            "-vf",
            "scale=trunc(iw/2)*2:trunc(ih/2)*2",
            "-c:v",
            "libx264",
        ],
    )
    return ctx.publish(dest, output_name(source, "mp4"))


def mp4_to_webm(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Encoding WebM video")
    dest = ctx.work_dir / output_name(source, "webm")
    _video_transcode(
        source,
        dest,
        ["-c:v", "libvpx", "-crf", "30", "-b:v", "500k", "-c:a", "libvorbis"],
    )
    return ctx.publish(dest, output_name(source, "webm"))


def compress_video(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    preset = str(ctx.option("level", "balanced")).lower()
    crf = {"high": "22", "balanced": "28", "small": "34"}.get(preset, "28")
    ctx.report(25, "Compressing video")
    dest = ctx.work_dir / output_name(source, "mp4")
    _video_transcode(
        source,
        dest,
        [
            "-c:v",
            "libx264",
            "-crf",
            crf,
            "-preset",
            "fast",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-movflags",
            "+faststart",
        ],
    )
    return ctx.publish(dest, f"{source.stem}-compressed.mp4")


def video_to_mp3(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    bitrate = str(ctx.option("bitrate", "192k"))
    ctx.report(30, "Extracting MP3 audio")
    dest = ctx.work_dir / output_name(source, "mp3")
    ffmpeg_run(["-i", str(source), "-vn", "-c:a", "libmp3lame", "-b:a", bitrate, str(dest)])
    return ctx.publish(dest, output_name(source, "mp3"))


def mp3_to_wav(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(30, "Decoding MP3 to WAV")
    dest = ctx.work_dir / output_name(source, "wav")
    ffmpeg_run(["-i", str(source), "-c:a", "pcm_s16le", str(dest)])
    return ctx.publish(dest, output_name(source, "wav"))


def audio_to_mp3(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    bitrate = str(ctx.option("bitrate", "192k"))
    ctx.report(30, f"Encoding {source.suffix.lstrip('.').upper() or 'audio'} to MP3")
    dest = ctx.work_dir / output_name(source, "mp3")
    ffmpeg_run(["-i", str(source), "-c:a", "libmp3lame", "-b:a", bitrate, str(dest)])
    return ctx.publish(dest, output_name(source, "mp3"))


def wav_to_mp3(paths: list[Path], ctx: ConversionContext) -> Path:
    return audio_to_mp3(paths, ctx)


def mp3_to_flac(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(30, "Packaging audio as FLAC")
    dest = ctx.work_dir / output_name(source, "flac")
    ffmpeg_run(["-i", str(source), "-c:a", "flac", str(dest)])
    return ctx.publish(dest, output_name(source, "flac"))


def flac_to_mp3(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    bitrate = str(ctx.option("bitrate", "192k"))
    ctx.report(30, "Encoding FLAC to MP3")
    dest = ctx.work_dir / output_name(source, "mp3")
    ffmpeg_run(["-i", str(source), "-c:a", "libmp3lame", "-b:a", bitrate, str(dest)])
    return ctx.publish(dest, output_name(source, "mp3"))


def m4a_to_mp3(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    bitrate = str(ctx.option("bitrate", "192k"))
    ctx.report(30, "Converting M4A to MP3")
    dest = ctx.work_dir / output_name(source, "mp3")
    ffmpeg_run(["-i", str(source), "-c:a", "libmp3lame", "-b:a", bitrate, str(dest)])
    return ctx.publish(dest, output_name(source, "mp3"))


def audio_to_text(paths: list[Path], ctx: ConversionContext) -> Path:
    from vosk import KaldiRecognizer, Model, SetLogLevel

    SetLogLevel(-1)
    source = paths[0]
    lang = str(ctx.option("language", "en-us")).strip() or "en-us"
    wav_path = ctx.work_dir / f"{source.stem}-16k.wav"
    ctx.report(20, "Preparing audio for transcription")
    ffmpeg_run(["-i", str(source), "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", str(wav_path)])

    model_dir = os.environ.get("VOSK_MODEL_PATH", "").strip()
    ctx.report(40, "Loading speech recognition model")
    try:
        model = Model(model_path=model_dir) if model_dir else Model(lang=lang)
    except Exception as exc:
        raise EngineUnavailable(f"Speech recognition model could not be loaded: {exc}") from exc

    segments: list[str] = []
    with wave.open(str(wav_path), "rb") as wf:
        recognizer = KaldiRecognizer(model, wf.getframerate())
        recognizer.SetWords(False)
        while True:
            data = wf.readframes(4000)
            if not data:
                break
            if recognizer.AcceptWaveform(data):
                part = json.loads(recognizer.Result()).get("text", "").strip()
                if part:
                    segments.append(part)
        final_part = json.loads(recognizer.FinalResult()).get("text", "").strip()
        if final_part:
            segments.append(final_part)

    transcript = "\n".join(segments).strip() or "(No speech detected in audio.)"
    return ctx.publish_bytes((transcript + "\n").encode("utf-8"), output_name(source, "txt"))


__all__ = [
    "mp4_to_mov",
    "mov_to_mp4",
    "mp4_to_gif",
    "gif_to_mp4",
    "mp4_to_webm",
    "compress_video",
    "video_to_mp3",
    "mp3_to_wav",
    "wav_to_mp3",
    "mp3_to_flac",
    "flac_to_mp3",
    "m4a_to_mp3",
    "audio_to_text",
]
