import os
import sys
import traceback

os.environ["HF_HOME"] = r"E:\VoiceOver\models_cache\huggingface"
os.environ["TORCH_HOME"] = r"E:\VoiceOver\models_cache\torch"

print("--- Testing F5-TTS Loading ---")
try:
    from f5_tts.api import F5TTS
    print("Initializing F5TTS(device='cpu')...")
    f5 = F5TTS(device="cpu")
    print("F5TTS loaded successfully!")
except Exception as e:
    print("F5 Error:", e)
    traceback.print_exc()
