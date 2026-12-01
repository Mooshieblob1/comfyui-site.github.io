# Custom Node Development

Every node in ComfyUI is a plain Python class. You can extend ComfyUI with new image filters, API wrappers, prompt utilities, or model patches by dropping a module into `ComfyUI/custom_nodes/`.

## Folder structure

Create a subfolder inside `ComfyUI/custom_nodes/` (for example `ComfyUI/custom_nodes/my_custom_nodes/`):

```text
ComfyUI/custom_nodes/my_custom_nodes/
|-- __init__.py          # Exports NODE_CLASS_MAPPINGS and NODE_DISPLAY_NAME_MAPPINGS
|-- nodes.py             # Your node class definitions
|-- requirements.txt     # Extra pip packages (only if needed beyond ComfyUI deps)
\-- pyproject.toml       # Optional metadata for Comfy Registry publishing
```

In `__init__.py`, register each node class:

```python
from .nodes import SimpleTextProcessor, ImageBlur

NODE_CLASS_MAPPINGS = {
    "SimpleTextProcessor": SimpleTextProcessor,
    "MyImageBlur": ImageBlur,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "SimpleTextProcessor": "Simple Text Processor",
    "MyImageBlur": "Simple Image Blur",
}

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS"]
```

> [!NOTE]
> Keys in `NODE_CLASS_MAPPINGS` are saved inside exported workflows and PNG metadata. Keep those internal keys unique and stable even if you rename display titles later.

## Node class anatomy

Every classic ComfyUI node defines:

* **`INPUT_TYPES(cls)` (`@classmethod`):** returns a dict with `"required"`, optional `"optional"`, and optional `"hidden"` fields.
* **`RETURN_TYPES`:** tuple of ComfyUI type strings (always keep a trailing comma for 1-output tuples, e.g. `("STRING",)`).
* **`RETURN_NAMES` (optional):** human-friendly socket labels matching `RETURN_TYPES`.
* **`FUNCTION`:** string name of the instance method called during execution.
* **`CATEGORY`:** menu path in ComfyUI's Add Node browser (e.g. `"image/filters"`).
* **`OUTPUT_NODE = True` (optional):** set on terminal nodes like savers/previews that have no downstream outputs.

## Example 1: Basic text processor

```python
class SimpleTextProcessor:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "text": ("STRING", {"multiline": True, "default": "Hello ComfyUI"}),
                "uppercase": ("BOOLEAN", {"default": False}),
                "repeat_count": ("INT", {"default": 1, "min": 1, "max": 10}),
            },
        }

    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("processed_text",)
    FUNCTION = "process_text"
    CATEGORY = "text/processing"

    def process_text(self, text, uppercase, repeat_count):
        processed = text.upper() if uppercase else text
        result = "\n".join([processed] * repeat_count)
        return (result,)
```

## Example 2: Working with PyTorch image tensors

In ComfyUI, `IMAGE` sockets pass PyTorch `float32` tensors with shape **`[B, H, W, C]`** (`Batch, Height, Width, Channels`) and pixel values normalized to **`0.0 .. 1.0`** in RGB order. `MASK` tensors use shape **`[B, H, W]`** (or `[H, W]`) in `0.0 .. 1.0`.

```python
import numpy as np
import torch
from PIL import Image, ImageFilter


class ImageBlur:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "image": ("IMAGE",),
                "blur_radius": ("FLOAT", {"default": 2.0, "min": 0.0, "max": 25.0, "step": 0.5}),
            },
        }

    RETURN_TYPES = ("IMAGE",)
    RETURN_NAMES = ("image",)
    FUNCTION = "blur_image"
    CATEGORY = "image/filters"

    def blur_image(self, image, blur_radius):
        results = []
        for i in range(image.shape[0]):
            # Convert [H, W, C] float32 (0..1) -> uint8 PIL Image
            img_np = np.clip(image[i].cpu().numpy() * 255.0, 0, 255).astype(np.uint8)
            pil_img = Image.fromarray(img_np)

            blurred = pil_img.filter(ImageFilter.GaussianBlur(radius=blur_radius))

            # Convert back to [H, W, C] float32 (0..1)
            out_np = np.array(blurred).astype(np.float32) / 255.0
            results.append(torch.from_numpy(out_np))

        return (torch.stack(results, dim=0),)
```

> [!IMPORTANT]
> Always return tensors on CPU (or preserve the input device safely) with batch dimension `B` intact so downstream nodes like `VAE Encode` and `Save Image` can process batched inputs without crashing.

## Example 3: Optional inputs and multiple outputs

Use `"optional"` for sockets that users do not have to wire up, and return matching tuples for multiple outputs:

```python
class ConditionalImageBlend:
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "image": ("IMAGE",),
                "operation": (["darken", "lighten", "invert"], {"default": "darken"}),
                "strength": ("FLOAT", {"default": 0.5, "min": 0.0, "max": 1.0, "step": 0.05}),
            },
            "optional": {
                "mask": ("MASK",),
            },
        }

    RETURN_TYPES = ("IMAGE", "STRING")
    RETURN_NAMES = ("image", "summary")
    FUNCTION = "apply"
    CATEGORY = "image/adjustments"

    def apply(self, image, operation, strength, mask=None):
        if operation == "invert":
            modified = 1.0 - image
        elif operation == "lighten":
            modified = torch.clamp(image + strength * 0.25, 0.0, 1.0)
        else:
            modified = torch.clamp(image * (1.0 - strength * 0.25), 0.0, 1.0)

        if mask is not None:
            m = mask
            if m.ndim == 2:
                m = m.unsqueeze(0)
            m = m.unsqueeze(-1).to(image.device)
            output = image * (1.0 - m) + modified * m
        else:
            output = image * (1.0 - strength) + modified * strength

        return (output, f"Applied {operation} at strength {strength:.2f}")
```

## Caching (`IS_CHANGED`) and validation (`VALIDATE_INPUTS`)

* **Automatic caching:** by default, ComfyUI skips re-running your node if none of its inputs changed.
* **Force re-run (`IS_CHANGED`):** implement `@classmethod def IS_CHANGED(cls, **kwargs)` returning a changing token (or `float("nan")`) only when your node reads external state such as a changing file on disk. Avoid returning `NaN` unnecessarily, or you break downstream workflow caching.
* **Pre-flight checks (`VALIDATE_INPUTS`):** implement `@classmethod def VALIDATE_INPUTS(cls, **kwargs)` returning `True` or a human-readable error string so invalid parameters fail immediately before queuing the GPU.

## Testing and publishing

1. Test with `batch_size = 1`, `batch_size > 1`, non-square dimensions, and edge parameter values (`0.0`, max bounds).
2. Avoid polluting `sys.path` or pinning conflicting PyTorch/numpy versions in `requirements.txt`.
3. When ready to share publicly, add a `pyproject.toml` and publish to the [Comfy Registry](https://registry.comfy.org/) so users can install your node pack cleanly through ComfyUI-Manager.
