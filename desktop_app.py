#!/usr/bin/env python3
"""
================================================================================
Voice Cloning Studio - Native Windows Desktop Application
================================================================================
Runs Voice Cloning Studio as a dedicated desktop app window on Windows.
- Single-instance protection via Windows Named Mutex (prevents duplicate windows).
- Automatic backend server startup without console flashing.
- Native desktop application window (Chromium App Mode).
- PyInstaller freeze protection (prevents recursive fork loops).
================================================================================
"""

import os
import sys
import time
import shutil
import ctypes
import subprocess
import urllib.request
import webbrowser
from pathlib import Path

# 1. Resolve true workspace root
if getattr(sys, "frozen", False):
    WORKSPACE_DIR = Path(sys.executable).resolve().parent
else:
    WORKSPACE_DIR = Path(__file__).resolve().parent

os.chdir(WORKSPACE_DIR)

SERVER_URL = "http://localhost:7860/"
HEALTH_URL = "http://localhost:7860/api/health"
APP_TITLE = "Voice Cloning Studio"

def acquire_single_instance_lock():
    """
    Ensures only ONE instance of the desktop application can run at a time.
    If already running, prevents duplicate spawns and exits immediately.
    """
    if sys.platform != "win32":
        return None

    mutex_name = "Global\\VoiceCloningStudio_Unique_Mutex_v2"
    kernel32 = ctypes.windll.kernel32
    mutex = kernel32.CreateMutexW(None, False, mutex_name)
    last_error = kernel32.GetLastError()
    ERROR_ALREADY_EXISTS = 183

    if last_error == ERROR_ALREADY_EXISTS:
        # Another instance is already active
        try:
            webbrowser.open(SERVER_URL)
        except Exception:
            pass
        sys.exit(0)

    return mutex

def find_python_interpreter():
    """
    Locates the true Python/Pythonw interpreter on the system.
    Guaranteed NEVER to return VoiceCloningStudio.exe.
    """
    # If running directly under Python (not frozen)
    if not getattr(sys, "frozen", False):
        py_exe = sys.executable
        pyw = Path(py_exe).parent / "pythonw.exe"
        if pyw.exists():
            return str(pyw)
        return py_exe

    # When running as compiled VoiceCloningStudio.exe:
    # 1. Search PATH for pythonw / python
    for name in ["pythonw", "python", "py"]:
        p = shutil.which(name)
        if p and "VoiceCloningStudio" not in p:
            return p

    # 2. Check standard Windows Python installation paths
    candidate_roots = [
        Path(os.environ.get("LOCALAPPDATA", "")) / "Programs" / "Python",
        Path(os.environ.get("ProgramFiles", "")) / "Python",
        Path("C:/Users/ACER/AppData/Local/Programs/Python"),
        Path("C:/Python314"), Path("C:/Python313"), Path("C:/Python312"), Path("C:/Python311"), Path("C:/Python310"),
    ]
    for root in candidate_roots:
        if root.exists():
            for pyw in root.rglob("pythonw.exe"):
                return str(pyw)
            for py in root.rglob("python.exe"):
                return str(py)

    return "python"

def is_server_running(timeout=0.8):
    try:
        req = urllib.request.Request(HEALTH_URL, headers={"User-Agent": "DesktopAppCheck/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return res.getcode() == 200
    except Exception:
        return False

def start_backend_server():
    """Starts studio_app.py windowless in the background if not already running."""
    if is_server_running():
        return True

    python_bin = find_python_interpreter()
    script_path = WORKSPACE_DIR / "studio_app.py"

    if not script_path.exists():
        # Fallback search if launched from another location
        local_script = Path("E:/VoiceOver/studio_app.py")
        if local_script.exists():
            script_path = local_script

    # Windows flags for 100% windowless detached background process (no console popup)
    creationflags = 0
    if sys.platform == "win32":
        DETACHED_PROCESS = 0x00000008
        CREATE_NEW_PROCESS_GROUP = 0x00000200
        CREATE_NO_WINDOW = 0x08000000
        creationflags = DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW

    try:
        subprocess.Popen(
            [python_bin, str(script_path)],
            cwd=str(WORKSPACE_DIR),
            creationflags=creationflags,
            close_fds=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            stdin=subprocess.DEVNULL
        )
    except Exception as e:
        print(f"[Desktop App] Failed to start backend: {e}")

    # Wait for server to become responsive
    for _ in range(30):
        time.sleep(0.3)
        if is_server_running():
            return True

    return is_server_running()

def launch_app_window():
    """Launches the dedicated standalone desktop application window."""
    edge_candidates = [
        Path(os.environ.get("ProgramFiles(x86)", "C:/Program Files (x86)")) / "Microsoft/Edge/Application/msedge.exe",
        Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "Microsoft/Edge/Application/msedge.exe",
        Path(os.environ.get("LocalAppData", "C:/Users/ACER/AppData/Local")) / "Microsoft/Edge/Application/msedge.exe"
    ]
    edge_exe = None
    for p in edge_candidates:
        if p.exists():
            edge_exe = str(p)
            break

    if edge_exe:
        # Dedicated standalone Chromium App Window:
        # Frameless, no URL bar, no tabs, native titlebar & taskbar integration
        user_profile_dir = WORKSPACE_DIR / "workspace_temp" / "desktop_profile"
        user_profile_dir.mkdir(parents=True, exist_ok=True)

        app_cmd = [
            edge_exe,
            f"--app={SERVER_URL}",
            f"--user-data-dir={user_profile_dir}",
            "--window-size=1300,880",
            "--window-position=80,60",
            "--disable-features=TranslateUI",
            "--app-id=VoiceCloningStudio"
        ]
        proc = subprocess.Popen(app_cmd)
        proc.wait()
    else:
        # Fallback to default browser
        webbrowser.open(SERVER_URL)

def main():
    # 1. Enforce single-instance lock to prevent any loop or duplicate instances
    _mutex = acquire_single_instance_lock()

    # 2. Ensure backend server is running silently
    start_backend_server()

    # 3. Open dedicated desktop window
    launch_app_window()

if __name__ == "__main__":
    # Prevent PyInstaller subprocess infinite fork loop
    import multiprocessing
    multiprocessing.freeze_support()
    main()
