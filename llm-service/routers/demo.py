from fastapi import APIRouter, HTTPException

from models.schemas import DemoClassifyRequest, DemoClassifyResponse
from services.qwen import classify_comments

router = APIRouter(prefix="/demo", tags=["demo"])

MAX_COMMENTS = 20


@router.post("/classify", response_model=DemoClassifyResponse)
async def demo_classify(request: DemoClassifyRequest) -> DemoClassifyResponse:
    if not request.comments:
        raise HTTPException(
            status_code=400, detail="Danh sách bình luận không được rỗng"
        )
    if len(request.comments) > MAX_COMMENTS:
        raise HTTPException(
            status_code=400,
            detail=f"Tối đa {MAX_COMMENTS} bình luận mỗi lần",
        )

    comments = [c.strip() for c in request.comments if c.strip()]
    if not comments:
        raise HTTPException(
            status_code=400, detail="Tất cả bình luận đều rỗng"
        )

    try:
        result = await classify_comments(comments, request.product_name, request.claimed_benefits)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    return DemoClassifyResponse(**result)
