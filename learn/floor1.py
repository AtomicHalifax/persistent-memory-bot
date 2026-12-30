"""Floor 1: a chatbot that survives a restart. No packages needed.

Free local model:  install Ollama, run `ollama pull llama3.2`, then `python floor1.py`
Any other provider with an OpenAI-compatible API: set BASE_URL, MODEL and API_KEY.

Commands: /remember <fact>   /prompt (see exactly what the model sees)   /quit
"""
import json
import os
import urllib.request
from pathlib import Path

BASE_URL = os.getenv("BASE_URL", "http://localhost:11434/v1")
MODEL = os.getenv("MODEL", "llama3.2")
API_KEY = os.getenv("API_KEY", "not-needed-for-ollama")
MEMORY = Path(__file__).with_name("memory.md")  # on disk, so it outlives the program


def load_memory():
    return MEMORY.read_text(encoding="utf-8") if MEMORY.exists() else ""


def remember(fact):
    with MEMORY.open("a", encoding="utf-8") as f:
        f.write(f"- {fact}\n")


def build_messages(history):
    """The whole trick: memory is just text we put back into the prompt every turn."""
    system = "You are a helpful assistant.\n\nWhat you know about the user:\n"
    return [{"role": "system", "content": system + (load_memory() or "(nothing yet)")}, *history]


def ask_model(messages):
    request = urllib.request.Request(
        f"{BASE_URL}/chat/completions",
        data=json.dumps({"model": MODEL, "messages": messages}).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {API_KEY}"},
    )
    with urllib.request.urlopen(request, timeout=120) as response:
        return json.load(response)["choices"][0]["message"]["content"]


def main():
    history = []  # in RAM, so it dies with the program
    while True:
        text = input("you> ").strip()
        if not text:
            continue
        if text == "/quit":
            break
        if text == "/prompt":
            print(json.dumps(build_messages(history), indent=2, ensure_ascii=False))
            continue
        if text.startswith("/remember "):
            remember(text.removeprefix("/remember "))
            print("saved")
            continue
        history.append({"role": "user", "content": text})
        try:
            reply = ask_model(build_messages(history))
        except OSError as error:
            history.pop()  # don't keep a question that never got an answer
            print(f"model call failed: {error}")
            continue
        history.append({"role": "assistant", "content": reply})
        print(f"bot> {reply}")


if __name__ == "__main__":
    main()
