"""
LLM Integration Module - Model Agnostic AI Analysis
Supports GPT Vision, Gemini Vision, and other vision-language models
"""

import os
import base64
import json
import requests
from typing import Dict, Any, Optional, List
from datetime import datetime
import logging
from openai import OpenAI
from abc import ABC, abstractmethod
from dotenv import load_dotenv

# Load environment variables immediately
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

import re as _re

def extract_json_string(text: str) -> str:
    """Extract the outermost JSON object from LLM output, handling markdown fences."""
    if not text:
        return ""
    text = text.strip()

    # 1. Markdown code fence — use greedy .* so nested braces are captured correctly
    fence_match = _re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, _re.DOTALL)
    if fence_match:
        return fence_match.group(1).strip()

    # 2. Find the outermost { … } by counting brace depth
    start = text.find('{')
    if start == -1:
        return text
    depth = 0
    for i, ch in enumerate(text[start:], start):
        if ch == '{':
            depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0:
                return text[start:i + 1]

    # 3. Fallback: first { to last }
    end = text.rfind('}')
    if end > start:
        return text[start:end + 1]
    return text


def parse_llm_json(text: str) -> dict:
    """
    Parse JSON from LLM output with multiple fallback strategies.
    Handles: nested objects, trailing commas, single-quoted keys/values.
    """
    raw = extract_json_string(text)

    # Strategy 1: standard parse
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        pass

    # Strategy 2: remove trailing commas before } or ]
    cleaned = _re.sub(r',\s*([}\]])', r'\1', raw)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        pass

    # Strategy 3: single → double quotes (simple heuristic for Python-style dicts)
    try:
        import ast
        result = ast.literal_eval(raw)
        if isinstance(result, dict):
            # round-trip through json to normalise types (None→null etc.)
            return json.loads(json.dumps(result))
    except Exception:
        pass

    # Strategy 4: strip control characters and retry
    sanitised = _re.sub(r'[\x00-\x1f\x7f]', ' ', cleaned)
    return json.loads(sanitised)  # let this raise if all strategies fail

class LLMConfig:
    """Configuration class for different LLM providers"""
    
    def __init__(self):
        # Load .env file first
        load_dotenv()
        
        # Load environment variables dynamically 
        self.OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
        self.OPENAI_VISION_MODEL = os.getenv('OPENAI_VISION_MODEL', 'gpt-4o')
        self.OPENAI_IMAGE_MODEL = os.getenv('OPENAI_IMAGE_MODEL', 'gpt-image-1')
        self.OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions'
        self.OPENAI_IMAGE_API_URL = 'https://api.openai.com/v1/images/generations'
        
        # Load Text Model (defaults to GPT-4o)
        self.OPENAI_TEXT_MODEL = os.getenv('OPENAI_TEXT_MODEL', 'gpt-4o')
        
        # Load Gemini configuration
        self.GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
        self.GEMINI_MODEL = os.getenv('GEMINI_MODEL', 'gemini-2.5-flash')
        self.GEMINI_IMAGE_MODEL = os.getenv('GEMINI_IMAGE_MODEL', 'imagen-4.0-generate-001')
        
        # Debug: Log configuration loading
        logger.info(f"LLMConfig loading - OpenAI API Key present: {'Yes' if self.OPENAI_API_KEY else 'No'}")
        logger.info(f"LLMConfig loading - Gemini API Key present: {'Yes' if self.GEMINI_API_KEY else 'No'}")
        if self.OPENAI_API_KEY:
            logger.info(f"LLMConfig - OpenAI API Key starts with: {self.OPENAI_API_KEY[:10]}...")
        if self.GEMINI_API_KEY:
            logger.info(f"LLMConfig - Gemini API Key starts with: {self.GEMINI_API_KEY[:10]}...")
        else:
            logger.error("LLMConfig - No Gemini API key found!")
    
    
    # Default provider
    DEFAULT_PROVIDER = os.getenv('LLM_PROVIDER', 'openai')  # 'openai' or 'gemini'


class HandwritingAnalyzer:
    """Model-agnostic handwriting analysis using vision LLMs"""
    
    def __init__(self, provider: str = None):
        self.provider = provider or LLMConfig.DEFAULT_PROVIDER
        self.config = LLMConfig()
        
        # Load the 60-variant schema
        try:
            schema_path = os.path.join(os.path.dirname(__file__), 'frontend', 'src', 'CardFiles', 'all_60_variants_schema.json')
            with open(schema_path, 'r') as f:
                self.schema = json.load(f)
            logger.info("Loaded CardFiles schema successfully in HandwritingAnalyzer")
        except Exception as e:
            logger.error(f"Failed to load schema in HandwritingAnalyzer: {e}")
            self.schema = {}

    def get_system_prompt(self) -> str:
        """
        Load Consolidated System Prompt for Single-Shot Analysis & Card Generation
        """
        # Try to load from file first
        prompt_path = os.path.join(os.path.dirname(__file__), 'prompts', 'consolidated_analysis_prompt.txt')
        
        try:
            with open(prompt_path, 'r') as f:
                prompt_template = f.read()
            logger.info(f"Loaded consolidated prompt from file. Length: {len(prompt_template)}")
            logger.info(f"Prompt output example preview: {prompt_template[prompt_template.find('keyInsights'):prompt_template.find('keyInsights')+200]}")
        except Exception as e:
            logger.warning(f"Failed to load prompt from file: {e}, using fallback")
            # Fallback to inline prompt
            prompt_template = """You are an expert graphologist and psychology AI. 

CRITICAL INSTRUCTION: You MUST return a SINGLE JSON object containing BOTH analysis AND cards_data. Do NOT return only the analysis.

Your response must include:
1. "analysis" - personality analysis
2. "cards_data" - with personality_card, character_card, and growth_card
3. "comparison_notes" - brain balance scores

Return ONLY valid JSON. No markdown formatting."""
        
        # The prompt file is the single source of truth for JSON structure.
        # No additional schema injection needed.
        return prompt_template
    
    def encode_image_to_base64(self, image_path: str) -> str:
        """Convert image file to base64 string"""
        try:
            with open(image_path, "rb") as image_file:
                return base64.b64encode(image_file.read()).decode('utf-8')
        except Exception as e:
            logger.error(f"Error encoding image: {str(e)}")
            raise
    
    def prepare_analysis_data(self, user_data: Dict, analysis_result: Dict, image_path: str) -> Dict:
        """Prepare data for LLM analysis — handwriting-focused only"""
        
        # Resolve age: explicit age > calculated from DOB > empty
        age = user_data.get('age', '')
        if not age and user_data.get('dateOfBirth'):
            try:
                from dateutil.relativedelta import relativedelta
                dob = datetime.fromisoformat(user_data['dateOfBirth'].replace('Z', '+00:00'))
                age = relativedelta(datetime.now(dob.tzinfo), dob).years
            except Exception:
                try:
                    dob = datetime.strptime(user_data['dateOfBirth'][:10], '%Y-%m-%d')
                    age = (datetime.now() - dob).days // 365
                except Exception:
                    age = ''
        
        # Minimal user metadata (only for card name/age population, NOT for personality analysis)
        user_metadata = {
            'name': user_data.get('name', ''),
            'age': age
        }
        
        analysis_data = {
            'user_metadata': user_metadata,
            'timestamp': datetime.now().isoformat()
        }
        
        # Only add handwriting image if image_path is provided
        if image_path:
            analysis_data['handwriting_image'] = self.encode_image_to_base64(image_path)
            
            # Determine mime type from extension
            ext = os.path.splitext(image_path)[1].lower()
            if ext in ['.png']:
                analysis_data['mime_type'] = 'image/png'
            elif ext in ['.webp']:
                analysis_data['mime_type'] = 'image/webp'
            elif ext in ['.heic']:
                analysis_data['mime_type'] = 'image/heic'
            else:
                analysis_data['mime_type'] = 'image/jpeg'
                
        return analysis_data
    
    def call_openai_vision(self, analysis_data: Dict, system_prompt: str, task_type: str = 'vision') -> Dict:
        """Call OpenAI GPT Vision API"""
        
        if not self.config.OPENAI_API_KEY:
            raise ValueError("OpenAI API key not configured")
        
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.config.OPENAI_API_KEY}'
        }
        
        # Prepare user content - handwriting-focused analysis
        user_content = [
            {
                "type": "text",
                "text": f"""Please perform a deep graphological analysis of the handwriting sample below.

                User Metadata: {json.dumps(analysis_data['user_metadata'], indent=2)}

                CRITICAL — READ THIS BEFORE LOOKING AT THE IMAGE:
                1. The WORDS written are completely invisible to you. Do NOT read them. Do NOT let the topic, story, or subject matter influence any trait, persona, or strength you assign. A child writing about animals is not an animal lover by default — only the ink shapes tell you who they are.
                2. BACKGROUND PRINTED TEXT: If you see machine-printed or typed text bleeding through from the back of the paper (mirrored, grey, or faint), IGNORE IT ENTIRELY. Do not analyze its font or layout. Focus only on the handwritten strokes on top.
                3. Derive EVERY personality trait exclusively from visual ink properties of the HANDWRITING ONLY: letter size, angularity of connections, slant direction, baseline consistency, pressure, zone dominance, and rhythm.
                4. Small controlled letters + angular connections = analyst. Rounded garland connections + rightward slant = empath. Let the INK decide, not the words, not the background."""
            }
        ]
        
        # Add handwriting image only for vision tasks (personality analysis)
        if task_type == 'vision' and 'handwriting_image' in analysis_data:
            user_content.append({
                "type": "image_url", 
                "image_url": {
                    "url": f"data:image/jpeg;base64,{analysis_data['handwriting_image']}"
                }
            })
        
        # Choose model based on task type
        model = self.config.OPENAI_VISION_MODEL
        
        payload = {
            "model": model,
            "messages": [
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user", 
                    "content": user_content
                }
            ],
            "max_tokens": 12000,
            "temperature": 0.7,
            "response_format": {"type": "json_object"}
        }
        
        # Debug: Log request details
        logger.info(f"OpenAI API Request - Model: {model}, Task Type: {task_type}")
        logger.info(f"Content type: {'image' if 'image_url' in str(user_content) else 'text'}")
        
        try:
            response = requests.post(
                self.config.OPENAI_API_URL,
                headers=headers,
                json=payload,
                timeout=120  # Increased timeout for monolithic response
            )
            response.raise_for_status()
            
            result = response.json()
            return {
                'success': True,
                'provider': 'openai',
                'model': model,
                'analysis': result['choices'][0]['message']['content'],
                'usage': result.get('usage', {}),
                'timestamp': datetime.now().isoformat()
            }
        
        except requests.exceptions.Timeout:
            logger.error(f"OpenAI API request timed out after 120 seconds")
            return {
                'success': False,
                'provider': 'openai',
                'error': 'API request timed out. The analysis took too long.',
                'timestamp': datetime.now().isoformat()
            }
            
        except requests.exceptions.RequestException as e:
            logger.error(f"OpenAI API request failed: {str(e)}")
            return {
                'success': False,
                'provider': 'openai',
                'error': str(e),
                'timestamp': datetime.now().isoformat()
            }
    
    def call_gemini_vision(self, analysis_data: Dict, system_prompt: str) -> Dict:
        """Call Google Gemini Vision API"""
        
        if not self.config.GEMINI_API_KEY:
            raise ValueError("Gemini API key not configured")
        
        # Prepare text prompt - handwriting-focused analysis
        text_prompt = f"""{system_prompt}

        User Metadata: {json.dumps(analysis_data['user_metadata'], indent=2)}

        CRITICAL — READ THIS BEFORE LOOKING AT THE IMAGE:
        1. The WORDS written are completely invisible to you. Do NOT read them. Do NOT let the topic, story, or subject matter influence any trait, persona, or strength you assign. A child writing about animals is not an animal lover by default — only the ink shapes tell you who they are.
        2. BACKGROUND PRINTED TEXT: If you see machine-printed or typed text bleeding through from the back of the paper (mirrored, grey, or faint), IGNORE IT ENTIRELY. Do not analyze its font or layout. Focus only on the handwritten strokes on top.
        3. Derive EVERY personality trait exclusively from visual ink properties of the HANDWRITING ONLY: letter size, angularity of connections, slant direction, baseline consistency, pressure, zone dominance, and rhythm.
        4. Small controlled letters + angular connections = analyst. Rounded garland connections + rightward slant = empath. Let the INK decide, not the words, not the background.

        Please perform a deep graphological analysis of the handwriting sample below."""
        
        payload = {
            "contents": [{
                "parts": [
                    {"text": text_prompt},
                    {
                        "inline_data": {
                            "mime_type": analysis_data.get('mime_type', 'image/jpeg'),
                            "data": analysis_data['handwriting_image']
                        }
                    }
                ]
            }],
            "generationConfig": {
                "temperature": 0.1,
                "maxOutputTokens": 16384
            }
        }
        try:
            # Construct dynamic URL based on model
            gemini_url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.config.GEMINI_MODEL}:generateContent"
            
            response = requests.post(
                f"{gemini_url}?key={self.config.GEMINI_API_KEY}",
                headers={'Content-Type': 'application/json'},
                json=payload,
                timeout=180
            )
            response.raise_for_status()
            
            result = response.json()
            return {
                'success': True,
                'provider': 'gemini',
                'model': self.config.GEMINI_MODEL,
                'analysis': result['candidates'][0]['content']['parts'][0]['text'],
                'usage': result.get('usageMetadata', {}),
                'timestamp': datetime.now().isoformat()
            }
            
        except requests.exceptions.RequestException as e:
            err_text = getattr(e.response, 'text', '') if hasattr(e, 'response') else ''
            logger.error(f"Gemini API request failed: {str(e)} - {err_text}")
            return {
                'success': False,
                'provider': 'gemini', 
                'error': f"{str(e)} - {err_text}",
                'timestamp': datetime.now().isoformat()
            }
    
    def analyze_handwriting(self, user_data: Dict, analysis_result: Dict, 
                          image_path: str = None, custom_prompt: str = None, 
                          analysis_only: bool = False) -> Dict:
        """
        Main method to analyze handwriting with comprehensive data
        
        Args:
            user_data: User profile information
            analysis_result: Brain dominance test results with individual responses
            image_path: Path to handwriting image file
            custom_prompt: Optional custom system prompt
        
        Returns:
            Dict with analysis results from the selected LLM provider
        """
        
        try:
            # Prepare data for analysis
            analysis_data = self.prepare_analysis_data(user_data, analysis_result, image_path)
            
            # Use custom prompt or default, then substitute user name
            system_prompt = custom_prompt or self.get_system_prompt()
            user_name = user_data.get('name') or 'Friend'
            system_prompt = system_prompt.replace('<USER_NAME>', user_name)
            
            # Route to appropriate provider
            # Determine task type based on whether image processing is needed
            task_type = 'vision' if image_path and not analysis_only else 'text'
            
            if self.provider.lower() == 'openai':
                return self.call_openai_vision(analysis_data, system_prompt, task_type)
            elif self.provider.lower() == 'gemini':
                return self.call_gemini_vision(analysis_data, system_prompt)
            else:
                return {
                    'success': False,
                    'error': f'Unsupported LLM provider: {self.provider}',
                    'timestamp': datetime.now().isoformat()
                }
                
        except Exception as e:
            logger.error(f"Handwriting analysis failed: {str(e)}")
            return {
                'success': False,
                'error': str(e),
                'timestamp': datetime.now().isoformat()
            }

    def validate_is_handwriting(self, image_path: str) -> bool:
        """Quickly validate if the image contains handwriting."""
        try:
            analysis_data = {
                'handwriting_image': self.encode_image_to_base64(image_path), 
                'user_metadata': {}
            }
            system_prompt = "You are an image validation AI. Check if the provided image contains handwritten text. Do not analyze the handwriting. Return ONLY valid JSON: {\"is_handwriting\": true} or {\"is_handwriting\": false}."
            
            if self.provider.lower() == 'openai':
                result = self.call_openai_vision(analysis_data, system_prompt, 'vision')
            else:
                result = self.call_gemini_vision(analysis_data, system_prompt)
                
            if result.get('success'):
                data = parse_llm_json(result['analysis'])
                return data.get('is_handwriting', False)
            return False
        except Exception as e:
            logger.error(f"Handwriting validation failed: {str(e)}")
            return False


def get_available_providers() -> List[str]:
    """Return list of configured LLM providers"""
    providers = []
    
    if LLMConfig.OPENAI_API_KEY:
        providers.append('openai')
    if LLMConfig.GEMINI_API_KEY:
        providers.append('gemini')
        
    return providers


def validate_provider_config(provider: str) -> Dict[str, Any]:
    """Validate if provider is properly configured"""
    
    if provider == 'openai':
        return {
            'configured': bool(LLMConfig.OPENAI_API_KEY),
            'model': LLMConfig.OPENAI_MODEL,
            'missing': [] if LLMConfig.OPENAI_API_KEY else ['OPENAI_API_KEY']
        }
    elif provider == 'gemini':
        return {
            'configured': bool(LLMConfig.GEMINI_API_KEY),
            'model': LLMConfig.GEMINI_MODEL,
            'missing': [] if LLMConfig.GEMINI_API_KEY else ['GEMINI_API_KEY']
        }
    else:
        return {
            'configured': False,
            'error': f'Unknown provider: {provider}'
        }

# Abstract base class for image generators
class ImageGeneratorBase(ABC):
    """Abstract base class for different image generation providers"""
    
    @abstractmethod
    def generate_image(self, prompt: str, config: Dict[str, Any]) -> Dict[str, Any]:
        """Generate image from prompt"""
        pass

    @abstractmethod
    def is_available(self) -> bool:
        """Check if provider is configured and available"""
        pass

# OpenAI GPT Image Generator
class OpenAIImageGenerator(ImageGeneratorBase):
    """OpenAI GPT Image generation handler"""
    
    def __init__(self, config: LLMConfig):
        self.config = config
        self.client = OpenAI(api_key=config.OPENAI_API_KEY) if config.OPENAI_API_KEY else None
    
    def is_available(self) -> bool:
        return bool(self.config.OPENAI_API_KEY and self.client)
    
    def generate_image(self, prompt: str, config: Dict[str, Any] = None) -> Dict[str, Any]:
        """Generate image using OpenAI GPT Image"""
        if not self.is_available():
            raise ValueError("OpenAI client not configured")
        
        # Default config for OpenAI
        generation_config = {
            'model': self.config.OPENAI_IMAGE_MODEL,
            'size': '1024x1024',
            'n': 1
        }
        
        # Override with custom config if provided
        if config:
            generation_config.update(config)
        
        logger.info(f"OpenAI Image Generation - Model: {generation_config['model']}")
        logger.info(f"Prompt length: {len(prompt)} characters")
        
        try:
            response = self.client.images.generate(
                model=generation_config['model'],
                prompt=prompt,
                n=generation_config['n'],
                size=generation_config['size']
            )
            
            # Get image URL and fetch as base64
            image_url = response.data[0].url
            
            # Download image and convert to base64
            import requests
            img_response = requests.get(image_url)
            img_response.raise_for_status()
            image_b64 = base64.b64encode(img_response.content).decode('utf-8')
            
            return {
                'success': True,
                'provider': 'openai',
                'model': generation_config['model'],
                'image_data': image_b64,
                'image_format': 'png',
                'prompt_used': prompt,
                'config_used': generation_config,
                'timestamp': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"OpenAI image generation failed: {str(e)}")
            return {
                'success': False,
                'provider': 'openai',
                'error': str(e),
                'timestamp': datetime.now().isoformat()
            }

# Gemini Image Generator using Google GenAI
class GeminiImageGenerator(ImageGeneratorBase):
    """Google Gemini image generation handler using Imagen models"""
    
    def __init__(self, config: LLMConfig):
        self.config = config
        self.client = None
        
        # Initialize Google GenAI client if API key is available
        if config.GEMINI_API_KEY:
            try:
                from google import genai
                from google.genai import types
                
                # Configure the client with API key
                self.client = genai.Client(api_key=config.GEMINI_API_KEY)
                self.types = types
                logger.info("Gemini image generation client initialized successfully")
            except ImportError as e:
                logger.error(f"Google GenAI library not found: {str(e)}")
            except Exception as e:
                logger.error(f"Failed to initialize Gemini client: {str(e)}")
    
    def is_available(self) -> bool:
        return bool(self.config.GEMINI_API_KEY and self.client)
    
    def generate_image(self, prompt: str, config: Dict[str, Any] = None) -> Dict[str, Any]:
        """Generate image using Google Gemini Imagen models"""
        if not self.is_available():
            raise ValueError("Gemini image generation client not configured")
        
        # Default config for Gemini Imagen
        generation_config = {
            'model': self.config.GEMINI_IMAGE_MODEL,
            'number_of_images': 1,
            'aspect_ratio': '1:1'  # Square images for character cards
        }
        
        # Override with custom config if provided
        if config:
            generation_config.update(config)
        
        logger.info(f"Gemini Image Generation - Model: {generation_config['model']}")
        logger.info(f"Prompt length: {len(prompt)} characters")
        
        try:
            # Generate image using Gemini API
            response = self.client.models.generate_images(
                model=generation_config['model'],
                prompt=prompt,
                config=self.types.GenerateImagesConfig(
                    number_of_images=generation_config['number_of_images'],
                    aspect_ratio=generation_config['aspect_ratio']
                )
            )
            
            # Handle multiple images or single image
            images_data = []
            for i, generated_image in enumerate(response.generated_images):
                # Convert image to base64
                # The Gemini response provides image bytes directly
                if hasattr(generated_image, 'image_bytes'):
                    image_bytes = generated_image.image_bytes
                elif hasattr(generated_image.image, 'image_bytes'):
                    image_bytes = generated_image.image.image_bytes
                else:
                    # Fallback: try to save the image
                    from io import BytesIO
                    image_buffer = BytesIO()
                    generated_image.image.save(image_buffer, format='PNG')
                    image_bytes = image_buffer.getvalue()
                
                image_b64 = base64.b64encode(image_bytes).decode('utf-8')
                images_data.append({
                    'image_data': image_b64,
                    'image_format': 'png',
                    'image_index': i
                })
            
            # Return single image format for backward compatibility
            if len(images_data) == 1:
                return {
                    'success': True,
                    'provider': 'gemini',
                    'model': generation_config['model'],
                    'image_data': images_data[0]['image_data'],
                    'image_format': 'png',
                    'prompt_used': prompt,
                    'config_used': generation_config,
                    'timestamp': datetime.now().isoformat()
                }
            else:
                # Return batch format
                return {
                    'success': True,
                    'provider': 'gemini',
                    'model': generation_config['model'],
                    'images': images_data,
                    'batch_size': len(images_data),
                    'prompt_used': prompt,
                    'config_used': generation_config,
                    'timestamp': datetime.now().isoformat()
                }
            
        except Exception as e:
            logger.error(f"Gemini image generation failed: {str(e)}")
            return {
                'success': False,
                'provider': 'gemini',
                'error': str(e),
                'timestamp': datetime.now().isoformat()
            }

# Image Generator Factory
class ImageGeneratorFactory:
    """Factory to create appropriate image generator based on provider"""
    
    @staticmethod
    def create_generator(provider: str, config: LLMConfig) -> ImageGeneratorBase:
        """Create image generator for specified provider"""
        generators = {
            'openai': OpenAIImageGenerator,
            'gemini': GeminiImageGenerator,
        }
        
        if provider not in generators:
            raise ValueError(f"Unsupported image generator provider: {provider}")
        
        return generators[provider](config)
    
    @staticmethod
    def get_available_providers(config: LLMConfig) -> List[str]:
        """Get list of configured and available providers"""
        providers = []
        
        # Check OpenAI
        openai_gen = OpenAIImageGenerator(config)
        if openai_gen.is_available():
            providers.append('openai')
        
        # Check Gemini 
        gemini_gen = GeminiImageGenerator(config)
        if gemini_gen.is_available():
            providers.append('gemini')
            
        return providers

# Main Character Card Generator (model-agnostic)
# Main Character Card Generator (refactored for JSON Data vs Image Generation)
class CharacterCardGenerator:
    """
    Generates structured JSON data for frontend component rendering.
    Supersedes the old image-generation approach.
    """
    
    def __init__(self, provider: str = None):
        self.config = LLMConfig()
        
        # Load the 60-variant schema
        try:
            schema_path = os.path.join(os.path.dirname(__file__), 'frontend', 'src', 'CardFiles', 'all_60_variants_schema.json')
            with open(schema_path, 'r') as f:
                self.schema = json.load(f)
            logger.info("Loaded CardFiles schema successfully")
        except Exception as e:
            logger.error(f"Failed to load schema: {e}")
            self.schema = {} # Fallback or error

        self.provider = provider or LLMConfig.DEFAULT_PROVIDER
        
        # Initialize clients for text generation (not image)
        self.openai_client = None
        self.gemini_client = None
        
        if self.config.OPENAI_API_KEY:
            self.openai_client = OpenAI(api_key=self.config.OPENAI_API_KEY)
            
        if self.config.GEMINI_API_KEY:
            try:
                import google.generativeai as genai
                genai.configure(api_key=self.config.GEMINI_API_KEY)
                # Use the same model configured for vision/multimodal, or fallback
                self.gemini_client = genai.GenerativeModel(self.config.GEMINI_MODEL)
            except Exception as e:
                logger.error(f"Failed to init Gemini text client: {e}")





    def generate_card_data(self, analysis_data: Dict) -> Dict:
        """
        Generate comprehensive JSON data for all 3 cards + comparison notes
        using the single-prompt strategy.
        """
        logger.info(f"=== GENERATING CARD DATA JSON ({self.provider}) ===")
        
        try:
            system_prompt = self._create_strict_json_system_prompt()
            user_prompt = self._create_user_data_prompt(analysis_data)
            
            response_json = None
            raw_content = ""
            
            if self.provider == 'openai' and self.openai_client:
                response = self.openai_client.chat.completions.create(
                    model=self.config.OPENAI_TEXT_MODEL, # Use configured model
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    response_format={"type": "json_object"},
                    temperature=0.7
                )
                raw_content = response.choices[0].message.content
                
            elif self.provider == 'gemini' and self.gemini_client:
                # Gemini Pro doesn't enforce JSON mode as strictly as OpenAI
                # Pass generation_config as a dictionary to avoid import issues
                response = self.gemini_client.generate_content(
                    f"{system_prompt}\n\n{user_prompt}",
                    generation_config={"temperature": 0.7, "max_output_tokens": 16384}
                )
                raw_content = response.text
                
            else:
                 return {
                    'success': False, 
                    'error': 'No valid LLM provider configured',
                    'timestamp': datetime.now().isoformat()
                }

            # Robust JSON extraction with multi-strategy fallbacks
            try:
                response_json = parse_llm_json(raw_content)
            except Exception as e:
                logger.error(f"Failed to parse JSON from LLM response. Raw: {raw_content[:200]}...")
                return {
                    'success': False,
                    'error': f"Invalid JSON response from LLM: {str(e)}",
                    'timestamp': datetime.now().isoformat()
                }


            # Basic Validation
            if not response_json:
                raise ValueError("Empty LLM response")
            if response_json.get('is_handwriting') is False:
                return {
                    'success': False,
                    'error': 'NOT_HANDWRITING',
                    'message': response_json.get('rejection_reason', 'No handwriting detected in the image.'),
                    'timestamp': datetime.now().isoformat()
                }
            if 'cards_data' not in response_json or response_json.get('cards_data') is None:
                raise ValueError("LLM response missing 'cards_data' root key")

            return {
                'success': True,
                'provider': self.provider,
                'cards_data': response_json.get('cards_data'),
                'comparison_notes': response_json.get('comparison_notes', {}),
                'analysis_data_used': {
                    'brain_type': analysis_data.get('brain_dominance_analysis', {}).get('dominance', 'Unknown'),
                    'user_id': analysis_data.get('user_profile', {}).get('id')
                },
                'timestamp': datetime.now().isoformat()
            }

        except Exception as e:
            logger.error(f"Card data generation failed: {str(e)}")
            return {
                'success': False,
                'provider': self.provider,
                'error': str(e),
                'timestamp': datetime.now().isoformat()
            }

    def _create_strict_json_system_prompt(self) -> str:
        """
        Create the instruction that requires adherence to the 60-variant schema
        """
        return f"""You are an expert personality profiler and system architect.
Your task is to take user analysis data and strictly generate a JSON object containing data for 3 distinct cards (Personality, Character, Growth) and a comparison notes section.

CRITICAL RULES:
1. OUTPUT MUST BE STRICT JSON. No markdown, no conversational text.
2. NO DUMMY DATA. Use the actual provided user data (name, age, traits) to populate the fields.
3. FOLLOW THE SCHEMA EXACTLY. The output must match the structure defined below.
4. DETERMINE THE CORRECT VARIANT:
   - Calculate 'ageGroup' based on user's age: kids (6-12), teens (13-17), youngAdults (18-35), mature (36+).
   - Select the ONE most fitting 'persona' (out of 5 options per card type) based on their traits.
   - For Growth cards: If age < 13, set mode="parenting". If age >= 13, set mode="self-improvement".

SCHEMA DEFINITION (from all_60_variants_schema.json):
{json.dumps(self.schema, indent=2)}

EXPECTED OUTPUT STRUCTURE:
{{
  "cards_data": {{
    "personality_card": {{ ...fields from schema... }},
    "character_card": {{ ...fields from schema... }},
    "growth_card": {{ ...fields from schema... }}
  }},
  "comparison_notes": {{
    "dominant_traits": ["trait1", "trait2"],
    "big_five_estimate": {{ "openness": "high/med/low", ... }},
    "energy_level": "scale_1_10",
    "social_battery": "scale_1_10"
  }}
}}
"""

    def _create_user_data_prompt(self, analysis_data: Dict) -> str:
        return f"""
USER ANALYSIS DATA:
User Profile: {json.dumps(analysis_data.get('user_profile', {}), indent=2)}
Brain Dominance: {json.dumps(analysis_data.get('brain_dominance_analysis', {}), indent=2)}
Individual Responses: {json.dumps(analysis_data.get('individual_responses', []), indent=2)}

Generate the complete JSON for this user. Ensure the 'persona' selected (e.g. 'analyst', 'empath') genuinely matches their brain dominance results.
"""

    def get_provider_info(self) -> Dict:
        return {'provider': self.provider, 'mode': 'json_data_generation'}

class CompatibilityAnalyzer:
    """Handles interpersonal compatibility analysis between two users using LLM"""
    
    def __init__(self, provider: str = None):
        self.config = LLMConfig()
        self.provider = provider or LLMConfig.DEFAULT_PROVIDER
        
        # Initialize client
        self.openai_client = None
        self.gemini_client = None
        
        if self.config.OPENAI_API_KEY:
            from openai import OpenAI
            self.openai_client = OpenAI(api_key=self.config.OPENAI_API_KEY)
            
        if self.config.GEMINI_API_KEY:
            try:
                import google.generativeai as genai
                genai.configure(api_key=self.config.GEMINI_API_KEY)
                self.gemini_client = genai.GenerativeModel(self.config.GEMINI_MODEL)
            except Exception as e:
                logger.error(f"Failed to init Gemini text client for Compatibility: {e}")

    def get_compatibility_prompt(self) -> str:
        """Load the compatibility analysis prompt from file"""
        import os
        prompt_path = os.path.join(os.path.dirname(__file__), "prompts", "compatibility_analysis_prompt.txt")
        try:
            with open(prompt_path, "r") as f:
                return f.read()
        except Exception as e:
            logger.error(f"Failed to load compatibility prompt: {e}")
            return "Analyze compatibility between these two profiles and return JSON."

    def _call_gemini_text(self, system_prompt: str, user_prompt: str) -> str:
        """Call Gemini via raw HTTP — same approach as HandwritingAnalyzer.call_gemini_vision."""
        gemini_url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.config.GEMINI_MODEL}:generateContent"
        )
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 8192,
                "responseMimeType": "application/json",
            },
        }
        resp = requests.post(
            f"{gemini_url}?key={self.config.GEMINI_API_KEY}",
            headers={"Content-Type": "application/json"},
            json=payload,
            timeout=120,
        )
        resp.raise_for_status()
        result = resp.json()
        return result["candidates"][0]["content"]["parts"][0]["text"]

    def analyze_compatibility(self, profile1: Dict, profile2: Dict, theme: str) -> Dict:
        """
        Run the compatibility analysis via LLM.
        """
        import json
        from datetime import datetime
        logger.info(f"=== ANALYZING COMPATIBILITY ({self.provider}) - Theme: {theme} ===")

        system_prompt = self.get_compatibility_prompt()

        user_prompt = f"""
THEME: {theme}

PROFILE 1 (Primary User):
{json.dumps(profile1, indent=2)}

PROFILE 2 (Connected User):
{json.dumps(profile2, indent=2)}

Analyze their dynamic according to the theme and return the JSON report.
"""

        try:
            raw_content = ""

            if self.provider == "openai" and self.openai_client:
                response = self.openai_client.chat.completions.create(
                    model=self.config.OPENAI_TEXT_MODEL,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    response_format={"type": "json_object"},
                    temperature=0.7
                )
                raw_content = response.choices[0].message.content

            elif self.provider == "gemini" and self.config.GEMINI_API_KEY:
                raw_content = self._call_gemini_text(system_prompt, user_prompt)
            else:
                return {"success": False, "error": "No valid LLM provider"}

            report_data = parse_llm_json(raw_content)
            
            return {
                "success": True,
                "provider": self.provider,
                "report": report_data,
                "timestamp": datetime.now().isoformat()
            }

        except Exception as e:
            logger.error(f"Compatibility analysis failed: {e}")
            return {"success": False, "error": str(e)}


class EnterpriseInsightsGenerator:
    """Generates organizational coaching and team insights using LLM"""
    
    def __init__(self, provider: str = None):
        self.config = LLMConfig()
        self.provider = provider or LLMConfig.DEFAULT_PROVIDER
        
        self.openai_client = None
        self.gemini_client = None
        
        if self.config.OPENAI_API_KEY:
            from openai import OpenAI
            self.openai_client = OpenAI(api_key=self.config.OPENAI_API_KEY)
            
        if self.config.GEMINI_API_KEY:
            try:
                import google.generativeai as genai
                genai.configure(api_key=self.config.GEMINI_API_KEY)
                self.gemini_client = genai.GenerativeModel(self.config.GEMINI_MODEL)
            except Exception as e:
                logger.error(f"Failed to init Gemini text client for Insights: {e}")

    def _call_gemini_text_raw(self, system_prompt: str, user_prompt: str) -> str:
        gemini_url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.config.GEMINI_MODEL}:generateContent"
        )
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 8192,
            },
        }
        resp = requests.post(
            f"{gemini_url}?key={self.config.GEMINI_API_KEY}",
            headers={"Content-Type": "application/json"},
            json=payload,
            timeout=120,
        )
        resp.raise_for_status()
        result = resp.json()
        return result["candidates"][0]["content"]["parts"][0]["text"]

    def generate_insights(self, org_name: str, analytics_data: Dict, category: str) -> Dict:
        import json
        from datetime import datetime
        
        category_guidelines = {
            'synergy': "Analyze team compatibility, synergy, and communication. How do left/right brain distributions affect cross-department collaboration? Highlight friction zones or superpowers.",
            'csat': "Analyze Customer Experience & Client Fit. Who in the team displays strong empathic, communication, or emotional traits making them suitable for customer-facing, sales, or support roles?",
            'retention': "Analyze Employee Retention & Manager Support. Give tailored management coaching tips to support the team's archetypes under pressure.",
            'hiring': "Analyze Hiring & Staffing Suggestions. Identify cognitive gaps or imbalances in the team (e.g. too many creators, lack of detail-oriented organizers) and suggest profile types to hire next."
        }
        
        guideline = category_guidelines.get(category, "Provide a comprehensive report covering Team Synergy, CSAT/Client Fit, Retention Support, and Hiring/Staffing suggestions.")
        
        system_prompt = f"""You are Dr. Maya Chen, a world-class B2B People Analytics consultant and organizational psychologist.
Your role is to analyze aggregated cognitive and personality statistics of an organization's team and write executive manager coaching insights.

CRITICAL RULES:
1. Speak to the manager/admin about the workforce/team in a B2B coaching tone (e.g., "The team displays...", "To support this department...", "Managers should..."). Do NOT address individual participants directly (e.g., do NOT say "You are...", "Your brain is...").
2. Use the actual data provided in the prompt. Refer to specific departments, locations, role counts, or persona ratios where appropriate.
3. Structure your response as a professional markdown report. Use clear sections, bullet points, and key takeaways.
4. Maintain a highly professional, constructive, and actionable tone.
5. Return ONLY the markdown. Do not include JSON formatting or HTML wrappers.
"""

        user_prompt = f"""
Organization: {org_name}
Category: {category.upper()}

Aggregated Team Analytics:
{json.dumps(analytics_data, indent=2)}

Please write the detailed report focusing on the guidelines for this category:
{guideline}
"""
        try:
            raw_content = ""
            if self.provider == "openai" and self.openai_client:
                response = self.openai_client.chat.completions.create(
                    model=self.config.OPENAI_TEXT_MODEL,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    temperature=0.7
                )
                raw_content = response.choices[0].message.content
            elif self.provider == "gemini" and self.config.GEMINI_API_KEY:
                raw_content = self._call_gemini_text_raw(system_prompt, user_prompt)
            else:
                return {"success": False, "error": "No valid LLM provider configured"}

            return {
                "success": True,
                "provider": self.provider,
                "insight_text": raw_content.strip(),
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Insights generation failed: {e}")
            return {"success": False, "error": str(e)}


class RoleFitAnalyzer:
    """Handles candidate/employee fit analysis against custom role definitions using LLM"""
    
    def __init__(self, provider: str = None):
        self.config = LLMConfig()
        self.provider = provider or LLMConfig.DEFAULT_PROVIDER
        
        self.openai_client = None
        self.gemini_client = None
        
        if self.config.OPENAI_API_KEY:
            from openai import OpenAI
            self.openai_client = OpenAI(api_key=self.config.OPENAI_API_KEY)
            
        if self.config.GEMINI_API_KEY:
            try:
                import google.generativeai as genai
                genai.configure(api_key=self.config.GEMINI_API_KEY)
                self.gemini_client = genai.GenerativeModel(self.config.GEMINI_MODEL)
            except Exception as e:
                logger.error(f"Failed to init Gemini text client for RoleFit: {e}")

    def _call_gemini_text(self, system_prompt: str, user_prompt: str) -> str:
        gemini_url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.config.GEMINI_MODEL}:generateContent"
        )
        payload = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 8192,
                "responseMimeType": "application/json",
            },
        }
        resp = requests.post(
            f"{gemini_url}?key={self.config.GEMINI_API_KEY}",
            headers={"Content-Type": "application/json"},
            json=payload,
            timeout=120,
        )
        resp.raise_for_status()
        result = resp.json()
        return result["candidates"][0]["content"]["parts"][0]["text"]

    def analyze_fit(self, participant_profile: Dict, role_details: Dict) -> Dict:
        """
        Runs fit analysis between a participant's profile and a role description.
        """
        import json
        from datetime import datetime
        logger.info(f"=== ANALYZING ROLE FIT ({self.provider}) - Role: {role_details.get('title')} ===")

        system_prompt = """You are Dr. Maya Chen, an expert B2B organizational psychologist.
Your role is to evaluate how well a candidate's or employee's cognitive assessment profile matches the requirements of a specific organizational role.

You must return a valid JSON object matching the following structure:
{
  "fit_score": 85, // Integer from 0 to 100 representing suitability
  "summary": "Short explanation of the candidate's fit.",
  "strengths": [
    "List of 2-3 key cognitive alignments with the role"
  ],
  "challenges": [
    "List of 1-2 potential friction points or mismatch warnings"
  ],
  "coaching_tips": [
    "List of 2-3 actionable guidelines for managers to support this person in this role"
  ]
}

CRITICAL RULES:
1. Ground your analysis in the archetype, character card traits, and brain dominance score of the participant.
2. Be objective, realistic, and construct warnings if there is a severe gap.
3. Return ONLY the JSON object. Do not include markdown wraps or backticks in the response.
"""

        user_prompt = f"""
ROLE DETAILS:
Title: {role_details.get('title')}
Description: {role_details.get('description')}
Requirements: {role_details.get('requirements')}

PARTICIPANT COGNITIVE PROFILE:
Name: {participant_profile.get('name')}
Role: {participant_profile.get('role_title')}
Archetype: {participant_profile.get('archetype', 'Unknown')}
Left Brain Logic %: {participant_profile.get('left_percentage', 50)}
Right Brain Creative %: {participant_profile.get('right_percentage', 50)}
Dominance: {participant_profile.get('dominance', 'Balanced')}
Character Card Details: {json.dumps(participant_profile.get('character_card', {}))}
"""

        try:
            raw_content = ""
            if self.provider == "openai" and self.openai_client:
                response = self.openai_client.chat.completions.create(
                    model=self.config.OPENAI_TEXT_MODEL,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    response_format={"type": "json_object"},
                    temperature=0.7
                )
                raw_content = response.choices[0].message.content
            elif self.provider == "gemini" and self.config.GEMINI_API_KEY:
                raw_content = self._call_gemini_text(system_prompt, user_prompt)
            else:
                mock_score = 75
                if "cashier" in role_details.get('title', '').lower() and "creator" in participant_profile.get('archetype', '').lower():
                    mock_score = 50
                return {
                    "success": True,
                    "fit_score": mock_score,
                    "summary": f"Basic analysis completed without LLM: {participant_profile.get('name')} shows moderate alignment.",
                    "strengths": ["Adaptable cognitive capabilities", "Strong foundational traits"],
                    "challenges": ["Potential alignment gap with specialized tasks"],
                    "coaching_tips": ["Provide step-by-step guidance", "Encourage regular check-ins"],
                    "fallback": True
                }

            res_dict = json.loads(raw_content.strip())
            return {
                "success": True,
                "fit_score": res_dict.get("fit_score", 70),
                "summary": res_dict.get("summary", ""),
                "strengths": res_dict.get("strengths", []),
                "challenges": res_dict.get("challenges", []),
                "coaching_tips": res_dict.get("coaching_tips", []),
                "timestamp": datetime.now().isoformat()
            }
        except Exception as e:
            logger.error(f"Role fit analysis failed: {e}")
            return {
                "success": False,
                "error": str(e)
            }


