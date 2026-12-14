import os
import sys
import traceback

os.environ["HF_HOME"] = r"E:\VoiceOver\models_cache\huggingface"
os.environ["TORCH_HOME"] = r"E:\VoiceOver\models_cache\torch"

print("--- 1. Testing Chatterbox ---")
try:
    from chatterbox import ChatterboxTTS
    print("Loading ChatterboxTTS...")
    model = ChatterboxTTS.from_pretrained(device="cpu")
    print("Chatterbox loaded successfully!")
except Exception as e:
    print("Chatterbox Error:", e)
    traceback.print_exc()

print("\n--- 2. Testing F5-TTS ---")
try:
    from f5_tts.api import F5TTS
    print("Loading F5TTS...")
    f5 = F5TTS(device="cpu")
    print("F5TTS loaded successfully!")
except Exception as e:
    print("F5 Error:", e)
    traceback.print_exc()
