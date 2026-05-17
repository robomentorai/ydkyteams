import json
import os
from database import application_database
from dotenv import load_dotenv

load_dotenv()

res = application_database.client.table('character_cards').select('*').order('created_at', desc=True).limit(1).execute()
if res.data:
    row = res.data[0]
    print("--- RAW CARD_HTML ---")
    raw_data = row['card_html']
    print(raw_data)
    
    try:
        data = json.loads(raw_data)
        print("\n--- PARSED JSON STRUCTURE ---")
        if isinstance(data, list):
            print(f"List of {len(data)} items")
            for i, item in enumerate(data):
                print(f"Item {i}: Type {item.get('type') if isinstance(item, dict) else type(item)}")
                if isinstance(item, dict) and item.get('type') == 'growth':
                    print("GROWTH CONTENT KEYS:", item.get('content', {}).keys())
        elif isinstance(data, dict):
            print("Dictionary keys:", data.keys())
    except Exception as e:
        print(f"\nParsing failed: {e}")
else:
    print("NO DATA FOUND")
