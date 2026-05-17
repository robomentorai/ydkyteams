"""
Prompt Management System
Handles loading, editing, and managing system prompts for LLM analysis
"""

import os
import json
from typing import Dict, List, Optional
from datetime import datetime


class PromptManager:
    """Manages system prompts for different analysis tasks"""
    
    def __init__(self, prompts_dir: str = "prompts"):
        # Use absolute path based on this file's location for serverless compatibility
        base_dir = os.path.dirname(os.path.abspath(__file__))
        self.prompts_dir = os.path.join(base_dir, prompts_dir)
        self.ensure_prompts_directory()
        
    def ensure_prompts_directory(self):
        """Ensure prompts directory exists"""
        os.makedirs(self.prompts_dir, exist_ok=True)
        
    def get_available_prompts(self) -> List[Dict[str, str]]:
        """Get list of available prompt files with metadata"""
        prompts = []
        
        for filename in os.listdir(self.prompts_dir):
            if filename.endswith('.txt'):
                prompt_id = filename.replace('.txt', '')
                filepath = os.path.join(self.prompts_dir, filename)
                
                try:
                    with open(filepath, 'r', encoding='utf-8') as f:
                        content = f.read()
                        
                    # Get file stats
                    stat = os.stat(filepath)
                    
                    prompts.append({
                        'id': prompt_id,
                        'filename': filename,
                        'title': self._generate_title_from_id(prompt_id),
                        'description': self._extract_description(content),
                        'character_count': len(content),
                        'word_count': len(content.split()),
                        'last_modified': datetime.fromtimestamp(stat.st_mtime).isoformat(),
                        'size_bytes': stat.st_size
                    })
                except Exception:
                    continue
                    
        return sorted(prompts, key=lambda x: x['id'])
    
    def get_prompt(self, prompt_id: str) -> Optional[str]:
        """Load a specific prompt by ID"""
        filepath = os.path.join(self.prompts_dir, f"{prompt_id}.txt")
        
        if not os.path.exists(filepath):
            return None
            
        try:
            with open(filepath, 'r', encoding='utf-8') as f:
                return f.read()
        except Exception:
            return None
    
    def save_prompt(self, prompt_id: str, content: str) -> Dict[str, any]:
        """Save or update a prompt"""
        if not prompt_id or not content.strip():
            return {'success': False, 'error': 'Prompt ID and content are required'}
        
        # Validate prompt_id (alphanumeric, underscores, hyphens only)
        if not prompt_id.replace('_', '').replace('-', '').isalnum():
            return {'success': False, 'error': 'Invalid prompt ID. Use only letters, numbers, underscores, and hyphens'}
        
        filepath = os.path.join(self.prompts_dir, f"{prompt_id}.txt")
        
        try:
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(content)
                
            return {
                'success': True,
                'message': f'Prompt "{prompt_id}" saved successfully',
                'filepath': filepath,
                'timestamp': datetime.now().isoformat()
            }
        except Exception as e:
            return {'success': False, 'error': f'Failed to save prompt: {str(e)}'}
    
    def delete_prompt(self, prompt_id: str) -> Dict[str, any]:
        """Delete a prompt"""
        filepath = os.path.join(self.prompts_dir, f"{prompt_id}.txt")
        
        if not os.path.exists(filepath):
            return {'success': False, 'error': 'Prompt not found'}
        
        try:
            os.remove(filepath)
            return {
                'success': True,
                'message': f'Prompt "{prompt_id}" deleted successfully',
                'timestamp': datetime.now().isoformat()
            }
        except Exception as e:
            return {'success': False, 'error': f'Failed to delete prompt: {str(e)}'}
    
    def _generate_title_from_id(self, prompt_id: str) -> str:
        """Generate a human-readable title from prompt ID"""
        title_mapping = {
            'analysis_prompt': 'Personality Analysis Prompt',
            'card_generation_prompt': 'Character Card Generation Prompt',
            'default_prompt': 'Default System Prompt'
        }
        
        return title_mapping.get(prompt_id, prompt_id.replace('_', ' ').replace('-', ' ').title())
    
    def _extract_description(self, content: str) -> str:
        """Extract a description from prompt content"""
        lines = content.split('\n')
        
        # Look for the first substantial line that could be a description
        for line in lines[1:6]:  # Check first few lines
            line = line.strip()
            if line and not line.startswith('You are') and len(line) > 30:
                return line[:200] + "..." if len(line) > 200 else line
        
        # Fallback: use first line or part of content
        if lines:
            first_line = lines[0].strip()
            return first_line[:200] + "..." if len(first_line) > 200 else first_line
        
        return "No description available"
    
    def get_prompt_stats(self) -> Dict[str, any]:
        """Get statistics about all prompts"""
        prompts = self.get_available_prompts()
        
        total_prompts = len(prompts)
        total_characters = sum(p['character_count'] for p in prompts)
        total_words = sum(p['word_count'] for p in prompts)
        
        return {
            'total_prompts': total_prompts,
            'total_characters': total_characters,
            'total_words': total_words,
            'average_length': total_characters // total_prompts if total_prompts > 0 else 0,
            'prompt_list': [{'id': p['id'], 'title': p['title']} for p in prompts]
        }


# Predefined prompt templates
PROMPT_TEMPLATES = {
    'analysis_basic': {
        'title': 'Basic Analysis Prompt',
        'description': 'Simple personality analysis combining handwriting and cognitive data',
        'content': '''You are a personality analyst. Analyze the provided handwriting sample and cognitive test results.

Provide insights on:
1. Personality traits
2. Strengths and weaknesses  
3. Communication style
4. Work preferences

Format your response as clear, structured text with specific observations.'''
    },
    
    'card_basic': {
        'title': 'Basic Card Generation Prompt', 
        'description': 'Simple character card specifications from personality analysis',
        'content': '''You are a card designer. Create specifications for a personality character card.

Based on the personality analysis provided, specify:
1. Visual design elements
2. Color scheme
3. Key traits to highlight
4. Layout structure

Format as JSON with design specifications.'''
    }
}


def get_default_prompts() -> Dict[str, str]:
    """Get the default prompts for analysis and card generation"""
    manager = PromptManager()
    
    prompts = {}
    
    # Try to load existing prompts
    analysis_prompt = manager.get_prompt('analysis_prompt')
    if analysis_prompt:
        prompts['analysis'] = analysis_prompt
    
    card_prompt = manager.get_prompt('card_generation_prompt')
    if card_prompt:
        prompts['card_generation'] = card_prompt
    
    return prompts