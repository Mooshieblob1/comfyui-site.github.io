# ControlNet & Style References

ControlNet and reference adapters let you lock composition, character poses, architectural perspective, or color palette from an existing image instead of relying on prompt wording alone.

## How ControlNet fits into a graph

Unlike LoRAs (which patch `MODEL`), standard ControlNet nodes intercept `CONDITIONING` between your text encoders and `KSampler`.

1. Download matching ControlNet weights into `ComfyUI/models/controlnet/` (ControlNet models must match your base architecture: SD 1.5 ControlNets do not work on SDXL or Flux).
2. Load an image with `Load Image` and pass it through a **Preprocessor** node (or load a ready-made depth/edge map directly).
3. Wire `Load ControlNet Model` + Preprocessor `IMAGE` + positive/negative `CONDITIONING` into `Apply ControlNet` (`ControlNetApplyAdvanced`).
4. Connect the modified `positive` and `negative` conditioning outputs to `KSampler`.

## Common ControlNet types and preprocessors

Install [comfyui_controlnet_aux](https://github.com/Fannovel16/comfyui_controlnet_aux) via ComfyUI-Manager to get all standard preprocessors in one package:

| ControlNet type | Preprocessor node | Best used for | Typical `strength` |
| --- | --- | --- | --- |
| **Canny / Lineart** | `Canny Edge` / `Lineart Standard` | Coloring lineart, keeping strict silhouettes and product contours | `0.65 - 0.90` |
| **Depth** | `Depth Anything V2` | Preserving 3D scene layout, room geometry, and camera perspective | `0.50 - 0.80` |
| **OpenPose / DWPose** | `DWPose Estimator` | Transferring character body pose, hands, and head orientation | `0.70 - 1.00` |
| **SoftEdge / Scribble** | `HED / PiDiNet` | Loose structural guidance from rough sketches | `0.50 - 0.75` |
| **Tile / Blur** | `Tile` (direct image input) | Upscaling details while stopping the model from hallucinating new objects | `0.40 - 0.70` |

> [!NOTE]
> Always drop a `Preview Image` node on your preprocessor output while building a workflow. If the extracted pose skeleton missed hands or the Canny edge map is pure noise, fix the preprocessor thresholds before sampling.

## Strength and step scheduling (`start_percent` / `end_percent`)

`Apply ControlNet (Advanced)` includes three key sliders:

* **`strength` (`0.0 - 1.5`):** how strongly pixels must follow the control map. Above `1.0` often washes out textures or creates harsh outlines.
* **`start_percent` (`0.0`):** when ControlNet begins acting during denoising.
* **`end_percent` (`0.60 - 0.90`):** when ControlNet turns off. Ending ControlNet around `0.70` lets the final 30% of steps refine natural hair, cloth folds, and lighting without feeling pasted onto stiff lines.

## Chaining multiple ControlNets

You can combine structural cues (for example **DWPose** for character pose + **Depth** for room layout):

1. Feed text conditioning into `Apply ControlNet 1` (`DWPose`, strength `0.85`, end `0.80`).
2. Wire `Apply ControlNet 1` outputs (`positive`, `negative`) directly into `Apply ControlNet 2` (`Depth`, strength `0.50`, end `0.60`).
3. Feed `Apply ControlNet 2` outputs into `KSampler`.

Lower individual strengths slightly when stacking multiple ControlNets so the conditioning vectors do not over-constrain the sampler.

## Union ControlNets

Many SDXL and Flux ControlNets ship as multi-mode **Union** models (one checkpoint handles Canny, Depth, Pose, Tile, and SoftEdge).

* Load the union file with `Load ControlNet Model`.
* Insert `SetUnionControlNetType` right after `Load ControlNet Model` and select the matching mode (`openpose`, `depth`, `canny/lineart`, `tile`).

## Style and character references

ControlNet locks geometry; **reference adapters** transfer palette, rendering style, or subject identity without tracing exact pixels.

* **Flux Redux (`Load Style Model` + `Load CLIP Vision`):** encodes a reference image with `CLIP Vision Encode`, passes it through `Apply Style Model`, and merges the visual tokens into `CONDITIONING` before `KSampler`.
* **IP-Adapter (`ComfyUI_IPAdapter_plus`):** pairs an IP-Adapter weight + CLIP Vision encoder with `MODEL` to blend composition, palette, or faces across SDXL and SD 1.5 checkpoints. Lower `weight` (`0.40 - 0.75`) and use `style transfer` / `composition` weight types to avoid copying the reference photo verbatim.
* **Reference-latent editing models (Qwen Image Edit, Flux Kontext):** skip separate ControlNet weights entirely and pass the source image directly into `ReferenceLatent` conditioning alongside natural-language edit instructions.

Next: tune VRAM, speed, and workflow hygiene in [Performance & Optimization](./tips-and-optimization.md).
