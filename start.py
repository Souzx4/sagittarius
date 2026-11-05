import subprocess
import sys
import time
import os
import signal
from pathlib import Path

# Configura encoding seguro para stdout/stderr no Windows
if sys.platform == "win32":
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    if hasattr(sys.stderr, "reconfigure"):
        try:
            sys.stderr.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass

os.environ["PYTHONIOENCODING"] = "utf-8"
os.environ["PYTHONUTF8"] = "1"

# Garante que o PATH contenha o Python e Node/pnpm mesmo se o terminal nao tiver sido reiniciado
if sys.platform == "win32":
    try:
        import winreg
        reg_paths = []
        for root, sub in [
            (winreg.HKEY_CURRENT_USER, r"Environment"),
            (winreg.HKEY_LOCAL_MACHINE, r"SYSTEM\CurrentControlSet\Control\Session Manager\Environment"),
        ]:
            try:
                with winreg.OpenKey(root, sub) as key:
                    val, _ = winreg.QueryValueEx(key, "Path")
                    reg_paths.extend([p for p in val.split(";") if p])
            except Exception:
                pass
        current = os.environ.get("PATH", "").split(";")
        for p in reversed(reg_paths):
            if p and p not in current:
                current.insert(0, p)
        os.environ["PATH"] = ";".join(current)
    except Exception:
        pass

BASE_DIR = Path(__file__).resolve().parent
BACKEND_DIR = BASE_DIR / "backend"
FRONTEND_DIR = BASE_DIR / "frontend"

def main():
    print("""
    ====================================================================
      🌌 SAGITTARIUS A* — PERSONAL AGENT COCKPIT & 3D SECOND BRAIN
    ====================================================================
      Iniciando subsistemas:
      - Backend FastAPI (Python): http://localhost:8000
      - Frontend Vite 3D HUD:     http://localhost:5173
    ====================================================================
    """)

    # 1. Start Backend
    print("[1/2] Iniciando Backend FastAPI...")
    backend_proc = subprocess.Popen(
        [sys.executable, "run.py"],
        cwd=str(BACKEND_DIR),
        shell=False,
        env=os.environ.copy()
    )

    # 2. Start Frontend
    print("[2/2] Iniciando Frontend Vite...")
    frontend_proc = subprocess.Popen(
        ["pnpm", "dev", "--host"],
        cwd=str(FRONTEND_DIR),
        shell=True,
        env=os.environ.copy()
    )

    print("\n✓ Cockpit ativo! Acesse: http://localhost:5173")
    print("Pressione Ctrl+C para encerrar todos os processos.\n")

    def signal_handler(sig, frame):
        print("\nEncerrando Sagittarius Cockpit...")
        backend_proc.terminate()
        frontend_proc.terminate()
        sys.exit(0)

    signal.signal(signal.SIGINT, signal_handler)

    try:
        while True:
            time.sleep(1)
            if backend_proc.poll() is not None:
                print("⚠️ Backend finalizado inesperadamente.")
                break
            if frontend_proc.poll() is not None:
                print("⚠️ Frontend finalizado inesperadamente.")
                break
    except KeyboardInterrupt:
        signal_handler(None, None)

if __name__ == "__main__":
    main()
