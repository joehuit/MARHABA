import io
from pathlib import Path
from typing import Tuple
import uuid
from PIL import Image
from app.core.config import get_settings
from app.core.exceptions import AppError


ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ("JPEG", ".jpg"),
    "image/png": ("PNG", ".png"),
    "image/webp": ("WEBP", ".webp"),
}


class LocalTenantStorage:
    """
    Local tenant-prefixed media storage abstraction (S3-compatible key layout).
    Key format: tenants/{merchant_id}/stores/{store_id}/{folder}/{uuid}{ext}
    """

    def __init__(self, root_dir: str | Path | None = None):
        settings = get_settings()
        base = Path(root_dir or settings.local_storage_root)
        if not base.is_absolute():
            base = Path(__file__).resolve().parent.parent.parent / base
        self.root = base.resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def _safe_path(self, storage_key: str) -> Path:
        clean = storage_key.lstrip("/").replace("\\", "/")
        if ".." in clean.split("/") or not clean.startswith("tenants/"):
            raise AppError("INVALID_STORAGE_KEY", "Invalid media storage path.", status_code=400)
        target = (self.root / clean).resolve()
        if not str(target).startswith(str(self.root)):
            raise AppError("INVALID_STORAGE_KEY", "Path traversal blocked.", status_code=400)
        return target

    def save_sanitized_image(
        self,
        *,
        merchant_id: uuid.UUID,
        store_id: uuid.UUID,
        folder: str,
        raw_bytes: bytes,
        content_type: str,
    ) -> Tuple[str, int, str]:
        settings = get_settings()
        ct = (content_type or "").split(";")[0].strip().lower()
        if ct not in ALLOWED_IMAGE_TYPES:
            raise AppError(
                "UNSUPPORTED_IMAGE_TYPE",
                "Only JPEG, PNG, and WebP images are permitted.",
                status_code=415,
            )
        if not raw_bytes or len(raw_bytes) > settings.max_image_upload_bytes:
            raise AppError(
                "IMAGE_SIZE_INVALID",
                f"Image must be non-empty and at most {settings.max_image_upload_bytes // (1024 * 1024)} MB.",
                status_code=413,
            )

        pil_fmt, ext = ALLOWED_IMAGE_TYPES[ct]
        try:
            with Image.open(io.BytesIO(raw_bytes)) as img:
                img.verify()
            with Image.open(io.BytesIO(raw_bytes)) as img2:
                # Re-encode to strip EXIF metadata & guarantee valid raster image
                if pil_fmt == "JPEG" and img2.mode not in ("RGB", "L"):
                    img2 = img2.convert("RGB")
                out = io.BytesIO()
                img2.save(out, format=pil_fmt)
                sanitized = out.getvalue()
        except Exception:
            raise AppError("CORRUPT_IMAGE", "Uploaded file is not a valid image.", status_code=422)

        key = f"tenants/{merchant_id}/stores/{store_id}/{folder}/{uuid.uuid4().hex}{ext}"
        dest = self._safe_path(key)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(sanitized)
        return key, len(sanitized), ct

    def read_bytes(self, storage_key: str) -> bytes:
        path = self._safe_path(storage_key)
        if not path.is_file():
            raise AppError("MEDIA_NOT_FOUND", "Media file not found.", status_code=404)
        return path.read_bytes()

    def delete(self, storage_key: str) -> None:
        path = self._safe_path(storage_key)
        if path.is_file():
            path.unlink(missing_ok=True)


def get_storage() -> LocalTenantStorage:
    return LocalTenantStorage()
