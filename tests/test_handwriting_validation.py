"""
Unit tests for handwriting validation logic — pure functions only.
No Flask test client, no LLM API calls, no cost.

Run: pytest tests/test_handwriting_validation.py -v
"""

import json
import pytest
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from llm_integration import extract_json_string


# ---------------------------------------------------------------------------
# extract_json_string
# ---------------------------------------------------------------------------

class TestExtractJsonString:

    def test_extracts_plain_json(self):
        text = '{"is_handwriting": false}'
        assert extract_json_string(text) == '{"is_handwriting": false}'

    def test_strips_markdown_code_block(self):
        text = '```json\n{"is_handwriting": true}\n```'
        result = extract_json_string(text)
        assert '"is_handwriting"' in result

    def test_extracts_json_with_surrounding_text(self):
        text = 'Here is your result: {"key": "value"} done.'
        assert extract_json_string(text) == '{"key": "value"}'

    def test_returns_original_when_no_json(self):
        assert extract_json_string('no json here') == 'no json here'

    def test_empty_string_returns_empty(self):
        assert extract_json_string('') == ''


# ---------------------------------------------------------------------------
# Short-circuit JSON shape (the new STEP 0 response)
# ---------------------------------------------------------------------------

class TestShortCircuitJsonShape:

    NOT_HANDWRITING_RESPONSE = json.dumps({
        'is_handwriting': False,
        'rejection_reason': 'This image is a selfie of a person, not handwritten text.',
        'analysis': None,
        'cards_data': None,
        'comparison_notes': None,
    })

    def test_short_circuit_json_parses(self):
        parsed = json.loads(extract_json_string(self.NOT_HANDWRITING_RESPONSE))
        assert parsed['is_handwriting'] is False

    def test_short_circuit_has_null_cards(self):
        parsed = json.loads(self.NOT_HANDWRITING_RESPONSE)
        assert parsed['cards_data'] is None
        assert parsed['analysis'] is None

    def test_short_circuit_with_markdown_wrapper_still_parses(self):
        wrapped = f'```json\n{self.NOT_HANDWRITING_RESPONSE}\n```'
        parsed = json.loads(extract_json_string(wrapped))
        assert parsed['is_handwriting'] is False

    def test_missing_rejection_reason_still_valid(self):
        minimal = json.dumps({
            'is_handwriting': False,
            'analysis': None,
            'cards_data': None,
            'comparison_notes': None,
        })
        parsed = json.loads(extract_json_string(minimal))
        assert parsed['is_handwriting'] is False
        assert parsed.get('rejection_reason') is None


# ---------------------------------------------------------------------------
# HandwritingAnalyzer — NOT_HANDWRITING flow in llm_integration.py
# ---------------------------------------------------------------------------

class TestCharacterCardGeneratorValidation:
    """
    Tests the NOT_HANDWRITING guard added to CharacterCardGenerator.generate_card_data
    (the path used when cards are generated separately from analysis).
    """

    def test_not_handwriting_returns_error_dict(self):
        from unittest.mock import patch, MagicMock
        from llm_integration import CharacterCardGenerator

        not_hw_json = json.dumps({
            'is_handwriting': False,
            'rejection_reason': 'This is a photo of a cat.',
            'analysis': None,
            'cards_data': None,
            'comparison_notes': None,
        })

        mock_response = MagicMock()
        mock_response.choices = [MagicMock()]
        mock_response.choices[0].message.content = not_hw_json

        with patch.object(CharacterCardGenerator, '__init__', lambda self, *a, **kw: None):
            gen = CharacterCardGenerator.__new__(CharacterCardGenerator)
            gen.config = MagicMock()
            gen.config.OPENAI_TEXT_MODEL = 'gpt-4o'
            gen.provider = 'openai'
            gen.schema = {}
            gen.openai_client = MagicMock()
            gen.openai_client.chat.completions.create.return_value = mock_response

            result = gen.generate_card_data({'user_metadata': {'name': 'Test', 'age': 25}})

        assert result['success'] is False
        assert result['error'] == 'NOT_HANDWRITING'

    def test_null_cards_data_raises_error(self):
        from unittest.mock import patch, MagicMock
        from llm_integration import CharacterCardGenerator

        # is_handwriting=true but cards_data=null (malformed LLM output)
        bad_json = json.dumps({
            'is_handwriting': True,
            'analysis': {'summary': 'test'},
            'cards_data': None,
        })

        mock_response = MagicMock()
        mock_response.choices = [MagicMock()]
        mock_response.choices[0].message.content = bad_json

        with patch.object(CharacterCardGenerator, '__init__', lambda self, *a, **kw: None):
            gen = CharacterCardGenerator.__new__(CharacterCardGenerator)
            gen.config = MagicMock()
            gen.config.OPENAI_TEXT_MODEL = 'gpt-4o'
            gen.provider = 'openai'
            gen.schema = {}
            gen.openai_client = MagicMock()
            gen.openai_client.chat.completions.create.return_value = mock_response

            result = gen.generate_card_data({'user_metadata': {'name': 'Test', 'age': 25}})

        assert result['success'] is False
