"""
Ollama LLM Client Wrapper for the AI Service.

Provides a simple HTTP client for the Ollama REST API without any
LangChain dependency.  Used by the RAG pipeline to generate responses
from the locally-hosted LLM.

Connection settings are read from Django settings:
    settings.OLLAMA_BASE_URL   – e.g. "http://localhost:11434"
    settings.OLLAMA_MODEL      – e.g. "llama3.1:8b"
"""

import logging
from typing import Optional

import requests
from django.conf import settings

logger = logging.getLogger(__name__)

# Timeouts (seconds)
_GENERATE_TIMEOUT = 120
_HEALTH_TIMEOUT = 5


class LLMService:
    """Thin wrapper around the Ollama HTTP API."""

    def __init__(self) -> None:
        self.base_url: str = getattr(
            settings, "OLLAMA_BASE_URL", "http://localhost:11434"
        ).rstrip("/")
        self.model: str = getattr(settings, "OLLAMA_MODEL", "llama3.1:8b")
        logger.info(
            "LLMService initialised – base_url=%s, model=%s",
            self.base_url,
            self.model,
        )

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        """
        Single-turn text generation via ``/api/generate``.

        Args:
            prompt: The user prompt to send to the model.
            system_prompt: Optional system-level instruction.

        Returns:
            The model's response text, or an error message string.
        """
        url = f"{self.base_url}/api/generate"
        payload: dict = {
            "model": self.model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": 0.0,
            },
        }
        if system_prompt:
            payload["system"] = system_prompt

        try:
            response = requests.post(url, json=payload, timeout=_GENERATE_TIMEOUT)
            response.raise_for_status()
            data = response.json()
            return data.get("response", "")
        except requests.Timeout:
            msg = f"Ollama generate timed out after {_GENERATE_TIMEOUT}s"
            logger.error(msg)
            return f"[LLM Error] {msg}"
        except requests.ConnectionError:
            msg = f"Cannot connect to Ollama at {self.base_url}"
            logger.error(msg)
            return f"[LLM Error] {msg}"
        except requests.HTTPError as exc:
            msg = f"Ollama HTTP error: {exc.response.status_code} – {exc.response.text[:200]}"
            logger.error(msg)
            return f"[LLM Error] {msg}"
        except Exception as exc:
            logger.exception("Unexpected error calling Ollama generate")
            return f"[LLM Error] {exc}"

    def chat(self, messages: list[dict], system_prompt: Optional[str] = None) -> str:
        """
        Multi-turn chat via ``/api/chat``.

        Args:
            messages: Conversation history as a list of
                ``{"role": "user"|"assistant", "content": "..."}`` dicts.
            system_prompt: Optional system instruction prepended to messages.

        Returns:
            The assistant's response text, or an error message string.
        """
        url = f"{self.base_url}/api/chat"

        # Build the messages list with an optional system message first
        all_messages: list[dict] = []
        if system_prompt:
            all_messages.append({"role": "system", "content": system_prompt})
        all_messages.extend(messages)

        payload: dict = {
            "model": self.model,
            "messages": all_messages,
            "stream": False,
            "options": {
                "temperature": 0.0,
            },
        }

        try:
            response = requests.post(url, json=payload, timeout=_GENERATE_TIMEOUT)
            response.raise_for_status()
            data = response.json()
            # Ollama chat response nests content inside message.content
            message = data.get("message", {})
            return message.get("content", "")
        except requests.Timeout:
            msg = f"Ollama chat timed out after {_GENERATE_TIMEOUT}s"
            logger.error(msg)
            return f"[LLM Error] {msg}"
        except requests.ConnectionError:
            msg = f"Cannot connect to Ollama at {self.base_url}"
            logger.error(msg)
            return f"[LLM Error] {msg}"
        except requests.HTTPError as exc:
            msg = f"Ollama HTTP error: {exc.response.status_code} – {exc.response.text[:200]}"
            logger.error(msg)
            return f"[LLM Error] {msg}"
        except Exception as exc:
            logger.exception("Unexpected error calling Ollama chat")
            return f"[LLM Error] {exc}"

    def is_available(self) -> bool:
        """
        Health check – verify that Ollama is running and responsive.

        Calls ``GET /api/tags`` which lists available models.

        Returns:
            True if Ollama responds with HTTP 200, False otherwise.
        """
        url = f"{self.base_url}/api/tags"
        try:
            response = requests.get(url, timeout=_HEALTH_TIMEOUT)
            return response.status_code == 200
        except (requests.ConnectionError, requests.Timeout):
            logger.warning("Ollama health check failed at %s", url)
            return False
        except Exception:
            logger.exception("Unexpected error during Ollama health check")
            return False
