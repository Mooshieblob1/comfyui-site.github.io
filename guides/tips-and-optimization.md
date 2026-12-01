# Performance & Optimization

ComfyUI is memory-efficient out of the box, and a few launch flags and graph habits can cut generation times in half or let large models fit on 8 GB GPUs.

## VRAM launch flags

Pass flags when running `python main.py` (or edit `run_nvidia_gpu.bat` on Windows Portable):

| Flag | When to use it |
| --- | --- |
| `--lowvram` | 6 to 8 GB GPUs running SDXL, Flux FP8, or video models (streams weights layer-by-layer) |
| `--novram` | Extreme memory pressure when `--lowvram` still hits OOM during model swaps |
| `--reserve-vram 1.5` | Leaves headroom (in GB) for Windows desktop compositor, monitors, or games |
| `--cpu-vae` | Offloads heavy VAE encode/decode onto system RAM if large images crash at 100% |
| `--disable-smart-memory` | Avoids keeping models cached in VRAM if you prefer instant release after each run |

## Attention backends and `--fast`

Modern attention kernels reduce both VRAM spikes and step times on NVIDIA RTX 30/40/50 GPUs:

* **`--use-sage-attention`:** major speedup on video and large DiT models (requires the `sageattention` Python package installed in your ComfyUI environment).
* **`--use-flash-attention`:** uses FlashAttention if installed (`--use-pytorch-cross-attention` is the safe built-in PyTorch SDPA fallback).
* **`--fast`:** enables experimental ComfyUI optimizations such as FP16 accumulation and FP8 fast matrix multiplication on supported RTX 40/50 GPUs (`--fast fp8_matrix_mult`).

> [!WARNING]
> Only add `--fast` flags after confirming baseline outputs work normally, and remove them while diagnosing image artifacts or black outputs.

## Tiled VAE and quantized weights

If generation finishes sampling cleanly and crashes during `VAE Decode`:

1. Replace `VAE Decode` with `VAE Decode (Tiled)` (and `VAE Encode` with `VAE Encode (Tiled)` for large Img2Img inputs).
2. Set `tile_size` to `512` (lower to `256 - 384` if still tight) and `overlap` to `64`.
3. Pair quantized `FP8` or `GGUF` models (`ComfyUI-GGUF`) with `FP8` text encoders (`t5xxl_fp8_e4m3fn`) so weights stay in fast VRAM instead of swapping over PCIe to system RAM.

## Step caching and `torch.compile`

* **TeaCache / First Block Cache (`ApplyTeaCache` / `ApplyFBCache`):** built-in `EasyCache` / community TeaCache nodes skip redundant transformer computations on intermediate steps when residual changes are small, yielding 1.4x to 2.2x speedups on Flux, Wan, and Qwen with minimal quality shift.
* **`TorchCompileModel`:** compiles the diffusion graph with `torch.compile` for faster throughput across multi-image batches (takes 30 to 90 seconds on the first run to compile kernels, and works most reliably on Linux).

## Workflow caching and organization

ComfyUI automatically caches every unchanged node output in memory:

* **Keep loaders upstream:** do not attach changing seeds or random nodes ahead of `Load Checkpoint` or `CLIP Text Encode`. When only the `KSampler` seed changes, ComfyUI skips reloading models and re-encoding text completely.
* **Save intermediate latents (`Save Latent` / `Load Latent`):** during multi-stage upscaling or video refinement, save your base latent once so you can iterate on Pass 2 upscaling without re-running Pass 1.
* **Bypass unused branches (`Ctrl + B`):** keep optional upscaler or Face Detailer chains bypassed while iterating on composition, then un-bypass only for keepers.
* **Name groups clearly:** color-code `Model Loading`, `Prompting`, `Base Sampling`, and `Upscale` groups so large graphs remain readable months later.

## Batching and parameter sweeps

* **Latent batching:** set `batch_size` on `Empty Latent Image` to `2 - 4` if you have extra VRAM; GPUs process small batches faster per image than sequential single runs.
* **Queue count (`Run (Instant)` / queue batch):** if VRAM is tight, keep `batch_size = 1` and increase the **Batch count** in the queue bar to generate variations sequentially without risking OOM.
* **Systematic testing:** vary one parameter at a time (seed fixed while testing `cfg`, `steps`, or LoRA weights) or use XY/Compare Grid custom nodes to save labeled comparison sheets.

Hit an error? Check [Troubleshooting & FAQ](./troubleshooting.md).
