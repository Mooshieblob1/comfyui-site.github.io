# Your First Workflow

ComfyUI supports two main loading styles depending on the model family you choose: **classic all-in-one checkpoints** (SDXL, Illustrious, Pony, SD 1.5) and **modern split-weight models** (Flux, SD 3.5, Qwen Image, Anima, Wan).

## Classic checkpoint workflow (SDXL / Illustrious / SD 1.5)

An all-in-one checkpoint bundles the diffusion `MODEL`, `CLIP` text encoder, and `VAE` inside a single `.safetensors` file.

1. Press **Workflow > Browse Templates** (or build from an empty canvas with double-click search) and verify these 7 nodes:
   * `Load Checkpoint`
   * Two `CLIP Text Encode (Prompt)` nodes (one positive, one negative)
   * `Empty Latent Image` (or `Empty SD3 Latent Image` for 16-channel models)
   * `KSampler`
   * `VAE Decode`
   * `Save Image` (or `Preview Image` while testing)
2. Wire them left to right:
   * `Load Checkpoint` **MODEL** -> `KSampler` **model**
   * `Load Checkpoint` **CLIP** -> both `CLIP Text Encode` **clip** sockets
   * Positive `CLIP Text Encode` **CONDITIONING** -> `KSampler` **positive**
   * Negative `CLIP Text Encode` **CONDITIONING** -> `KSampler` **negative**
   * `Empty Latent Image` **LATENT** -> `KSampler` **latent_image**
   * `KSampler` **LATENT** -> `VAE Decode` **samples**
   * `Load Checkpoint` **VAE** -> `VAE Decode` **vae**
   * `VAE Decode` **IMAGE** -> `Save Image` **images**
3. Set `Empty Latent Image` to `1024 x 1024` for SDXL/Illustrious (`512 x 512` for SD 1.5).
4. Press `Ctrl + Enter` (or click **Run**) to queue generation.

> [!TIP]
> Use `Preview Image` instead of `Save Image` while tuning prompts or seeds so your `ComfyUI/output/` folder does not fill up with test drafts.

## Modern split-weight workflow

Newer architectures keep the diffusion model, text encoders, and VAE in separate files because encoders like T5-XXL or Qwen are shared across checkpoints and come in FP16, FP8, or GGUF variants.

Instead of a single `Load Checkpoint` node, wire three dedicated loaders:

1. **Diffusion model:** `Load Diffusion Model` (`UNETLoader`) loading your file from `ComfyUI/models/diffusion_models/`.
2. **Text encoder(s):** `Load CLIP` (`CLIPLoader`) or `DualCLIPLoader` loading from `ComfyUI/models/text_encoders/`. Set the `type` dropdown to match the family (`flux`, `sd3`, `qwen_image`, `cosmos` / `anima`, `wan`).
3. **VAE:** `Load VAE` loading from `ComfyUI/models/vae/`.
4. **Latent node:** use `Empty SD3 Latent Image` (16-channel latent) for Flux, SD 3.5, and Qwen Image; check the model card for architecture-specific latent nodes such as `EmptyHunyuanLatentVideo` or `EmptyCosmosLatentVideo`.
5. **Guidance:** Flux Dev uses a `FluxGuidance` node (`guidance: 3.5`) on the positive conditioning and `cfg: 1.0` on the sampler, while CFG-based split models (Anima, Qwen, SD 3.5) use `cfg` around `4.0-5.5` with a negative prompt.

> [!NOTE]
> The fastest way to get exact node names and latent dimensions for a new model is to open **Workflow > Browse Templates** inside ComfyUI and pick the built-in template for that model family.

## KSampler settings explained

| Parameter | What it does | Typical starting range |
| --- | --- | --- |
| `seed` | Initial random noise pattern | Fixed number to iterate; `randomize` for new variations |
| `steps` | Number of denoising iterations | `20-30` standard; `4-8` for Turbo / Lightning distilled models |
| `cfg` | Classifier-Free Guidance (prompt strictness) | `1.0` (Flux Dev w/ FluxGuidance), `4.0-5.5` (Qwen / Anima), `5.0-7.5` (SDXL / Illustrious) |
| `sampler_name` | Numerical solver used per step | `euler`, `dpmpp_2m`, `res_multistep`, `uni_pc` |
| `scheduler` | Noise schedule curve across steps | `simple`, `sgm_uniform`, `karras`, `beta`, `normal` |
| `denoise` | How much original image is replaced | `1.00` for txt2img; `0.25-0.75` for img2img / Hi-Res Fix |

## Saving and sharing workflows

* **Automatic PNG embedding:** every image from `Save Image` stores the workflow JSON inside the file chunks. Drop it onto any ComfyUI browser tab later to restore the exact graph.
* **Standalone templates:** use **Workflow > Save** to store workflows in `ComfyUI/user/default/workflows/` so they show up in your left sidebar.
* **Clean output filenames:** change `filename_prefix` on `Save Image` to `%date:yyyy-MM-dd%/portrait` to automatically sort outputs into dated subfolders.

Next: organize your model files and add LoRAs in [Models, Checkpoints & LoRAs](./models-and-loras.md).
