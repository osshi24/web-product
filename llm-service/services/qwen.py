import asyncio
import json
import os
import re
import time
from pathlib import Path
from threading import Lock
from typing import Optional

DEFAULT_MODEL_PATH = (
    Path(__file__).resolve().parents[1] / "models" / "qwen2.5-3B-fine-tune"
)
MODEL_ID = os.getenv("QWEN_MODEL_ID", str(DEFAULT_MODEL_PATH))
LOCAL_FILES_ONLY = os.getenv("QWEN_LOCAL_FILES_ONLY", "true").lower() in (
    "1",
    "true",
    "yes",
)

_tokenizer = None
_model = None
_model_lock = Lock()
_load_error: Optional[str] = None

SYSTEM_MSG = (
    "Bạn là hệ thống phân tích bình luận sản phẩm thương mại điện tử. "
    "Hãy đánh giá bình luận dựa trên danh sách công dụng được cung cấp "
    "và chỉ trả về JSON hợp lệ."
)


def _load_model() -> None:
    global _tokenizer, _model, _load_error
    if _model is not None or _load_error is not None:
        return
    with _model_lock:
        if _model is not None or _load_error is not None:
            return
        try:
            import torch
            from transformers import AutoModelForCausalLM, AutoTokenizer

            if LOCAL_FILES_ONLY and not Path(MODEL_ID).exists():
                raise FileNotFoundError(f"Không tìm thấy model local: {MODEL_ID}")

            _tokenizer = AutoTokenizer.from_pretrained(
                MODEL_ID,
                trust_remote_code=True,
                local_files_only=LOCAL_FILES_ONLY,
                fix_mistral_regex=True,
            )
            _model = AutoModelForCausalLM.from_pretrained(
                MODEL_ID,
                torch_dtype="auto",
                device_map="auto",
                trust_remote_code=True,
                local_files_only=LOCAL_FILES_ONLY,
            )
            _model.eval()
        except Exception as exc:
            _load_error = str(exc)
            raise RuntimeError(f"Không thể tải model Qwen: {exc}") from exc


def _build_single_prompt(
    comment: str,
    product_name: Optional[str],
    claimed_benefits: list[str],
) -> str:
    benefits_json = json.dumps(claimed_benefits, ensure_ascii=False)
    product_part = f"Tên sản phẩm: {product_name}\n" if product_name else ""

    return (
        f"{product_part}"
        f"Công dụng cần đánh giá: {benefits_json}\n\n"
        f'Bình luận: "{comment}"\n\n'
        f"Trả về JSON:\n"
        f"{{\n"
        f'  "relevant": true,\n'
        f'  "sentiment": "positive|neutral|negative|mixed",\n'
        f'  "comment_type": "feature_review|shipping|packaging|authenticity|price|other",\n'
        f'  "scores": [\n'
        f'    {{"feature": "tên công dụng", "sentiment": "positive|neutral|negative|mixed", "score": 1-10, "evidence": "câu trích dẫn"}}\n'
        f"  ]\n"
        f"}}\n"
        f'Nếu bình luận không liên quan đến công dụng: "relevant": false, "scores": [].\n'
        f"Chỉ trả về JSON."
    )


def _fallback_result(index: int, comment: str) -> dict:
    return {
        "index": index,
        "comment": comment,
        "relevant": False,
        "sentiment": "neutral",
        "comment_type": "other",
        "scores": [],
    }


def _infer_single(
    index: int,
    comment: str,
    product_name: Optional[str],
    claimed_benefits: list[str],
) -> dict:
    import torch

    messages = [
        {"role": "system", "content": SYSTEM_MSG},
        {"role": "user", "content": _build_single_prompt(comment, product_name, claimed_benefits)},
    ]

    text = _tokenizer.apply_chat_template(
        messages, tokenize=False, add_generation_prompt=True
    )
    inputs = _tokenizer([text], return_tensors="pt").to(_model.device)

    with torch.no_grad():
        output_ids = _model.generate(
            **inputs,
            max_new_tokens=512,
            do_sample=False,
            pad_token_id=_tokenizer.eos_token_id,
        )

    generated_ids = output_ids[0][inputs.input_ids.shape[1]:]
    output_text = _tokenizer.decode(generated_ids, skip_special_tokens=True)

    try:
        match = re.search(r"\{.*\}", output_text, re.DOTALL)
        if match:
            parsed = json.loads(match.group())
            return {
                "index": index,
                "comment": comment,
                "relevant": parsed.get("relevant", False),
                "sentiment": parsed.get("sentiment", "neutral"),
                "comment_type": parsed.get("comment_type", "other"),
                "scores": parsed.get("scores", []),
            }
    except Exception:
        pass

    return _fallback_result(index, comment)


def _run_inference(
    comments: list[str],
    product_name: Optional[str],
    claimed_benefits: list[str],
) -> list[dict]:
    _load_model()
    return [
        _infer_single(i, comment, product_name, claimed_benefits)
        for i, comment in enumerate(comments)
    ]


async def classify_comments(
    comments: list[str],
    product_name: Optional[str],
    claimed_benefits: list[str],
) -> dict:
    start = time.time()
    loop = asyncio.get_event_loop()
    results: list[dict] = await loop.run_in_executor(
        None, _run_inference, comments, product_name, claimed_benefits
    )
    processing_time = round(time.time() - start, 2)

    return {
        "results": results,
        "model": MODEL_ID,
        "processing_time": processing_time,
    }
