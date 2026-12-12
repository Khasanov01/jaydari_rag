import httpx
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, pipeline

try:
    from peft import PeftConfig, PeftModel
except ImportError:  # pragma: no cover - optional at runtime when adapter disabled
    PeftConfig = None
    PeftModel = None

from app.core.config import Settings


class LocalLLM:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._use_api = (
            settings.llm_provider.lower() == 'openai_compatible'
            and bool(settings.llm_api_base)
            and bool(settings.llm_api_key)
        )
        self._pipeline = None
        if not self._use_api:
            model, tokenizer = self._load_model_and_tokenizer(settings)
            device = 0 if settings.llm_device.lower() != 'cpu' and torch.cuda.is_available() else -1
            self._pipeline = pipeline(
                'text-generation',
                model=model,
                tokenizer=tokenizer,
                device=device,
            )

    @property
    def mode_label(self) -> str:
        if self._use_api:
            return f'API ({self._settings.llm_api_model})'
        adapter = f' + LoRA ({self._settings.llm_adapter_path})' if self._settings.llm_adapter_path else ''
        return f'Local ({self._settings.llm_model}){adapter}'

    def generate(self, prompt: str) -> str:
        if self._use_api:
            return self._generate_via_api(prompt)
        generator = self._pipeline
        outputs = generator(
            prompt,
            max_new_tokens=self._settings.llm_max_new_tokens,
            temperature=self._settings.llm_temperature,
            do_sample=self._settings.llm_temperature > 0,
            pad_token_id=generator.tokenizer.eos_token_id,
        )
        text = outputs[0]['generated_text']
        return text[len(prompt) :].strip()

    def _generate_via_api(self, prompt: str) -> str:
        base = (self._settings.llm_api_base or '').rstrip('/')
        url = f'{base}/chat/completions'
        headers = {
            'Authorization': f'Bearer {self._settings.llm_api_key}',
            'Content-Type': 'application/json',
        }
        payload = {
            'model': self._settings.llm_api_model,
            'messages': [
                {
                    'role': 'system',
                    'content': 'You are Jaydari RAG, a concise technical assistant. Answer strictly using the provided context when relevant, include clean fenced code blocks if showing code, and keep responses crisp.',
                },
                {'role': 'user', 'content': prompt},
            ],
            'temperature': self._settings.llm_temperature,
            'max_tokens': self._settings.llm_max_new_tokens,
        }
        response = httpx.post(url, headers=headers, json=payload, timeout=45.0)
        response.raise_for_status()
        data = response.json()
        return data['choices'][0]['message']['content'].strip()

    def _load_model_and_tokenizer(self, settings: Settings):
        adapter_path = settings.llm_adapter_path
        if not adapter_path:
            tokenizer = AutoTokenizer.from_pretrained(settings.llm_model)
            model = AutoModelForCausalLM.from_pretrained(settings.llm_model)
            return model, tokenizer

        if PeftModel is None or PeftConfig is None:
            raise RuntimeError(
                'PEFT adapter requested but "peft" is not installed. '
                'Install dependencies from requirements.txt.'
            )

        base_model_name = settings.llm_model
        try:
            peft_config = PeftConfig.from_pretrained(adapter_path)
            if peft_config.base_model_name_or_path:
                base_model_name = peft_config.base_model_name_or_path
        except Exception:
            peft_config = None

        model = AutoModelForCausalLM.from_pretrained(base_model_name)
        model = PeftModel.from_pretrained(model, adapter_path)

        try:
            tokenizer = AutoTokenizer.from_pretrained(adapter_path)
        except Exception:
            tokenizer = AutoTokenizer.from_pretrained(base_model_name)

        return model, tokenizer
