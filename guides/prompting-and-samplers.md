# Prompting, Samplers & Schedulers

Different model families understand prompts, CFG scale, and samplers very differently. Matching your settings to the architecture matters far more than hunting for magic quality buzzwords.

## Natural language vs tag prompting

| Model family | Prompt style that works best | Negative prompt usage |
| --- | --- | --- |
| **Flux / SD 3.5 / Qwen / Wan** | Clear natural-language sentences describing subject, framing, lighting, materials, and camera | Often unused (`Flux`) or short/light (`Qwen`, `SD 3.5`) |
| **SDXL** | Descriptive phrases or comma-separated visual clauses | Short cleanup tags (`blurry, deformed, watermark`) |
| **Illustrious / Pony / Anima** | Structured Danbooru/booru tags (`1girl, solo, blue_jacket, golden_hour`) + quality tags specified by the checkpoint | Essential for anime checkpoints; follow model card recommendations |

For Anima artist style discovery, you can also browse and copy visual style tags in [Anima Style Explorer](https://anima.mooshieblob.com).

## Prompt weighting and escaping

Inside ComfyUI's `CLIP Text Encode`, parentheses adjust token attention:

* **Increase emphasis:** `(golden_hour:1.25)` increases weight by 25%. Keep most weights between `0.8` and `1.35`; values above `1.5` often cause artifacts or fried colors.
* **Decrease emphasis:** `(fog:0.7)` softens fog without removing it entirely.
* **Shortcut syntax:** `(glow)` equals `(glow:1.1)`; `((glow))` equals `(glow:1.21)`.
* **Literal parentheses in tags:** booru tags such as `hatsune_miku_(cosplay)` must be escaped as `hatsune_miku_\(cosplay\)`, otherwise ComfyUI treats `(cosplay)` as a weight multiplier.

> [!NOTE]
> Use `Ctrl + ArrowUp` / `Ctrl + ArrowDown` inside a ComfyUI prompt box while text is selected to increment or decrement its weight by `0.05` automatically.

## CFG scale by model family

CFG (Classifier-Free Guidance) controls how aggressively the sampler pushes images toward your prompt instead of unconditional generation.

| Model family | Recommended CFG | Notes |
| --- | --- | --- |
| **Flux.1 Dev / Flux Schnell** | Sampler `cfg = 1.0` | Put guidance `2.5 - 4.0` in `FluxGuidance` (Schnell works at `1.0` in 4 steps) |
| **SD 3.5 / Qwen Image / Anima** | `3.5 - 5.5` | Higher than `7` adds harsh contrast quickly |
| **SDXL / Illustrious / Pony** | `4.5 - 7.5` | Sweet spot for balanced anatomy and contrast |
| **Turbo / Lightning / LCM** | `1.0 - 2.0` | Distilled models burn out at normal CFG values |

## Samplers and schedulers

Modern samplers trade speed against noise trajectory stability:

| Sampler | Best paired scheduler(s) | Behavior |
| --- | --- | --- |
| `euler` | `simple`, `normal`, `beta`, `sgm_uniform` | Deterministic, reliable across almost every architecture (Flux, SDXL, Qwen, Anima) |
| `euler_ancestral` | `normal`, `karras` | Adds fresh noise each step; creative variation on anime/SDXL, never truly converges |
| `dpmpp_2m` | `karras`, `sgm_uniform`, `beta` | Fast, sharp convergence in `20-30` steps for SDXL/SD1.5 |
| `dpmpp_2m_sde` | `karras`, `exponential` | Rich texture and micro-detail in `25-35` steps; slower than `dpmpp_2m` |
| `res_multistep` | `simple`, `beta` | Strong detail preservation on modern flow-matching models |
| `uni_pc` | `simple`, `normal` | Very fast `12-20` step convergence |

> [!TIP]
> When trying an unfamiliar model, start with `euler` + `simple` (or `dpmpp_2m` + `karras` for SDXL checkpoints) at `24` steps, then tune one variable at a time.

## Native resolutions and aspect ratios

Every model family is trained around a target pixel area. Generating far below or far above native resolution causes duplicated heads, extra limbs, or soft textures.

| Architecture | Target pixel area | Common aspect presets |
| --- | --- | --- |
| **SD 1.5** | `~512 x 512` (0.26 MP) | `512x512`, `512x768`, `768x512` |
| **SDXL / Illustrious / Anima** | `~1024 x 1024` (1.0 MP) | `1024x1024`, `896x1152`, `832x1216`, `1152x896`, `1216x832`, `1344x768` |
| **Flux / SD 3.5 / Qwen** | `~1024 x 1024` to `1328 x 1328` (1.0-1.7 MP) | `1024x1024`, `1024x1536`, `1328x1328`, `1664x928` |

Always keep width and height divisible by `16` (or `64` for widest compatibility across VAEs and latent pack sizes), and upscale high-res targets in a second pass instead of generating directly at 2K+.

## Managing seeds

* **`control_after_generate: fixed`:** repeats the exact image whenever upstream settings stay identical. Use this while tweaking CFG, scheduler, or small prompt adjectives.
* **`control_after_generate: randomize`:** picks a fresh random seed after every run for exploration.
* **`control_after_generate: increment`:** steps `seed + 1` sequentially, useful when comparing reproducible batches.

Next: edit existing images and upscale cleanly in [Img2Img, Inpainting & Upscaling](./img2img-inpainting-upscaling.md).
