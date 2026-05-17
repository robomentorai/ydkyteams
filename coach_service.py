"""
Coach Service - AI Life Coach with mem0 Memory
Provides personalized coaching using the user's personality profile and persistent memories.
"""

import os
import json
import logging
from contextlib import contextmanager
from datetime import datetime
from typing import Dict, List, Optional, Any

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# mem0 Memory Manager
# ---------------------------------------------------------------------------

class MemoryManager:
    """Thin wrapper around mem0 MemoryClient for persistent user memories."""

    def __init__(self):
        self.client = None
        self.enabled = False
        self.api_key = os.getenv('MEM0_API_KEY')

        if self.api_key:
            try:
                # mem0 writes config/cache files to $HOME on import.
                # /home/sbx_user1051 (Vercel's default HOME) is read-only,
                # so unconditionally redirect HOME to /tmp before importing.
                os.environ['HOME'] = '/tmp'
                from mem0 import MemoryClient
                self.client = MemoryClient(api_key=self.api_key)
                self.enabled = True
                logger.info("mem0 MemoryClient initialized successfully")
            except ImportError:
                logger.warning("mem0 package not installed. Run: pip install mem0ai")
            except OSError as e:
                logger.error(f"mem0 init failed (filesystem error — memory disabled): {e}")
            except Exception as e:
                logger.error(f"Failed to initialize mem0: {e}")
        else:
            logger.warning("MEM0_API_KEY not set — coach will run without persistent memory")

    @contextmanager
    def _mem0_call(self):
        """Context manager to ensure HOME is set to /tmp during mem0 operations."""
        os.environ['HOME'] = '/tmp'
        yield

    def add(self, messages: List[Dict], user_id: str) -> bool:
        """Store a conversation turn in mem0."""
        if not self.enabled or not self.client:
            logger.warning("mem0 not enabled — skipping memory store")
            return False
        try:
            with self._mem0_call():
                self.client.add(messages, user_id=user_id)
            logger.info(f"mem0: stored {len(messages)} message(s) for user {user_id}")
            return True
        except Exception as e:
            logger.error(f"mem0 add failed: {e}")
            return False

    def search(self, query: str, user_id: str, limit: int = 5) -> List[str]:
        """Search for relevant memories for the given query."""
        if not self.enabled or not self.client:
            return []
        try:
            with self._mem0_call():
                raw = self.client.search(query, filters={"user_id": user_id}, limit=limit)
            items = raw.get('results', []) if isinstance(raw, dict) else raw
            memories = []
            for r in items:
                if isinstance(r, dict):
                    mem_text = r.get('memory') or r.get('text') or str(r)
                    memories.append(mem_text)
                else:
                    memories.append(str(r))
            logger.info(f"mem0: found {len(memories)} memories for query: '{query[:50]}'")
            return memories
        except Exception as e:
            logger.error(f"mem0 search failed: {e}")
            return []

    def get_all(self, user_id: str) -> List[str]:
        """Get all memories for a user."""
        if not self.enabled or not self.client:
            return []
        try:
            with self._mem0_call():
                raw = self.client.get_all(filters={"user_id": user_id})
            items = raw.get('results', []) if isinstance(raw, dict) else raw
            memories = []
            for r in items:
                if isinstance(r, dict):
                    mem_text = r.get('memory') or r.get('text') or str(r)
                    memories.append(mem_text)
                else:
                    memories.append(str(r))
            return memories
        except Exception as e:
            logger.error(f"mem0 get_all failed: {e}")
            return []

    def delete(self, memory_id: str) -> bool:
        """Delete a specific memory by ID."""
        if not self.enabled or not self.client:
            return False
        try:
            self.client.delete(memory_id)
            return True
        except Exception as e:
            logger.error(f"mem0 delete failed: {e}")
            return False

    def seed_personality(self, user_id: str, profile: Dict) -> bool:
        """
        Pre-seed mem0 with structured personality facts from the user's card data.
        Call this once when a user completes their character card.
        """
        if not self.enabled or not self.client:
            return False
        try:
            facts = _build_personality_facts(profile)
            messages = [{"role": "user", "content": fact} for fact in facts]
            self.client.add(messages, user_id=user_id)
            logger.info(f"Seeded {len(facts)} personality facts for user {user_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to seed personality: {e}")
            return False


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _build_personality_facts(profile: Dict) -> List[str]:
    """Convert a user's personality profile dict into a list of memory-friendly facts."""
    facts = []
    name = profile.get('name', 'the user')

    pCard = profile.get('cards_data', {}).get('personality_card', {}) or \
            profile.get('personality_card', {})
    cCard = profile.get('cards_data', {}).get('character_card', {}) or \
            profile.get('character_card', {})
    gCard = profile.get('cards_data', {}).get('growth_card', {}) or \
            profile.get('growth_card', {})

    archetype = pCard.get('persona') or profile.get('character_archetype', '')
    if archetype:
        facts.append(f"{name}'s personality archetype is: {archetype}")

    brain = pCard.get('brainBalance', {})
    left = brain.get('leftPercent') or profile.get('left_percent', 50)
    right = brain.get('rightPercent') or profile.get('right_percent', 50)
    facts.append(f"{name}'s brain dominance: {left}% logical/analytical, {right}% creative/intuitive")

    one_liner = pCard.get('oneLiner', '')
    if one_liner:
        facts.append(f"{name}'s personality tagline: {one_liner}")

    strengths = pCard.get('coreStrengths', [])
    if strengths:
        labels = [s.get('label', s) if isinstance(s, dict) else str(s) for s in strengths[:4]]
        facts.append(f"{name}'s core strengths: {', '.join(labels)}")

    insights = pCard.get('keyInsights', [])
    if insights:
        for insight in insights[:3]:
            if isinstance(insight, dict):
                facts.append(f"Key insight about {name}: {insight.get('insight', '')} — {insight.get('description', '')}")

    emotional = pCard.get('emotionalStyle', {})
    if emotional:
        facts.append(f"{name}'s emotional style: {emotional.get('primaryTrait', '')}. Stress response: {emotional.get('stressResponse', '')}")

    char_summary = cCard.get('characterSummary', '')
    if char_summary:
        facts.append(f"{name}'s character: {char_summary}")

    growth_persona = gCard.get('persona', '')
    if growth_persona:
        facts.append(f"{name}'s growth persona: {growth_persona}")

    daily_habits = gCard.get('selfImprovementPlan', {}).get('dailyHabits', [])
    if daily_habits:
        facts.append(f"Recommended daily habits for {name}: {'; '.join(daily_habits[:3])}")

    obstacles = gCard.get('potentialObstacles', [])
    if obstacles and isinstance(obstacles[0], dict):
        obs_labels = [o.get('obstacle', '') for o in obstacles[:2]]
        facts.append(f"{name}'s potential obstacles to watch: {', '.join(obs_labels)}")

    return [f for f in facts if f.strip()]


def _safe_int(val, default=50):
    """Safely convert any value to int without crashing."""
    try:
        return int(float(str(val)))
    except (TypeError, ValueError):
        return default


def _load_system_prompt(profile: Dict, memories: List[str]) -> str:
    """Load and fill the coach system prompt template."""
    prompt_path = os.path.join(os.path.dirname(__file__), 'prompts', 'coach_system_prompt.txt')
    try:
        with open(prompt_path, 'r') as f:
            template = f.read()
    except Exception:
        template = "You are a personal AI life coach. Be warm, concise, and helpful."

    pCard = profile.get('cards_data', {}).get('personality_card', {}) or \
            profile.get('personality_card', {})
    cCard = profile.get('cards_data', {}).get('character_card', {}) or \
            profile.get('character_card', {})
    gCard = profile.get('cards_data', {}).get('growth_card', {}) or \
            profile.get('growth_card', {})

    brain = pCard.get('brainBalance', {}) or {}
    left = _safe_int(brain.get('leftPercent') or profile.get('left_percent', 50))
    right = _safe_int(brain.get('rightPercent') or profile.get('right_percent', 50))

    strengths = pCard.get('coreStrengths', []) or []
    strength_labels = [s.get('label', s) if isinstance(s, dict) else str(s) for s in strengths[:4]]

    insights = pCard.get('keyInsights', []) or []
    insight_labels = [i.get('insight', '') if isinstance(i, dict) else str(i) for i in insights[:4]]

    emotional = pCard.get('emotionalStyle', {}) or {}
    social = pCard.get('socialStyle', {}) or {}
    thinking = pCard.get('thinkingStyle', {}) or {}

    memory_text = "\n".join(f"- {m}" for m in memories) if memories else "No prior conversations yet."

    if left > 55:
        brain_dom = "Left-brain leaning"
    elif right > 55:
        brain_dom = "Right-brain leaning"
    else:
        brain_dom = "Balanced"

    # Use manual replacement instead of str.format() — prevents KeyError when
    # profile data (trait names, one-liners, etc.) contains curly braces.
    replacements = {
        '{name}': str(profile.get('name', 'User')),
        '{archetype}': str(pCard.get('persona', 'Unknown')),
        '{brain_dominance}': brain_dom,
        '{left_percent}': str(left),
        '{right_percent}': str(right),
        '{thinking_style}': f"{thinking.get('primary', '')} / {thinking.get('secondary', '')}",
        '{core_strengths}': ', '.join(strength_labels) or 'Not yet determined',
        '{growth_persona}': str(gCard.get('persona', 'Unknown')),
        '{key_traits}': ', '.join(insight_labels) or 'Not yet determined',
        '{emotional_style}': str(emotional.get('primaryTrait', 'Unknown')),
        '{social_style}': str(social.get('preference', 'Unknown')),
        '{memories}': memory_text,
        '{date}': datetime.now().strftime('%B %d, %Y'),
    }
    filled = template
    for placeholder, value in replacements.items():
        filled = filled.replace(placeholder, value)
    return filled


def _call_llm(system_prompt: str, messages: List[Dict]) -> str:
    """
    Call OpenAI for a coach response.
    The coach is intentionally isolated to OpenAI only.
    Use COACH_OPENAI_MODEL env var to select the model (default: gpt-4o).
    """
    api_key = os.getenv('OPENAI_API_KEY')
    if not api_key:
        raise ValueError("OPENAI_API_KEY is not set — coach requires OpenAI")

    # Dedicated model for the coach, independent of OPENAI_TEXT_MODEL used elsewhere
    model = os.getenv('COACH_OPENAI_MODEL', 'gpt-4o')
    logger.info(f"Coach using OpenAI model: {model}")

    from openai import OpenAI
    client = OpenAI(api_key=api_key)
    response = client.chat.completions.create(
        model=model,
        messages=[{"role": "system", "content": system_prompt}] + messages,
        temperature=0.75,
        max_completion_tokens=200
    )
    return response.choices[0].message.content


# ---------------------------------------------------------------------------
# Coach Service public API
# ---------------------------------------------------------------------------

# Singleton memory manager
_memory_manager: Optional[MemoryManager] = None


def get_memory_manager() -> MemoryManager:
    global _memory_manager
    if _memory_manager is None:
        _memory_manager = MemoryManager()
    return _memory_manager


def coach_chat(user_id: str, message: str, history: List[Dict], profile: Dict) -> Dict:
    """
    Main coach chat function.
    
    Args:
        user_id: Clerk user ID
        message: The user's new message
        history: List of previous messages [{"role": "user"|"assistant", "content": "..."}]
        profile: The user's full analysisResult (cards_data, personality cards, etc.)
    
    Returns:
        Dict with 'reply' (str) and 'timestamp' (str)
    """
    try:
        mm = get_memory_manager()

        # 1. Retrieve relevant memories
        memories = mm.search(message, user_id, limit=5)

        # 2. Build system prompt with profile + memories
        system_prompt = _load_system_prompt(profile, memories)

        # 3. Build message list (history + new user message)
        messages = list(history[-10:])  # keep last 10 turns for context
        messages.append({"role": "user", "content": message})

        # 4. Call LLM
        reply = _call_llm(system_prompt, messages)

        # 5. Store the new turn in mem0
        turn = [
            {"role": "user", "content": message},
            {"role": "assistant", "content": reply}
        ]
        mm.add(turn, user_id)

        return {
            "success": True,
            "reply": reply,
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"coach_chat failed: {e}")
        return {
            "success": False,
            "error": str(e),
            "reply": "I'm having a moment — try again shortly.",
            "timestamp": datetime.now().isoformat()
        }


def get_suggestions(user_id: str, profile: Dict) -> Dict:
    """
    Generate 3 personalized suggested questions based on the user's profile and memories.
    """
    try:
        mm = get_memory_manager()
        all_memories = mm.get_all(user_id)

        pCard = profile.get('cards_data', {}).get('personality_card', {}) or \
                profile.get('personality_card', {})
        gCard = profile.get('cards_data', {}).get('growth_card', {}) or \
                profile.get('growth_card', {})

        strengths = pCard.get('coreStrengths', [])
        strength_labels = [s.get('label', s) if isinstance(s, dict) else str(s) for s in strengths[:2]]

        obstacles = gCard.get('potentialObstacles', [])
        obstacle = obstacles[0].get('obstacle', '') if obstacles and isinstance(obstacles[0], dict) else ''

        growth_opps = gCard.get('growthOpportunities', [])
        growth_area = growth_opps[0].get('area', '') if growth_opps and isinstance(growth_opps[0], dict) else ''

        archetype = pCard.get('persona', '')
        name = profile.get('name', 'User')

        # Build a prompt to generate suggestions
        context = f"""
User: {name}
Archetype: {archetype}
Key strengths: {', '.join(strength_labels)}
Main growth area: {growth_area}
Known obstacle: {obstacle}
Recent memories: {'; '.join(all_memories[:3]) if all_memories else 'None yet'}
"""

        suggestion_prompt = f"""You are a coach for a self-discovery app. Based on the context, suggest 3 crisp action pillars or topics the user can work on right now.
CRITICAL: These must be incredibly short, punchy 3-5 word actionable phrases, NOT full sentences and NOT questions.
Examples: "Build a daily routine", "Strengthen relationships", "Motivation strategies", "Leverage key strengths".
Return ONLY a JSON array of 3 strings. No other text.
Context: {context}"""

        # Coach suggestions also use OpenAI exclusively
        api_key = os.getenv('OPENAI_API_KEY')
        model = os.getenv('COACH_OPENAI_MODEL', 'gpt-4o')
        suggestions = []

        if api_key:
            from openai import OpenAI
            import re
            client = OpenAI(api_key=api_key)
            logger.info(f"Coach suggestions using OpenAI model: {model}")
            resp = client.chat.completions.create(
                model=model,
                messages=[{"role": "user", "content": suggestion_prompt}],
                temperature=0.8,
                max_completion_tokens=200
            )
            raw = resp.choices[0].message.content
            # Extract JSON array
            match = re.search(r'\[.*?\]', raw, re.DOTALL)
            if match:
                suggestions = json.loads(match.group())

        # Fallback suggestions if LLM fails
        if not suggestions or len(suggestions) < 3:
            suggestions = [
                "Build a new habit",
                "Manage daily energy",
                "Leverage core strengths"
            ]

        return {"success": True, "suggestions": suggestions[:3]}

    except Exception as e:
        logger.error(f"get_suggestions failed: {e}")
        return {
            "success": True,
            "suggestions": [
                "Plan daily growth",
                "Identify core strengths",
                "Build better habits"
            ]
        }


def get_memories(user_id: str) -> Dict:
    """Get all memories for a user (for display in a Memories view)."""
    try:
        mm = get_memory_manager()
        memories = mm.get_all(user_id)
        return {"success": True, "memories": memories}
    except Exception as e:
        logger.error(f"get_memories failed: {e}")
        return {"success": False, "memories": [], "error": str(e)}


def delete_memory(memory_id: str) -> Dict:
    """Delete a specific memory."""
    try:
        mm = get_memory_manager()
        success = mm.delete(memory_id)
        return {"success": success}
    except Exception as e:
        logger.error(f"delete_memory failed: {e}")
        return {"success": False, "error": str(e)}


def seed_user_personality(user_id: str, profile: Dict) -> bool:
    """
    Seed mem0 with the user's personality profile when they complete their card.
    Call this from the card save endpoint.
    """
    try:
        mm = get_memory_manager()
        return mm.seed_personality(user_id, profile)
    except Exception as e:
        logger.error(f"seed_user_personality failed: {e}")
        return False
