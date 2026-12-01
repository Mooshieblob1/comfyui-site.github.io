# Models, Checkpoints & LoRAs

Keeping weights in the right directory and matching precision to your VRAM prevents most loading errors before they start.

## Model directory map (`ComfyUI/models/`)

| Folder | Loader node | What goes here |
| --- | --- | --- |
| `checkpoints/` | `Load Checkpoint` | All-in-one `.safetensors` models (SDXL, Illustrious, Pony, SD 1.5) |
| `diffusion_models/` | `Load Diffusion Model` | Standalone base diffusion weights (Flux, SD 3.5, Qwen, Anima, Wan) |
| `text_encoders/` | `Load CLIP` / `DualCLIPLoader` | Standalone text encoders (`t5xxl`, `clip_l`, `qwen_2.5_vl`, `gemma`) |
| `vae/` | `Load VAE` | Standalone VAEs (`ae.safetensors`, `sdxl_vae.safetensors`, Qwen/Wan VAEs) |
| `loras/` | `Load LoRA` / `LoraLoaderModelOnly` | Style, character, concept, and speed (Turbo/Lightning) LoRAs |
| `controlnet/` | `Load ControlNet Model` | Canny, Depth, Pose, Lineart, Tile, and Union ControlNets |
| `upscale_models/` | `Load Upscale Model` | Pixel upscalers (`4x-UltraSharp`, `4x_NMKD-Siax`, `RealESRGAN_x4plus`) |
| `clip_vision/` | `Load CLIP Vision` | Visual encoders for IP-Adapter, Flux Redux, and image-to-video |
| `embeddings/` | Referenced via `embedding:name` | Textual inversion embeddings (`.pt` / `.safetensors`) |
| `style_models/` | `Load Style Model` | Style adapter weights such as `flux1-redux-dev.safetensors` |

> [!WARNING]
> Always prefer `.safetensors` (or `.gguf`) weights over legacy `.ckpt` / `.pt` pickle files. Pickle files can execute arbitrary Python code when loaded, whereas `.safetensors` stores tensors only.

## Checkpoint vs split weights

* **Checkpoints (`checkpoints/`)** combine `MODEL`, `CLIP`, and `VAE` in one file. You only need `Load Checkpoint`.
* **Split weights (`diffusion_models/` + `text_encoders/` + `vae/`)** keep each component independent so you can pair a lighter FP8 or GGUF diffusion model with a quantized text encoder without re-downloading duplicates.

## Quantization: FP16, BF16, FP8, and GGUF

Large DiT models (12B to 20B+ parameters) often exceed 24 GB in full 16-bit weights. Choose a precision that fits your VRAM budget:

| Format | Precision | VRAM & speed trade-off |
| --- | --- | --- |
| `BF16` / `FP16` | 16-bit | Baseline reference quality; highest VRAM usage |
| `FP8` (`e4m3fn`) | 8-bit | Roughly half the VRAM of FP16 with minimal visual difference; fast on RTX 40/50 GPUs |
| `GGUF` (`Q8_0`, `Q6_K`, `Q4_K_M`) | 4 to 8-bit | Runs huge models on 6-12 GB GPUs via `ComfyUI-GGUF` (`Unet Loader (GGUF)`); slight speed cost on dequant |

> [!TIP]
> If a model barely overflows your VRAM at `FP8`, switch the text encoder (`text_encoders/`) to FP8 or `Q4_K_M` GGUF first before compressing the diffusion model itself.

## Using and chaining LoRAs

A LoRA (Low-Rank Adaptation) patches a base model's weights to add a character, art style, lighting mood, or few-step distillation.

1. Place `.safetensors` LoRA files in `ComfyUI/models/loras/`.
2. Insert `Load LoRA` between your model loader and both your text encoders and `KSampler`:
   * `Load Checkpoint` (`MODEL`, `CLIP`) -> `Load LoRA` (`model`, `clip`) -> `KSampler` / `CLIP Text Encode`.
3. If your LoRA only affects the diffusion model (or you are using Flux / split models without CLIP weights), use `LoraLoaderModelOnly` so you do not have to route `CLIP` wires through every LoRA.
4. **Chaining multiple LoRAs:** connect `MODEL` and `CLIP` out of `LoRA 1` into `LoRA 2`, then into `KSampler`.
5. **Strength guidelines:**
   * **Single style/character LoRA:** `0.6 - 1.0`.
   * **Stacked LoRAs (2 to 4):** lower each to `0.4 - 0.75` so weights do not fight and burn highlights.
   * **Trigger words:** check the creator's model card and include exact trigger tags in your positive prompt.

## Sharing models with `extra_model_paths.yaml`

If you already store models for MooshieUI, Automatic1111, Forge, or SwarmUI, you do not need duplicate copies on disk.

1. In your ComfyUI root folder, copy `extra_model_paths.yaml.example` to `extra_model_paths.yaml`.
2. Edit the base path and subfolders:

```yaml
shared_models:
  base_path: D:/AI-Models/
  checkpoints: checkpoints/
  diffusion_models: diffusion_models/
  text_encoders: text_encoders/
  vae: vae/
  loras: loras/
  controlnet: controlnet/
  upscale_models: upscale_models/
  clip_vision: clip_vision/
```

3. Save the file and restart ComfyUI (or press `R` in the UI to refresh node dropdowns).

Next: master prompt syntax, CFG, samplers, and resolutions in [Prompting, Samplers & Schedulers](./prompting-and-samplers.md).
