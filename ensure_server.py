"""
Ensure Voice Cloning Studio is running and optionally open the web browser.
Can be run on project open, IDE startup, session start, or 1-click launcher.
"""
import os
import sys
import time
import urllib.request
import subprocess
import webbrowser
from pathlib import Path

WORKSPACE_DIR = Path(__file__).resolve().parent
URL = "http://localhost:7860/"

def is_server_running(timeout=1.5):
    try:
        req = urllib.request.Request(URL, headers={"User-Agent": "HealthCheck/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return res.getcode() == 200
    except Exception:
        return False

def start_server():
    if is_server_running():
        print(f"[VoiceStudio] Server is already running on {URL}")
        return True

    print("[VoiceStudio] Server not running. Starting studio_app.py...")
    python_exe = sys.executable
    pythonw = Path(python_exe).parent / "pythonw.exe"
    runner = str(pythonw) if pythonw.exists() else python_exe

    # Spawn via WMI on Windows so the process is detached from IDE job objects
    if sys.platform == "win32":
        try:
            ps_cmd = (
                f'Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{{'
                f'CommandLine = \'"{runner}" "{WORKSPACE_DIR / "studio_app.py"}"\';'
                f'CurrentDirectory = \'{WORKSPACE_DIR}\'}}'
            )
            subprocess.run(
                ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps_cmd],
                capture_output=True,
                check=False
            )
        except Exception:
            pass

    # Fallback standard spawn if not started yet
    if not is_server_running(0.5):
        creationflags = 0
        if sys.platform == "win32":
            DETACHED_PROCESS = 0x00000008
            CREATE_NEW_PROCESS_GROUP = 0x00000200
            creationflags = DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP

        subprocess.Popen(
            [runner, "studio_app.py"],
            cwd=str(WORKSPACE_DIR),
            creationflags=creationflags,
            close_fds=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            stdin=subprocess.DEVNULL
        )

    # Wait for server to become responsive
    print("[VoiceStudio] Waiting for server startup...")
    for _ in range(25):
        time.sleep(0.5)
        if is_server_running():
            print(f"[VoiceStudio] Successfully started! Live at {URL}")
            return True

    print("[VoiceStudio] Warning: Server startup taking longer than expected.")
    return False

def main():
    open_browser = "--no-browser" not in sys.argv
    started = start_server()
    if open_browser and started:
        print(f"[VoiceStudio] Opening {URL} in default browser...")
        webbrowser.open(URL)

if __name__ == "__main__":
    main()
