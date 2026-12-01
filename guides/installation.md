# Installation

ComfyUI runs locally on Windows, Linux, and Apple Silicon macOS. Choose the path that fits your hardware and comfort level.

> [!TIP]
> Want a beginner-friendly interface without managing Python environments or node graphs by hand? [MooshieUI](https://mooshieui.com) wraps ComfyUI in a desktop or browser app with a one-click setup wizard for Windows, Linux, and Apple Silicon macOS.

## System Requirements

| Component | Minimum | Recommended |
| --- | --- | --- |
| GPU (Windows / Linux) | NVIDIA RTX with 6 GB VRAM (or AMD ROCm on Linux) | NVIDIA RTX with 12 GB+ VRAM (3060 12 GB, 4070, 5070+) |
| Apple Silicon | M1 / M2 / M3 / M4 with 16 GB unified memory | M2/M3/M4 Pro or Max with 32 GB+ unified memory |
| System RAM | 16 GB | 32 GB+ (essential for Flux, Qwen, and video models) |
| Storage | 20 GB free SSD | 100 GB+ NVMe SSD for checkpoints and video weights |
| Software | Python 3.12, Git | Dedicated virtual environment + ComfyUI-Manager |

## Desktop App

The official [ComfyUI Desktop App](https://www.comfy.org/download) (Windows and macOS) bundles Python, Git, and ComfyUI into a standard installer with automatic updates and a desktop window.

1. Download the Windows (`.exe`) or macOS Apple Silicon (`.dmg`) installer from `comfy.org/download`.
2. Pick an install folder with plenty of free SSD space (avoid OneDrive-synced folders).
3. Launch ComfyUI Desktop, let it install PyTorch for your GPU, and open the built-in template browser.

## Windows

### Windows Portable (standalone 7-Zip bundle)

If you want a self-contained folder you can move or back up easily without touching system Python:

1. Install [7-Zip](https://www.7-zip.org/) and [Git for Windows](https://git-scm.com/downloads/win).
2. Download `ComfyUI_windows_portable_nvidia.7z` from the [ComfyUI Releases page](https://github.com/comfyanonymous/ComfyUI/releases).
3. Extract with 7-Zip directly to a short path such as `D:\ComfyUI` (avoid `Program Files` or paths with spaces).
4. Run `run_nvidia_gpu.bat` (or `run_cpu.bat` to test without a GPU).
5. Open `http://127.0.0.1:8188` in your browser.

> [!NOTE]
> Use `update\update_comfyui.bat` to update ComfyUI inside the portable build without breaking its bundled Python environment.

### Manual Windows venv (for developers)

```powershell
# Install Python 3.12 and Git, then clone ComfyUI
git clone https://github.com/comfyanonymous/ComfyUI.git
cd ComfyUI

# Create and activate a Python virtual environment
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install PyTorch with CUDA 12.6 (or cu128 for RTX 50-series Blackwell GPUs)
pip install torch torchvision torchaudio --extra-index-url https://download.pytorch.org/whl/cu126

# Install ComfyUI dependencies and start
pip install -r requirements.txt
python main.py
```

## Linux

### 1. Install system packages and GPU drivers

#### Debian / Ubuntu / Linux Mint / Pop!_OS

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install python3 python3-pip python3-venv git build-essential -y

# NVIDIA driver (or install nvidia-driver-570-open / latest available in your repo)
sudo apt install nvidia-driver-550 -y
```

#### Fedora / RHEL / Rocky Linux / AlmaLinux

```bash
sudo dnf update -y
sudo dnf install python3.12 python3-pip python3-devel git gcc gcc-c++ -y

# Fedora NVIDIA drivers (with RPM Fusion enabled)
sudo dnf install akmod-nvidia xorg-x11-drv-nvidia-cuda -y
```

#### Arch Linux / Manjaro / EndeavourOS

```bash
sudo pacman -Syu
sudo pacman -S python python-pip git base-devel

# NVIDIA drivers
sudo pacman -S nvidia nvidia-utils
```

#### openSUSE Leap / Tumbleweed

```bash
sudo zypper refresh && sudo zypper update
sudo zypper install python312 python312-pip git gcc gcc-c++

# NVIDIA drivers
sudo zypper install nvidia-video-G06 nvidia-compute-G06
```

Reboot after installing or updating NVIDIA kernel drivers so `nvidia-smi` reports your GPU cleanly.

### 2. Create a venv and launch ComfyUI

```bash
python3 -m venv ~/comfyui-env
source ~/comfyui-env/bin/activate

git clone https://github.com/comfyanonymous/ComfyUI.git
cd ComfyUI

# NVIDIA GPUs (CUDA 12.6; use cu128 for RTX 50-series)
pip install torch torchvision torchaudio --extra-index-url https://download.pytorch.org/whl/cu126

# AMD GPUs on Linux (ROCm 6.2+)
# pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/rocm6.2

pip install -r requirements.txt
python main.py
```

Open `http://127.0.0.1:8188` in your browser once the terminal prints `To see the GUI go to: http://127.0.0.1:8188`.

## macOS

Apple Silicon Macs (M1 through M4) run ComfyUI via PyTorch Metal (`mps`). Intel Macs do not have Metal acceleration for modern diffusion models and are too slow for regular use.

```bash
# Install Homebrew if missing, then Python 3.12 and Git
brew install python@3.12 git

git clone https://github.com/comfyanonymous/ComfyUI.git
cd ComfyUI

python3.12 -m venv .venv
source .venv/bin/activate

pip install torch torchvision torchaudio
pip install -r requirements.txt
python main.py
```

> [!NOTE]
> On Apple Silicon, unified memory is shared between macOS and the GPU. Keep `--lowvram` or FP8/GGUF models handy on 16 GB Macs.

## Docker

Docker keeps Python, CUDA, and custom nodes isolated from your host OS.

1. Install Docker Engine (or Docker Desktop on Windows with WSL 2) and the [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html) so containers can see your GPU.
2. Create persistent folders on your host so models and outputs survive container updates:

```bash
mkdir -p ~/comfyui-data/models ~/comfyui-data/output ~/comfyui-data/custom_nodes
```

3. Pull and run a community ComfyUI image with GPU passthrough:

```bash
docker pull yanwk/comfyui-boot:latest

docker run -d \
  --name comfyui \
  --gpus all \
  -p 127.0.0.1:8188:8188 \
  -v ~/comfyui-data:/root/ComfyUI \
  yanwk/comfyui-boot:latest
```

> [!WARNING]
> Binding `-p 127.0.0.1:8188:8188` keeps ComfyUI reachable only from your own machine. Do not expose port `8188` to the public internet without a reverse proxy and authentication.

## ComfyUI-Manager

[ComfyUI-Manager](https://github.com/Comfy-Org/ComfyUI-Manager) adds a Manager panel inside ComfyUI for installing missing custom nodes, updating ComfyUI, and downloading common models.

```bash
cd ComfyUI/custom_nodes
git clone https://github.com/Comfy-Org/ComfyUI-Manager.git comfyui-manager
```

Restart ComfyUI completely after cloning. The **Manager** button appears in the top menu bar.

## First models to download

Before queuing your first prompt, place at least one model in `ComfyUI/models/`:

* **All-in-one SDXL / Illustrious / Pony checkpoint:** put `.safetensors` files in `ComfyUI/models/checkpoints/`.
* **Split-weight models (Flux, SD 3.5, Qwen Image, Anima):** put the main model in `ComfyUI/models/diffusion_models/`, text encoders in `ComfyUI/models/text_encoders/`, and the VAE in `ComfyUI/models/vae/`.

Continue to [Interface & Core Concepts](./core-concepts.md) or build a graph in [Your First Workflow](./first-workflow.md).
