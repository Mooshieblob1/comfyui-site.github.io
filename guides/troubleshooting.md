# Troubleshooting & FAQ

Quick fixes for the errors you will run into most often when setting up models, custom nodes, and large workflows.

## CUDA out of memory

`Allocation on device` or `CUDA out of memory` means the active model + latent batch + attention buffers exceed your GPU's free VRAM.

1. **Lower resolution or batch size:** verify `Empty Latent Image` is near native size (`1024 x 1024`, `batch_size = 1`) and not accidentally set to `2048 x 2048`.
2. **Switch to Tiled VAE:** if it crashes right at 100% during decoding, replace `VAE Decode` with `VAE Decode (Tiled)` (`tile_size: 512`).
3. **Use quantized weights:** swap 16-bit (`BF16`/`FP16`) diffusion models and T5/Qwen encoders for `FP8` or `GGUF` (`Q4_K_M` / `Q6_K`) versions.
4. **Add VRAM launch flags:** start ComfyUI with `--lowvram` (or `--novram --cpu-vae` on 4-6 GB cards).
5. **Clear GPU memory:** close browsers with dozens of tabs, video games, or other local AI servers, and click **Clear Cache / Unload Models** in ComfyUI's top menu.

## Missing custom nodes

Opening someone else's PNG or JSON workflow often shows red-bordered nodes and a `Missing Node Types` modal.

1. Make sure [ComfyUI-Manager](./installation.md#comfyui-manager) is installed.
2. Click **Manager -> Install Missing Custom Nodes** inside ComfyUI.
3. Review the list, click **Install** on the matching packages, and **Restart** ComfyUI completely.
4. If a node still shows red after restarting, check the ComfyUI terminal window for Python import tracebacks (`ModuleNotFoundError`) and install that node's `requirements.txt` inside your ComfyUI Python environment:

```bash
# Run from inside your ComfyUI virtual environment (or python_embeded on Windows Portable)
pip install -r custom_nodes/<pack-folder>/requirements.txt
```

> [!WARNING]
> Custom nodes execute arbitrary Python on your machine. Only install node packs from repositories you trust and actively recognize.

## Black or NaN outputs

If images render solid black, bright neon static, or trigger `NaN` / `invalid value` errors:

* **Wrong VAE:** SDXL, SD 1.5, Flux (`ae.safetensors`), SD 3.5, Qwen, and Anima each require their own matching VAE. Using an SD 1.5 VAE on SDXL or Flux produces distorted colors or black squares.
* **SDXL FP16 VAE overflow:** older SDXL 1.0 VAEs overflow in pure `fp16`. Use the `sdxl_vae_fp16fix` weights or launch ComfyUI with `--fp32-vae` (or `--bf16-vae` on RTX 30/40/50 GPUs).
* **Wrong latent node:** Flux, SD 3.5, and Qwen require `Empty SD3 Latent Image` (16 channels), not the 4-channel `Empty Latent Image`.
* **Excessive CFG or LoRA weight:** lower `cfg` (remember Flux Dev uses `cfg = 1.0` with `FluxGuidance`) and reduce stacked LoRA strengths below `1.0` total.
* **Disable `--fast` temporarily:** remove experimental `--fast` / `--fp8` attention flags to rule out precision instability.

## PyTorch and launch issues

### `Torch not compiled with CUDA enabled`

Your Python environment installed CPU-only PyTorch instead of the CUDA build. Reinstall PyTorch matching your CUDA runtime inside your active venv:

```bash
pip uninstall -y torch torchvision torchaudio
pip install torch torchvision torchaudio --extra-index-url https://download.pytorch.org/whl/cu126
```

### `Address already in use` on port `8188`

Another ComfyUI instance (or a hung background Python process) is still holding port `8188`:

```bash
python main.py --port 8189
```

Or close the previous ComfyUI terminal / kill the orphaned `python` process first.

### Slow model loading on every run

* Move `ComfyUI/models/` from a spinning HDD or external USB drive to an internal NVMe SSD.
* Add enough system RAM (32 GB+ recommended) or an adequate SSD pagefile/swap so Windows or Linux does not thrash disk cache while staging 12B+ parameter models between RAM and VRAM.

### Recovering from a broken custom node update

If ComfyUI refuses to boot after installing or updating a custom node:

1. Open `ComfyUI/custom_nodes/`.
2. Rename the suspicious folder to add `.disabled` at the end (ComfyUI ignores `.disabled` folders on startup).
3. Restart ComfyUI to confirm it boots cleanly, then check that node repo's GitHub issues for dependency fixes.

Ready to build your own nodes in Python? Read [Custom Node Development](./custom-nodes.md).
