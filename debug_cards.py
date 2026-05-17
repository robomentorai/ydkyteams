#!/usr/bin/env python3
"""Check card_html column"""
import os
from dotenv import load_dotenv
from supabase import create_client
import json

load_dotenv()

supabase = create_client(
    os.getenv('SUPABASE_URL'),
    os.getenv('SUPABASE_KEY')
)

# Get the most recent card
result = supabase.table('character_cards')\
    .select('*')\
    .order('created_at', desc=True)\
    .limit(1)\
    .execute()

if result.data:
    card = result.data[0]
    print("=== LATEST CARD ===")
    print(f"Analysis ID: {card.get('analysis_id')}")
    print(f"Created: {card.get('created_at')}")
    print(f"\n=== ALL COLUMNS ===")
    for key, value in card.items():
        if key == 'card_html' and value:
            print(f"{key}: {value[:200]}...")
        else:
            print(f"{key}: {value}")
    
    print("\n=== CARD_HTML (parsed) ===")
    card_html = card.get('card_html')
    if card_html:
        try:
            parsed = json.loads(card_html)
            print(json.dumps(parsed, indent=2)[:500])
        except:
            print("Failed to parse card_html as JSON")
    else:
        print("card_html is NULL")
else:
    print("No cards found")
