# Persistent Memory Bot

An always-on AI bot whose memory you can see, trust and correct.

**Status:** Floor 1 of 7. A terminal bot that remembers across restarts.

## Run it

```
ollama pull llama3.2
python learn/floor1.py
```

`/remember <fact>` saves a fact. `/prompt` shows exactly what the model sees.
Any OpenAI-compatible provider works: set `BASE_URL`, `MODEL` and `API_KEY`.

Tests: `python -m unittest discover learn`

## Docs

- [Architecture](docs/ARCHITECTURE.md): the harness, the flows and the tools
- [Plan](docs/PLAN.md): floors, definition of done, what makes this different

## Credits

The product stage builds on [botstack](https://github.com/ComposioHQ/botstack) (MIT) by Composio.
