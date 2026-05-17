
import json
import uuid
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from database import Database

def test_comparison_notes_persistence():
    db = Database()
    
    # Create valid UUIDs for testing
    user_id = str(uuid.uuid4())
    analysis_id = str(uuid.uuid4())
    
    print(f"Testing with User ID: {user_id}")
    
    # 1. Create a dummy user (required for foreign keys usually, but Supabase might be loose or we need to respect constraints)
    # The database schema in Supabase likely has foreign key constraints.
    # We should try to use an existing user if possible, or create one.
    # Let's try to create a temp user.
    user_res = db.create_user(
        name="Test User", 
        email=f"test_{uuid.uuid4()}@example.com", 
        occupation="Tester", 
        age_range="25-34", 
        zodiac_sign="Leo", 
        password="password123"
    )
    
    if not user_res['success']:
        print(f"Failed to create test user: {user_res.get('error')}")
        return
        
    user_id = user_res['user']['id']
    print(f"Created Test User: {user_id}")
    
    # Dummy Data
    cards_data = {
        "personality_card": {"type": "personality", "content": {}},
        "character_card": {"type": "character", "content": {}},
        "growth_card": {"type": "growth", "content": {}}
    }
    
    comparison_notes = {
        "brain_balance_left": 80,
        "brain_balance_right": 20,
        "emotional_quotient": 90
    }
    
    # 1.5 Create Personality Analysis (Required for Foreign Key)
    print("Creating dummy personality analysis...")
    analysis_res = db.save_personality_analysis(
        user_id=user_id,
        analysis_data={"dummy": "data"},
        brain_dominance_data={"left": 50, "right": 50}
    )
    
    if not analysis_res['success']:
        print(f"Failed to create analysis: {analysis_res.get('error')}")
        return
        
    analysis_id = analysis_res['analysis_id']
    print(f"Created Analysis ID: {analysis_id}")
    
    # 2. Save Cards Data
    print("Saving cards data with comparison_notes...")
    save_result = db.save_character_cards_data(
        analysis_id=analysis_id,
        user_id=user_id,
        cards_data=cards_data,
        comparison_notes=comparison_notes,
        generation_metadata={"source": "test_script"}
    )
    
    if not save_result['success']:
        print(f"Save failed: {save_result.get('error')}")
        return
        
    card_id = save_result['card_id']
    print(f"Saved Card ID: {card_id}")
    
    # 3. Retrieve Card
    print("Retrieving card...")
    get_result = db.get_character_card(user_id, analysis_id)
    
    if not get_result['success']:
        print(f"Retrieve failed: {get_result.get('error')}")
        return
        
    card = get_result['card']
    metadata = card.get('card_metadata')
    
    print(f"Retrieved Metadata: {json.dumps(metadata, indent=2)}")
    
    # 4. Verify
    if metadata and metadata.get('comparison_notes') == comparison_notes:
        print("\nSUCCESS: comparison_notes correctly saved and retrieved!")
    else:
        print("\nFAILURE: comparison_notes missing or incorrect.")
        print(f"Expected: {comparison_notes}")
        print(f"Actual: {metadata.get('comparison_notes') if metadata else 'None'}")

if __name__ == "__main__":
    test_comparison_notes_persistence()
