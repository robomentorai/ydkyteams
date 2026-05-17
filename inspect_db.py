
import os
from dotenv import load_dotenv
from supabase import create_client, Client
import json

# Load env vars
load_dotenv()

url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_KEY")

if not url or not key:
    print("Error: SUPABASE_URL or SUPABASE_KEY not found in .env")
    exit(1)

supabase: Client = create_client(url, key)

analysis_id = '5e79a179-91c1-4e48-a237-6c1cd199a5be'

print(f"--- Inspecting Analysis: {analysis_id} ---")

# 1. Check personality_analysis table
try:
    response = supabase.table('personality_analysis').select("*").eq('analysis_id', analysis_id).execute()
    if response.data:
        print("Found in 'personality_analysis':")
        data = response.data[0]
        # Print keys to keep it brief, or specific fields
        print(f"Keys: {list(data.keys())}")
        if 'analysis_data' in data:
             print("Analysis Data Preview:", str(data['analysis_data'])[:200] + "...")
    else:
        print("Not found in 'personality_analysis'")
except Exception as e:
    print(f"Error querying personality_analysis: {e}")

print("\n--- Inspecting Linked Cards ---")
# 2. Check character_cards table (assuming linked by analysis_id or user_id)
# We need to find the user_id from the analysis first if possible, or search metadata
try:
    # If we found analysis data, we might have user_id
    if response.data:
        user_id = response.data[0].get('user_id')
        print(f"User ID from analysis: {user_id}")
        
        if user_id:
            # Check cards for this user
            response_cards = supabase.table('character_cards') \
                .select("*") \
                .eq('user_id', user_id) \
                .execute()
                
            if response_cards.data:
                print(f"Found {len(response_cards.data)} cards for this user.")
                for card in response_cards.data:
                    print(f"Card ID: {card.get('id')}")
                    meta = card.get('card_metadata')
                    print(f"Metadata: {meta}")
                    # Check if specifically linked to this analysis (if we stored that linkage)
                    # The refactor stored it if passed, let's see.
            else:
                 print("No cards found for this user.")
    else:
        print("Cannot check cards without user_id from analysis.")

except Exception as e:
    print(f"Error querying character_cards: {e}")
